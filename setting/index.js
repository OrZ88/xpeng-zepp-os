// Phone settings page. The settings runtime exposes no phone-language API, so
// the language is chosen here (stored as 'idioma'); every string comes from
// lib/i18n.js.
import { validateSettings, readSettings } from '../lib/ha.js'
import { DEFAULT_SETTINGS, PHONE_LANGUAGE } from '../lib/defaults.js'
import { MODEL_CHOICES, targetTempText } from '../lib/format.js'
import { readButtons, buttonErrors, BUTTON_ICONS, MAX_BUTTONS } from '../lib/buttons.js'
import { phonePrefs, savePhonePrefs, seasonTemp, withTemp } from '../lib/prefs.js'
import { t } from '../lib/i18n.js'

const BLUE = '#1f6fd6'
const RED = '#c8452c'
const GREEN = '#1b8a4b'
const GREY = '#5d6673'
const ICON_SIGNS = { star: '★', play: '▶', home: '⌂', bolt: 'ϟ', bell: '♪', car: '🚗' }
const LANGUAGES = [['en', 'English'], ['es', 'Español']]
// Anything that is neither a success nor a wait is an error, shown in red
const GOOD = ['msg_connected', 'msg_connection_ok', 'msg_disconnected']
const WAITING = ['msg_checking', 'msg_connecting']

const line = (text, style) => View({ style: Object.assign({ fontSize: '14px', lineHeight: '1.4' }, style) }, [text])

const button = (label, onClick, style) =>
  Button({
    label,
    style: Object.assign({ display: 'block', width: '100%', height: '46px', fontSize: '16px', borderRadius: '23px', marginTop: '14px', background: BLUE, color: 'white' }, style),
    onClick
  })
const outline = (color) => ({ background: 'white', color, border: `1px solid ${color}` })

const card = (children) =>
  View({ style: { background: 'white', borderRadius: '14px', padding: '16px', marginBottom: '14px' } }, children)
const heading = (text) => line(text, { fontSize: '18px', fontWeight: 'bold', color: '#111' })

// Normally you only type the password; the rest comes from Home Assistant.
// The car ID is the <ID> inside the entity names (sensor.xpeng_<ID>_battery).
AppSettingsPage({
  build(props) {
    const s = props.settingsStorage
    const lang = s.getItem('idioma') || PHONE_LANGUAGE
    const tr = (key) => t(lang, key)
    const a = readSettings(s)
    const errors = validateSettings(Object.assign({}, a, { ha_token: 'x' })).errors
    const connected = !!s.getItem('sesion')
    const stored = s.getItem('resultado_prueba')
    const status = stored || (connected ? 'msg_connected_short' : 'hint_password')
    const statusColor = GOOD.indexOf(status) >= 0 || status === 'msg_connected_short' ? GREEN : WAITING.indexOf(status) >= 0 || status === 'hint_password' ? BLUE : RED

    // A box that looks like what it is: something you can tap and change.
    // Zepp opens its own dialog with the keyboard when it is tapped.
    const field = (label, value, onChange, { error, hint, password } = {}) =>
      View({ style: { marginTop: '14px' } }, [
        line(label, { fontWeight: 'bold', color: '#222', marginBottom: '6px' }),
        View({ style: { border: `1.5px solid ${error ? RED : '#9aa3b0'}`, borderRadius: '10px', background: '#f6f8fb', padding: '4px 12px' } }, [
          TextInput({
            label: `✎ ${tr(value ? 'tap_change' : 'tap_write')}`,
            labelStyle: { color: BLUE, fontSize: '13px' },
            subStyle: { color: '#111', fontSize: '16px' },
            type: password ? 'password' : 'text',
            placeholder: label,
            value,
            onChange
          })
        ]),
        error ? line(tr(error), { color: RED, fontSize: '13px', marginTop: '4px' }) : null,
        hint ? line(hint, { color: GREY, fontSize: '13px', marginTop: '4px' }) : null
      ])
    const setting = (key, label, hint) =>
      field(tr(label), a[key], (v) => s.setItem(key, String(v).trim()), { error: errors[key], hint: hint && tr(hint) })

    // Whatever is missing must be in sight: then the section cannot be folded
    const missing = Object.keys(errors).some((key) => key !== 'usuario')
    const open = missing || s.getItem('avanzado') === '1'

    const chip = (name, on, onClick) =>
      View({
        style: { padding: '8px 14px', marginLeft: '8px', borderRadius: '18px', fontSize: '14px', background: on ? '#222' : 'white', color: on ? 'white' : '#222', border: '1px solid #222' },
        onClick
      }, [name])

    // ---- Winter or summer, temperature, X-Guard on lock ----
    const prefs = phonePrefs(s)
    const setPrefs = (changes) => savePhonePrefs(s, changes)
    const setTemp = (delta) => {
      const key = prefs.season === 'summer' ? 'tSummer' : 'tWinter'
      setPrefs({ [key]: withTemp(prefs, delta)[key] })
    }
    const row = (children) => View({ style: { display: 'flex', alignItems: 'center', marginTop: '8px', marginLeft: '-8px' } }, children)
    const label = (key) => line(tr(key), { fontWeight: 'bold', color: '#222', marginTop: '16px' })
    const season = (name, sign) => chip(`${sign} ${tr(name)}`, prefs.season === name, () => setPrefs({ season: name }))
    const prefsCard = card([
      heading(tr('prefs_title')),
      row([season('winter', '❄'), season('summer', '☀')]),
      line(tr(`hint_${prefs.season}`), { color: GREY, fontSize: '13px', marginTop: '8px' }),
      label('prepare_temp'),
      row([
        chip('−', false, () => setTemp(-1)),
        line(targetTempText(seasonTemp(prefs), lang), { fontSize: '24px', fontWeight: 'bold', color: '#111', marginLeft: '16px', marginRight: '8px' }),
        chip('+', false, () => setTemp(1))
      ]),
      label('guard_on_lock'),
      row([chip(tr('yes'), prefs.guardOnLock, () => setPrefs({ guardOnLock: true })), chip(tr('no'), !prefs.guardOnLock, () => setPrefs({ guardOnLock: false }))]),
      line(tr('hint_prefs'), { color: GREY, fontSize: '13px', marginTop: '12px' })
    ])

    // ---- My buttons: a folded list; tapping one opens its fields ----
    const kept = s.getItem('botones')
    const buttons = readButtons(kept === null || kept === undefined ? DEFAULT_SETTINGS.botones : kept)
    const editing = s.getItem('boton_abierto')
    const save = (list) => s.setItem('botones', JSON.stringify(list))
    const change = (n, fields) => save(buttons.map((b, k) => (k === n ? Object.assign({}, b, fields) : b)))
    const chips = (children) => View({ style: { display: 'flex', flexWrap: 'wrap', marginTop: '6px', marginLeft: '-8px' } }, children)
    const buttonFields = (b, n) => {
      const wrong = buttonErrors(b, buttons)
      const text = (key, label, hint) =>
        field(tr(label), b[key], (v) => change(n, { [key]: String(v).trim() }), { error: wrong[key], hint: hint && tr(hint) })
      return [
        text('name', 'label_button_name'),
        text('call', 'label_button_call', 'hint_button_call'),
        text('options', 'label_button_options', 'hint_button_options'),
        chips(BUTTON_ICONS.map((icon) => chip(ICON_SIGNS[icon], icon === b.icon, () => change(n, { icon })))),
        b.options ? null : line(tr('label_button_ask'), { fontWeight: 'bold', color: '#222', marginTop: '14px' }),
        b.options ? null : chips([chip(tr('yes'), b.ask, () => change(n, { ask: true })), chip(tr('no'), !b.ask, () => change(n, { ask: false }))]),
        button(tr('btn_delete'), () => {
          s.setItem('boton_abierto', '')
          save(buttons.filter((_, k) => k !== n))
        }, outline(RED))
      ]
    }
    const buttonsCard = card([
      heading(tr('buttons_title')),
      line(tr('hint_buttons'), { color: GREY, fontSize: '13px', marginTop: '8px' }),
      ...buttons.reduce((all, b, n) => {
        const isOpen = editing === String(n)
        const bad = Object.keys(buttonErrors(b, buttons)).length > 0
        all.push(button(`${ICON_SIGNS[b.icon]}  ${b.name || tr('button_new')}`, () => s.setItem('boton_abierto', isOpen ? '' : String(n)), outline(bad ? RED : BLUE)))
        return isOpen ? all.concat(buttonFields(b, n)) : all
      }, []),
      buttons.length < MAX_BUTTONS
        ? button(tr('btn_add'), () => {
            s.setItem('boton_abierto', String(buttons.length))
            save(buttons.concat({ name: '', call: 'script.', options: '', icon: BUTTON_ICONS[buttons.length], ask: true }))
          })
        : null
    ])

    return View({ style: { padding: '14px', background: '#eceff3', minHeight: '100vh' } }, [
      View({ style: { display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' } },
        LANGUAGES.map(([code, name]) =>
          chip(name, code === lang, () => s.setItem('idioma', code)))),

      card([
        heading(tr('connection_title')),
        line(tr(status), { color: statusColor, fontSize: '15px', fontWeight: 'bold', marginTop: '8px' }),
        setting('usuario', 'label_user'),
        // Used once to log in and then wiped; never shown again
        field(tr(connected ? 'label_password_again' : 'label_password'), '', (v) => {
          if (!v) return
          s.setItem('resultado_prueba', 'msg_checking')
          s.setItem('clave_nueva', v)
        }, { password: true, hint: tr('hint_password_use') }),
        button(tr('btn_test'), () => {
          // Immediate feedback: the phone service only answers while it runs
          s.setItem('resultado_prueba', 'msg_checking')
          s.setItem('probar', String(Date.now()))
        }),
        connected ? button(tr('btn_disconnect'), () => s.setItem('salir', String(Date.now())), outline(RED)) : null
      ]),

      prefsCard,

      buttonsCard,

      card([
        heading(tr('model_title')),
        View({ style: { display: 'flex', marginTop: '12px', marginLeft: '-8px' } },
          MODEL_CHOICES.map((m) => chip(m === 'auto' ? tr('model_auto') : `XPENG ${m.toUpperCase()}`, m === a.modelo, () => s.setItem('modelo', m)))),
        line(tr('hint_model'), { color: GREY, fontSize: '13px', marginTop: '8px' })
      ]),

      card([
        heading(tr('advanced')),
        missing ? null : button(tr(open ? 'btn_hide' : 'btn_show'), () => s.setItem('avanzado', open ? '0' : '1'), outline(BLUE)),
        ...(open
          ? [
              setting('ha_url', 'label_url'),
              setting('vin', 'label_vin', 'hint_vin'),
              setting('script_calentar', 'label_script_heat'),
              setting('script_parar', 'label_script_stop'),
              setting('script_enfriar', 'label_script_cool'),
              setting('script_enfriar_parar', 'label_script_cool_stop'),
              setting('script_cargar', 'label_script_charge', 'hint_script_charge'),
              setting('script_cargar_parar', 'label_script_charge_stop'),
              setting('cargar_opciones', 'label_charge_options', 'hint_charge_options')
            ]
          : [])
      ]),

      card([
        heading(tr('buzz_title')),
        line(tr('buzz_ok'), { marginTop: '8px' }),
        line(tr('buzz_fail'), { marginTop: '4px' })
      ])
    ])
  }
})
