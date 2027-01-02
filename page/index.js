// Main page with 6 horizontal screens (swiper) for a round display.
import * as hmUI from '@zos/ui'
import { prop } from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { setScrollMode, swipeToIndex, getSwiperIndex, SCROLL_ANIMATION_NONE, SCROLL_MODE_SWIPER_HORIZONTAL } from '@zos/page'
import { replace } from '@zos/router'
import { onGesture, offGesture, GESTURE_RIGHT } from '@zos/interaction'
import { localStorage } from '@zos/storage'
import { log as Logger, px } from '@zos/utils'
import { BasePage } from '@zeppos/zml/base-page'
import { readPrefs, seasonTemp } from '../lib/prefs.js'
import { followRise, preparing } from '../lib/format.js'
import { createT } from '../lib/i18n.js'
import { detectLang } from '../lib/detect-lang.js'
import { notice, settingsLayer, closeSettingsLayer, cancelLayer, hasLayer } from './screens/layers.js'
import { closePanel } from './screens/panel.js'
import { arrived, orderFailed } from './screens/buzz.js'
import { orderAnswered, waitingNotice } from './screens/reply.js'
import { demoAnswer } from '../lib/demo.js'
import { READ_ERRORS } from './screens/errors.js'
import { clockText, createIcon, put } from './screens/common.js'
import { create as createMain } from './screens/main.js'
import { create as createButtons } from './screens/buttons.js'
import { create as createControls } from './screens/controls.js'
import { create as createClimate } from './screens/climate.js'
import { create as createCharging } from './screens/charging.js'
import { create as createWarnings } from './screens/warnings.js'

const logger = Logger.getLogger('xpeng-zepp-os')

const FRESH_MS = 20000 // ask for a group if it is older than 20 s
const REPEAT_MS = 30000 // refresh of the visible screen
const PHONE_MS = 45000 // the phone may be waiting for the car
const SETTLE_MS = 500 // the swipe ends before anything is asked to the phone
const NEXT_SCREEN_MS = 120 // pause between the screens built in the background

// [screen, group of data it shows]: the most used first
const SCREENS = [
  [createMain, 'principal'],
  [createControls, 'controles'],
  [createCharging, 'carga'],
  [createClimate, 'clima'],
  [createButtons, null],
  [createWarnings, 'avisos']
]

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
        if (ctx.demo) return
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

      // The user's own buttons, as last read from the phone
      const buttonsOf = (data) => (data && Array.isArray(data.botones) ? data.botones.slice(0, 4) : [])
      ctx.buttons = buttonsOf(ctx.loadCache('principal'))
      ctx.groups = SCREENS.map((s) => s[1])

      // Buttons changed on the phone: the page starts again with them. Only from
      // a quiet first screen, and only if the cache took them (never in a loop).
      ctx.reloadIfChanged = (data) => {
        const now = JSON.stringify(buttonsOf(data))
        if (now === JSON.stringify(ctx.buttons) || now !== JSON.stringify(buttonsOf(ctx.loadCache('principal')))) return
        if (ctx.state.screen || ctx.state.busy || hasLayer(ctx)) return
        replace({ url: 'page/index' })
      }

      ctx.notice = (text) => notice(ctx, text)

      // Season, temperatures and X-Guard on lock: chosen on the phone, this is the
      // copy of the last time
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
          if (ctx.data.clima) set('clima', { clima: ctx.data.clima.clima, programa: ctx.data.clima.programa })
          set('asientos', {})
          ctx.lastAsk = {}
          ctx.screens.forEach((s, i) => s && s.paint(ctx.data[ctx.groups[i]]))
        } else {
          ctx.paintCurrent()
        }
      }

      // The phone says something else: it wins. Not under a question or a panel,
      // which belong to the season they were opened in (the next read will do).
      ctx.adoptPrefs = (r) => {
        const sent = r && r.ok === true && r.data && r.data.prefs
        if (!sent) return
        delete r.data.prefs
        const prefs = readPrefs(sent)
        if (hasLayer(ctx) || ctx.state.panel || ctx.state.busy || JSON.stringify(prefs) === JSON.stringify(ctx.prefs)) return
        ctx.setPrefs(prefs)
      }

      // Is the car being prepared? The same answer on every screen
      ctx.prepareState = preparing

      // The seats as they were last left, one set per season: Heat and Cool repeat them
      const seats = ctx.loadCache('seats') || {}
      ctx.keepSeats = (levels) => {
        if (ctx.demo) return
        seats[ctx.prefs.season] = levels
        ctx.saveCache('seats', seats)
      }
      ctx.seatsNow = () => seats[ctx.prefs.season]
      ctx.prepareValue = () => {
        const last = ctx.seatsNow()
        return Object.assign({ season: ctx.prefs.season, temp: seasonTemp(ctx.prefs) }, last ? { seats: last } : {})
      }

      // How the temperature inside is going, kept to guess when it will be there.
      // A vibration when it arrives, only with the app open.
      try {
        ctx.rise = JSON.parse(localStorage.getItem('xpeng.rise', null))
      } catch (e) {
        ctx.rise = null
      }
      const follow = (data) => {
        ctx.rise = followRise(ctx.rise, data, ctx.prefs.season, seasonTemp(ctx.prefs), Date.now())
        ctx.saveCache('rise', ctx.rise)
        if (ctx.rise && ctx.rise.tell) arrived(ctx)
      }

      // Creates a screen the first time it is needed, already with its cached data
      ctx.ensure = (i) => {
        if (ctx.screens[i]) return
        const s = SCREENS[i][0](ctx, i)
        ctx.screens[i] = s
        createIcon(ctx, i, { x: 175, y: 458, w: 130, h: 12, src: `dots${SCREENS.length}_${i}.png` })
        const group = ctx.groups[i]
        if (group && !ctx.data[group]) ctx.data[group] = ctx.loadCache(group) || undefined
        s.paint(ctx.data[group])
      }

      // Paints the CURRENT screen from the stored data
      ctx.paintCurrent = () => {
        const i = ctx.state.screen
        ctx.screens[i].paint(ctx.data[ctx.groups[i]])
        const panel = ctx.state.panel
        if (panel) panel.paint(ctx.data[panel.group])
      }

      // What the user is looking at: the panel if one is open, or the screen
      ctx.view = () => {
        const i = ctx.state.screen
        return ctx.state.panel || { group: ctx.groups[i], clock: (ctx.screens[i] || {}).clock, paint: (d) => ctx.screens[i].paint(d) }
      }

      // With an open layer nothing paints on top; data is stored and painted on close
      ctx.paintGroup = (group, data) => {
        ctx.data[group] = data
        ctx.saveCache(group, data)
        if (group === 'principal' || group === 'clima') follow(data)
        if (hasLayer(ctx)) {
          ctx.repaintPending = true
          return
        }
        const i = ctx.groups.indexOf(group)
        if (i === ctx.state.screen) ctx.screens[i].paint(data)
        const panel = ctx.state.panel
        if (panel && panel.group === group) panel.paint(data)
      }

      // Everything asked to the phone goes through here; in the demonstration a
      // made-up car answers instead and nothing leaves the watch
      ctx.ask = (method, params) =>
        ctx.demo
          ? new Promise((done) => ctx.timers.push(setTimeout(() => done(demoAnswer(method, params)), 300)))
          : this.request({ method, params }, { timeout: PHONE_MS })
      ctx.startDemo = () => {
        ctx.demo = true
        closeSettingsLayer(ctx)
        ctx.lastAsk = {}
        ctx.inFlight = {}
        ctx.request(ctx.view().group, true)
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
        const demo = ctx.demo
        ctx.ask('ESTADO', group === 'principal' ? { group, season, prefs: ctx.prefs } : { group, season })
          .then((r) => {
            if (ctx.closed || demo !== ctx.demo) return // asked before the demonstration
            ctx.inFlight[group] = false
            ctx.adoptPrefs(r)
            if (season !== ctx.prefs.season) {
              // The season changed meanwhile: this answer is for the other one
              if (ctx.view().group === group) ctx.request(group, true)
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
            if (r.group === 'principal') ctx.reloadIfChanged(r.data)
          })
          .catch(() => {
            if (ctx.closed || demo !== ctx.demo) return
            ctx.inFlight[group] = false
            ctx.state.noPhone = true
            // "No phone connection" on the Main data line
            ctx.paintCurrent()
          })
      }

      // ONE action at a time in the whole app; NEVER retried.
      ctx.send = (action, value, refs) => {
        if (ctx.state.busy) {
          if (ctx.waitingCar) waitingNotice(ctx) // tells why nothing happens
          return
        }
        ctx.state.busy = true
        const origin = ctx.view()
        const label = refs && refs.label ? refs.label : null
        if (label) put(label, prop.TEXT, '…')
        const release = () => {
          ctx.state.busy = false
          if (ctx.closed) return
          // ALWAYS repaint from the data (the "…" never gets stuck) on the
          // ORIGIN screen, even if the user already swiped elsewhere
          if (!origin.closed) origin.paint(ctx.data[origin.group])
        }
        ctx.ask('ACCION', { action, value })
          .then((r) => {
            if (ctx.closed) return
            if (r && r.ok === true) {
              // Re-read the origin screen group at 3 s and at 10 s
              const group = origin.group
              ctx.timers.push(setTimeout(() => ctx.request(group, true), 3000))
              ctx.timers.push(setTimeout(() => ctx.request(group, true), 10000))
              return orderAnswered(ctx, r, () => ctx.request(group, true))
            } else {
              orderAnswered(ctx, r)
            }
          })
          .catch(() => { if (!ctx.closed) orderFailed(ctx, ctx.t('err_phone')) })
          .then(() => release())
      }

      // Tap the picture or the clock on Main: force a refresh and re-read at 6 s
      ctx.refreshAndRead = () => {
        ctx.send('actualizar', null, { label: ctx.mainRefs.data })
        ctx.timers.push(setTimeout(() => ctx.request('principal', true), 6000))
      }

      // ---- Horizontal screens ----
      setScrollMode({
        mode: SCROLL_MODE_SWIPER_HORIZONTAL,
        options: {
          width: ctx.W,
          height: info.height,
          count: SCREENS.length,
          modeParams: {
            on_page: (ctx.onPage = (screen) => {
              ctx.state.screen = screen
              ctx.state.movedAt = Date.now()
              cancelLayer(ctx) // changing screens cancels the confirmation
              closePanel(ctx)
              if (ctx.screens[screen]) ctx.paintCurrent() // it may have received data while off-screen
              else ctx.ensure(screen)
              // Arriving at a screen asks for its group if it is older than 20 s
              clearTimeout(ctx.arrival)
              ctx.arrival = setTimeout(() => ctx.request(ctx.groups[screen], false), SETTLE_MS)
              ctx.timers.push(ctx.arrival)
            })
          }
        }
      })

      // Only the first screen is built now, so the app opens at once; the others
      // are built one by one in the background (or on arrival, if sooner)
      ctx.ensure(0)
      ctx.mainRefs = ctx.screens[0].refs // for the "…" of the tap on the picture
      ctx.request('principal', true)
      const buildNext = () => {
        const i = SCREENS.findIndex((_, n) => !ctx.screens[n])
        if (i < 0) return ctx.listenGesture() // once more, in case a reload dropped it
        // Building while the user swipes would make the swipe stumble
        if (Date.now() - (ctx.state.movedAt || 0) > 700 || i - ctx.state.screen === 1) ctx.ensure(i)
        ctx.timers.push(setTimeout(buildNext, NEXT_SCREEN_MS))
      }
      ctx.timers.push(setTimeout(buildNext, NEXT_SCREEN_MS))

      // Refresh every 30 s, ONLY of the visible screen (no overlapping requests)
      ctx.timers.push(
        setInterval(() => {
          const view = ctx.view()
          ctx.request(view.group, false)
          if (view.clock) put(view.clock, prop.TEXT, clockText())
        }, REPEAT_MS)
      )

      // A shortcut of the quick card says which screen to open
      ctx.goWhereAsked = () => {
        let to = null
        try {
          to = JSON.parse(localStorage.getItem('xpeng.goto', null))
          if (to) localStorage.setItem('xpeng.goto', 'null')
        } catch (e) {
          to = null
        }
        if (!to || Math.abs(Date.now() - to.at) > 10000 || !SCREENS[to.screen] || to.screen === ctx.state.screen) return
        const arrive = ctx.onPage
        ctx.ensure(to.screen)
        try {
          swipeToIndex({ index: to.screen, animation: SCROLL_ANIMATION_NONE })
        } catch (e) {
          return
        }
        // In case the watch moves without telling
        ctx.timers.push(setTimeout(() => {
          if (ctx.state.screen !== to.screen && getSwiperIndex() === to.screen + 1) arrive(to.screen)
        }, 400))
      }
      ctx.goWhereAsked()

      // Right gesture: leave the app only from the first screen
      ctx.listenGesture = () => onGesture((event) => event === GESTURE_RIGHT && ctx.state.screen !== 0)
      ctx.listenGesture()

      this._ctx = ctx
    },

    // Back from Find: that page had replaced the gesture
    onResume() {
      if (!this._ctx) return
      this._ctx.listenGesture()
      this._ctx.goWhereAsked()
    },

    onDestroy() {
      const ctx = this._ctx
      if (!ctx) return
      ctx.closed = true
      for (const t of ctx.timers) {
        try {
          clearTimeout(t)
          clearInterval(t)
        } catch (e) {
          /* already stopped */
        }
      }
      cancelLayer(ctx)
      closePanel(ctx)
      offGesture()
    }
  })
)
