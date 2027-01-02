import { BaseSideService } from '@zeppos/zml/base-side'
import { readGroup, sendOrder, waitAnswer, testConnection, createSession } from '../lib/ha.js'
import { readPrefs, phonePrefs, savePhonePrefs } from '../lib/prefs.js'

// On the phone the storage hangs from the global `settings`; there is no
// `settingsStorage` global here (only the settings page gets one, in props).
const store = () => settings.settingsStorage

let session = null
const getSession = () => session || (session = createSession({ fetchImpl: fetch, storage: store() }))

AppSideService(
  BaseSideService({
    onInit() {},

    // The watch only asks for state groups or actions of the closed list.
    // Answers carry CODES, never text: the watch translates them (lib/i18n.js).
    async onRequest(req, res) {
      try {
        if (['ESTADO', 'ACCION', 'RESPUESTA'].indexOf(req.method) < 0) return res(null, { ok: false, error: 'unknown_method' })

        const s = await getSession().settings()
        if (s.error) return res(null, { ok: false, error: s.error })

        // The climate schedule this app made, if any (see ownSchedule in lib/ha.js)
        s.settings.programa_id = store().getItem('programa_id') || ''
        s.settings.programa_lista = store().getItem('programa_lista') || ''

        // An action is NEVER retried: a retry could send the order to the car twice
        const r =
          req.method === 'ESTADO'
            ? await readGroup({ fetchImpl: fetch, settings: s.settings, group: req.params.group, season: req.params.season })
            : req.method === 'RESPUESTA'
              ? await waitAnswer({ fetchImpl: fetch, settings: s.settings, since: req.params.since })
              : await sendOrder({ fetchImpl: fetch, settings: s.settings, action: req.params.action, value: req.params.value })
        // The car only knows when it starts; the hour it was asked for is kept here
        if (r.ok && req.params.action === 'programar') store().setItem('programa_lista', `${req.params.value.start} ${req.params.value.ready}`)
        if (r.programa_id) {
          store().setItem('programa_id', r.programa_id)
          delete r.programa_id
        }
        if (r.ok && r.group === 'principal') {
          // What was chosen on the watch before the phone had these settings is kept
          if (req.params.prefs) savePhonePrefs(store(), readPrefs(req.params.prefs), true)
          r.data.prefs = phonePrefs(store())
        }
        // Rejected access: the next request will ask for a new one
        if (r.error === 'token' || r.code === 'token') getSession().forgetAccess()
        return res(null, r)
      } catch (e) {
        // No error details go to any log: they must not contain secrets
        return res(null, { ok: false, error: 'inesperado' })
      }
    },

    // zml delivers {key, newValue, oldValue}
    async onSettingsChange({ key, newValue }) {
      if (!newValue || ['clave_nueva', 'probar', 'salir'].indexOf(key) < 0) return
      try {
        if (key === 'salir') return await getSession().logout()
        const s = await getSession().settings()
        if (key === 'clave_nueva') {
          // If another login was already running, the new password stays
          // pending: it is used now.
          if (store().getItem('clave_nueva') && s.error !== 'red') await getSession().settings()
          return // settings() has already left the result for the page
        }
        const r = s.error ? { code: s.error } : await testConnection({ fetchImpl: fetch, settings: s.settings })
        store().setItem('resultado_prueba', r.code)
      } catch (e) {
        store().setItem('resultado_prueba', 'err_no_response')
      }
    },

    onRun() {},

    onDestroy() {}
  })
)
