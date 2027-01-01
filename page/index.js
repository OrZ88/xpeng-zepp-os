// Main page with 6 horizontal screens (swiper) for a round display.
import * as hmUI from '@zos/ui'
import { createWidget, widget, prop } from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { setScrollMode, SCROLL_MODE_SWIPER_HORIZONTAL } from '@zos/page'
import { onGesture, offGesture, GESTURE_RIGHT } from '@zos/interaction'
import { localStorage } from '@zos/storage'
import { Vibrator, VIBRATOR_SCENE_SHORT_LIGHT } from '@zos/sensor'
import { log as Logger, px } from '@zos/utils'
import { BasePage } from '@zeppos/zml/base-page'
import { readPrefs } from '../lib/prefs.js'
import { createT } from '../lib/i18n.js'
import { detectLang } from '../lib/detect-lang.js'
import { notice, settingsLayer, closeSettingsLayer, cancelLayer, hasLayer } from './screens/layers.js'
import { ACTION_ERRORS, READ_ERRORS } from './screens/errors.js'
import { clockText } from './screens/common.js'
import { create as createMain } from './screens/main.js'
import { create as createControls } from './screens/controls.js'
import { create as createClimate } from './screens/climate.js'
import { create as createSeats } from './screens/seats.js'
import { create as createCharging } from './screens/charging.js'
import { create as createSettings } from './screens/settings.js'

const logger = Logger.getLogger('xpeng-zepp-os')

const GROUPS = ['principal', 'controles', 'clima', 'asientos', 'carga', null] // Settings has no car data
const FRESH_MS = 20000 // ask for a group if it is older than 20 s
const REPEAT_MS = 30000 // refresh of the visible screen

Page(
  BasePage({
    state: {},
    build() {
      const info = getDeviceInfo()
      // Watch language (po probe + settings fallback); cached for the widget
      const lang = detectLang()
      const ctx = {
        W: info.width, // REAL pixels (480 or 466): only for the screen offset
        hmUI,
        lang,
        t: createT(lang),
        state: { screen: 0, layer: null, layerId: 0, busy: false, lastTap: 0, noPhone: false },
        data: {},
        screens: [],
        timers: [],
        inFlight: {},
        page: this
      }
      try {
        localStorage.setItem('xpeng.lang', lang)
      } catch (e) {
        logger.debug('no language cache')
      }

      // A second tap only counts after 400 ms
      ctx.tap = (cb) => {
        const now = Date.now()
        if (now - ctx.state.lastTap < 400) return
        ctx.state.lastTap = now
        cb()
      }

      // Watch cache (data only, never settings or secrets)
      ctx.saveCache = (group, data) => {
        try {
          localStorage.setItem(`xpeng.${group}`, JSON.stringify(data))
        } catch (e) {
          logger.debug('no cache')
        }
      }
      ctx.loadCache = (group) => {
        try {
          const s = localStorage.getItem(`xpeng.${group}`, null)
          return s ? JSON.parse(s) : null
        } catch (e) {
          return null
        }
      }

      ctx.notice = (text) => notice(ctx, text)

      // Preferences of this watch (season, temperatures, X-Guard on lock)
      try {
        ctx.prefs = readPrefs(localStorage.getItem('xpeng.prefs', null))
      } catch (e) {
        ctx.prefs = readPrefs(null)
      }
      ctx.setPrefs = (prefs) => {
        const other = prefs.season !== ctx.prefs.season
        ctx.prefs = prefs
        try {
          localStorage.setItem('xpeng.prefs', JSON.stringify(prefs))
        } catch (e) {
          logger.debug('no prefs storage')
        }
        if (other) {
          // What was read for the other season means nothing now
          const set = (group, data) => {
            ctx.data[group] = data
            ctx.saveCache(group, data)
          }
          if (ctx.data.principal) set('principal', Object.assign({}, ctx.data.principal, { calentando: null }))
          if (ctx.data.clima) set('clima', { clima: ctx.data.clima.clima })
          set('asientos', {})
          ctx.lastAsk = {}
          ctx.screens.forEach((s, i) => s.paint(ctx.data[GROUPS[i]]))
        } else {
          ctx.paintCurrent()
        }
      }

      // Paints the CURRENT screen from the stored data
      ctx.paintCurrent = () => {
        const i = ctx.state.screen
        ctx.screens[i].paint(ctx.data[GROUPS[i]])
      }

      // With an open layer nothing paints on top; data is stored and painted on close
      ctx.paintGroup = (group, data) => {
        ctx.data[group] = data
        ctx.saveCache(group, data)
        if (hasLayer(ctx)) {
          ctx.repaintPending = true
          return
        }
        const i = GROUPS.indexOf(group)
        if (i === ctx.state.screen) ctx.screens[i].paint(data)
      }

      // Asks the side service for one group; two requests of the same group never overlap
      ctx.request = (group, force) => {
        if (!group || ctx.inFlight[group]) return
        const season = ctx.prefs.season
        const now = Date.now()
        if (!force && ctx.lastAsk && ctx.lastAsk[group] && now - ctx.lastAsk[group] < FRESH_MS) return
        ctx.lastAsk = ctx.lastAsk || {}
        ctx.lastAsk[group] = now
        ctx.inFlight[group] = true
        ctx.state.noPhone = false
        this.request({ method: 'ESTADO', params: { group, season } })
          .then((r) => {
            ctx.inFlight[group] = false
            if (season !== ctx.prefs.season) {
              // The season changed meanwhile: this answer is for the other one
              if (GROUPS[ctx.state.screen] === group) ctx.request(group, true)
              return
            }
            if (!r || r.ok !== true) {
              // No connection keeps whatever was painted
              if (r && r.error === 'sin_configurar') settingsLayer(ctx)
              else notice(ctx, ctx.t((r && READ_ERRORS[r.error]) || 'err_read'))
              return
            }
            closeSettingsLayer(ctx)
            ctx.state.noPhone = false
            ctx.paintGroup(r.group, r.data)
          })
          .catch(() => {
            ctx.inFlight[group] = false
            ctx.state.noPhone = true
            // "No phone connection" on the Main data line
            ctx.paintCurrent()
          })
      }

      // ONE action at a time in the whole app; NEVER retried.
      // A target temperature queued while busy is sent ONCE when free.
      ctx.send = (action, value, refs) => {
        if (ctx.state.busy) {
          if (action === 'temperatura' && value !== null && value !== undefined) {
            ctx.pendingTemp = value
          }
          return
        }
        ctx.state.busy = true
        const origin = ctx.state.screen
        const label = refs && refs.label ? refs.label : null
        if (label) label.setProperty(prop.TEXT, '…')
        const release = () => {
          ctx.state.busy = false
          // ALWAYS repaint from the data (the "…" never gets stuck) on the
          // ORIGIN screen, even if the user already swiped elsewhere
          ctx.screens[origin].paint(ctx.data[GROUPS[origin]])
          // Target temperature that arrived while busy: ONE single send
          if (ctx.pendingTemp !== undefined && ctx.pendingTemp !== null) {
            const temp = ctx.pendingTemp
            ctx.pendingTemp = null
            ctx.send('temperatura', temp, null)
          }
        }
        this.request({ method: 'ACCION', params: { action, value } })
          .then((r) => {
            if (r && r.ok === true) {
              try {
                new Vibrator().start({ mode: VIBRATOR_SCENE_SHORT_LIGHT })
              } catch (e) {
                // no vibration available
              }
              // Re-read the origin screen group at 3 s and at 10 s
              const group = GROUPS[origin]
              ctx.timers.push(setTimeout(() => ctx.request(group, true), 3000))
              ctx.timers.push(setTimeout(() => ctx.request(group, true), 10000))
            } else {
              const key = (r && (ACTION_ERRORS[r.code] || READ_ERRORS[r.error])) || 'err_action_generic'
              notice(ctx, ctx.t(key))
            }
          })
          .catch(() => notice(ctx, ctx.t('err_phone')))
          .then(() => release())
      }

      // Tap the picture or the clock on Main: force a refresh and re-read at 6 s
      ctx.refreshAndRead = () => {
        ctx.send('actualizar', null, { label: ctx.mainRefs.odometer })
        ctx.timers.push(setTimeout(() => ctx.request('principal', true), 6000))
      }

      // ---- 6 horizontal screens ----
      setScrollMode({
        mode: SCROLL_MODE_SWIPER_HORIZONTAL,
        options: {
          width: ctx.W,
          height: info.height,
          count: 6,
          modeParams: {
            on_page: (screen) => {
              ctx.state.screen = screen
              cancelLayer(ctx) // changing screens cancels the confirmation
              ctx.paintCurrent() // it may have received data while off-screen
              // Arriving at a screen asks for its group if it is older than 20 s
              ctx.request(GROUPS[screen], false)
            }
          }
        }
      })

      ctx.screens = [
        createMain(ctx, 0),
        createControls(ctx, 1),
        createClimate(ctx, 2),
        createSeats(ctx, 3),
        createCharging(ctx, 4),
        createSettings(ctx, 5)
      ]
      // Main screen references (for the "…" of the refresh tap on picture/clock)
      ctx.mainRefs = ctx.screens[0].refs

      // Page dots: 6 fixed ones on EVERY screen
      for (let i = 0; i < 6; i++) {
        for (let p = 0; p < 6; p++) {
          createWidget(widget.CIRCLE, {
            center_x: i * ctx.W + px(197.5 + p * 17),
            center_y: px(464),
            radius: px(4),
            color: p === i ? 0xffffff : 0x555555
          }).setEnable(false)
        }
      }

      // Paint whatever is cached right away
      for (const g of GROUPS) {
        try {
          const d = g && ctx.loadCache(g)
          if (d) {
            ctx.data[g] = d
            ctx.screens[GROUPS.indexOf(g)].paint(d)
          }
        } catch (e) {
          logger.debug('no cache')
        }
      }
      ctx.screens.forEach((s, i) => { if (!ctx.data[GROUPS[i]]) s.paint() })
      ctx.request('principal', true)

      // Refresh every 30 s, ONLY of the visible screen (no overlapping requests)
      ctx.timers.push(
        setInterval(() => {
          const g = GROUPS[ctx.state.screen]
          ctx.request(g, false)
          const s = ctx.screens[ctx.state.screen]
          if (s && s.clock) s.clock.setProperty(prop.TEXT, clockText())
        }, REPEAT_MS)
      )

      // Right gesture: leave the app only from the first screen
      ctx.listenGesture = () => onGesture((event) => event === GESTURE_RIGHT && ctx.state.screen !== 0)
      ctx.listenGesture()

      this._ctx = ctx
    },

    // Back from Find: that page had replaced the gesture
    onResume() {
      if (this._ctx) this._ctx.listenGesture()
    },

    onDestroy() {
      const ctx = this._ctx
      if (!ctx) return
      for (const t of ctx.timers) {
        try {
          clearTimeout(t)
          clearInterval(t)
        } catch (e) {
          /* already stopped */
        }
      }
      ctx.pendingTemp = null // cancels anything pending
      if (ctx.cancelTemp) ctx.cancelTemp()
      cancelLayer(ctx)
      offGesture()
    }
  })
)
