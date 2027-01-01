// "Find": where the car is, seen from the wrist. Arrow, straight-line distance
// and rough walking time, plus lights and horn.
// PRIVACY: the car position arrives through Home Assistant and is compared
// with the watch GPS HERE. Neither is stored, logged or sent anywhere.
import * as hmUI from '@zos/ui'
import { createWidget, widget, prop } from '@zos/ui'
import { getDeviceInfo } from '@zos/device'
import { setPageBrightTime } from '@zos/display'
import { onGesture } from '@zos/interaction'
import { Geolocation, Compass } from '@zos/sensor'
import { px } from '@zos/utils'
import { BasePage } from '@zeppos/zml/base-page'
import { createT } from '../lib/i18n.js'
import { detectLang } from '../lib/detect-lang.js'
import { COLORS, positionTime } from '../lib/format.js'
import { distance, bearing, arrowAngle, walkingMinutes, distanceText, validPoint } from '../lib/geo.js'
import { createText, createRoundButton, createClock, clockText } from './screens/common.js'
import { cancelLayer } from './screens/layers.js'
import { orderFailed } from './screens/buzz.js'
import { orderAnswered, waitingNotice } from './screens/reply.js'
import { READ_ERRORS } from './screens/errors.js'

const HERE_M = 25
const RETRY_MS = 15000
const BRIGHT_MS = 120000
const LOST_MS = 20000 // without GPS signal for this long the last point is not trusted
const ARROW = 130

// GPS and compass drain the battery: they only run with the page in front.
// Each step on its own: a failure of one never leaves the other running.
function listen(ctx, on) {
  if (ctx.listening === on) return
  ctx.listening = on
  for (const [sensor, cb] of [[ctx.gps, ctx.onGps], [ctx.compass, ctx.onCompass]]) {
    if (!sensor) continue
    for (const step of on ? [() => sensor.onChange(cb), () => sensor.start()] : [() => sensor.offChange(cb), () => sensor.stop()]) {
      try {
        step()
      } catch (e) {
        // sensor not available now
      }
    }
  }
}

Page(
  BasePage({
    state: {},
    build() {
      const lang = detectLang()
      const t = createT(lang)
      const ctx = {
        W: getDeviceInfo().width, hmUI, lang, t, timers: [],
        state: { screen: 0, layer: null, layerId: 0, lastTap: 0 },
        car: null, me: null, heading: null, problem: null, busy: false, reading: false, angle: null,
        paintCurrent() {}
      }
      this._ctx = ctx
      ctx.tap = (cb) => {
        const now = Date.now()
        if (now - ctx.state.lastTap < 400) return
        ctx.state.lastTap = now
        cb()
      }
      try {
        setPageBrightTime({ brightTime: BRIGHT_MS }) // walking with the arrow in view
      } catch (e) {
        // the usual screen time applies
      }

      onGesture(() => false) // swiping right always goes back

      const clock = createClock(ctx, 0)
      // The widget is the whole screen, so the turning center is the same point
      // measured from the widget or from the screen
      const arrowAt = (angle) => ({
        x: 0, y: 0, w: ctx.W, h: ctx.W,
        pos_x: Math.round((ctx.W - ARROW) / 2), pos_y: px(138) - ARROW / 2,
        center_x: Math.round(ctx.W / 2), center_y: px(138),
        angle, src: 'navigation_v_130.png'
      })
      const arrow = createWidget(widget.IMG, arrowAt(0))
      arrow.setEnable(false)
      arrow.setProperty(prop.VISIBLE, false)
      const hint = createText(ctx, 0, { x: 60, y: 110, w: 360, h: 60, size: 24, color: COLORS.ORANGE, text: '' })
      const meters = createText(ctx, 0, { x: 0, y: 210, w: 480, h: 64, size: 54, text: '--' })
      const walk = createText(ctx, 0, { x: 0, y: 270, w: 480, h: 32, size: 23, text: '' })
      const when = createText(ctx, 0, { x: 0, y: 303, w: 480, h: 28, size: 18, color: COLORS.GRAY, text: '' })

      const paint = () => {
        let angle = null
        let warning = ''
        if (ctx.car && ctx.me) {
          const m = distance(ctx.me, ctx.car)
          const near = m < HERE_M
          meters.setProperty(prop.TEXT, near ? t('here') : distanceText(m, lang))
          walk.setProperty(prop.TEXT, near ? '' : `${t('walk', { n: walkingMinutes(m) })} · ${t('straight')}`)
          if (!near && ctx.heading === null) warning = t('compass_cal')
          else if (!near) angle = Math.round(arrowAngle(bearing(ctx.me, ctx.car), ctx.heading))
        } else {
          meters.setProperty(prop.TEXT, '--')
          walk.setProperty(prop.TEXT, '')
          warning = ctx.problem || (ctx.noGps ? t('gps_off') : ctx.car ? t('gps_search') : '…')
        }
        hint.setProperty(prop.TEXT, warning)
        when.setProperty(prop.TEXT, ctx.car ? positionTime(ctx.car.hora, undefined, lang) : '')
        if (angle !== ctx.angle) {
          if (angle !== null) arrow.setProperty(prop.MORE, arrowAt(angle))
          if ((angle === null) !== (ctx.angle === null)) arrow.setProperty(prop.VISIBLE, angle !== null)
          ctx.angle = angle
        }
      }

      ctx.ask = (method, params) => this.request({ method, params }, { timeout: 45000 })

      // The car position, read once (it is parked); again only if it failed
      const read = () => {
        if (ctx.car || ctx.reading || ctx.closed) return
        ctx.reading = true
        this.request({ method: 'ESTADO', params: { group: 'posicion' } })
          .then((r) => {
            if (!r || r.ok !== true) {
              ctx.problem = t((r && READ_ERRORS[r.error]) || 'err_read')
            } else if (validPoint(r.data)) {
              ctx.car = r.data
              ctx.problem = null
            } else {
              ctx.problem = t('no_position')
            }
          })
          .catch(() => { ctx.problem = t('err_phone') })
          .then(() => {
            ctx.reading = false
            if (!ctx.closed) paint()
          })
      }

      // One order at a time and NEVER retried, like on the main page
      const order = (action, refs, text) => {
        if (ctx.busy) {
          if (ctx.waitingCar) waitingNotice(ctx)
          return
        }
        ctx.busy = true
        refs.label.setProperty(prop.TEXT, '…')
        ctx.ask('ACCION', { action, value: null })
          .then((r) => {
            if (ctx.closed) return
            return orderAnswered(ctx, r)
          })
          .catch(() => { if (!ctx.closed) orderFailed(ctx, t('err_phone')) })
          .then(() => {
            ctx.busy = false
            if (!ctx.closed) refs.label.setProperty(prop.TEXT, text)
          })
      }
      const BUTTON = { y: 346, d: 92, iconSize: 44, iconDy: 11, textDy: 55, textSize: 16 }
      const lights = createRoundButton(ctx, 0, Object.assign({}, BUTTON, {
        x: 134, icon: 'car-light-high_b_44.png', text: t('lights'), onTap: () => order('luces', lights, t('lights'))
      }))
      const horn = createRoundButton(ctx, 0, Object.assign({}, BUTTON, {
        x: 254, icon: 'bullhorn_b_44.png', text: t('horn'), onTap: () => order('claxon', horn, t('horn'))
      }))

      try {
        const gps = new Geolocation()
        ctx.noGps = typeof gps.getEnabled === 'function' && gps.getEnabled() === false
        ctx.onGps = () => {
          const on = gps.getStatus() === 'A'
          const me = on ? { lat: Number(gps.getLatitude({ format: 'DD' })), lon: Number(gps.getLongitude({ format: 'DD' })) } : null
          if (!validPoint(me)) return // a short gap keeps the last one (see LOST_MS)
          ctx.noGps = false
          ctx.lastFix = Date.now()
          ctx.me = me
          paint()
        }
        ctx.gps = gps
      } catch (e) {
        ctx.noGps = true
      }
      try {
        const compass = new Compass()
        ctx.onCompass = () => {
          const a = compass.getStatus() ? Number(compass.getDirectionAngle()) : NaN
          const heading = isFinite(a) ? a : null
          // Small tremors do not repaint
          if (heading !== null && ctx.heading !== null && Math.abs(heading - ctx.heading) < 3) return
          if (heading === ctx.heading) return
          ctx.heading = heading
          paint()
        }
        ctx.compass = compass
      } catch (e) {
        ctx.heading = null
      }

      ctx.timers.push(setInterval(() => {
        clock.setProperty(prop.TEXT, clockText())
        if (ctx.me && ctx.gps.getStatus() === 'A') ctx.lastFix = Date.now()
        else if (ctx.me && Date.now() - ctx.lastFix > LOST_MS) {
          ctx.me = null
          paint()
        }
        read()
      }, RETRY_MS))
      listen(ctx, true)
      paint()
      read()
    },

    onPause() {
      if (this._ctx) listen(this._ctx, false)
    },

    onResume() {
      if (this._ctx && !this._ctx.closed) listen(this._ctx, true)
    },

    onDestroy() {
      const ctx = this._ctx
      if (!ctx) return
      ctx.closed = true
      for (const id of ctx.timers) clearInterval(id)
      cancelLayer(ctx)
      listen(ctx, false)
      ctx.car = ctx.me = null
    }
  })
)
