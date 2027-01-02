// Screen 3 · Charging: the car fills up to the %, with a white mark at the
// limit. The port light tells the three states apart: white, plugged in and
// waiting; green with the energy running along the cable, charging; green and
// still, finished.
// With a charging script in the settings (d.opciones) "Charge" asks how much
// first, and Stop goes through the script too.
import { createWidget, widget, prop } from '@zos/ui'
import { px } from '@zos/utils'
import { put, createText, createIcon, createPill, showAll, createClock } from './common.js'
import { createCar } from './car.js'
import { confirm, choose, notice } from './layers.js'
import { CAR_W, CAR_H } from '../../lib/car-art.js'
import { COLORS, batteryColor, chargeOptionText, chargeNowText, chargeEndText, lastChargeText, plugState } from '../../lib/format.js'

const X = 84
const Y = 160
const LIMITS = [80, 90, 100]
const none = (v) => v === null || v === undefined

export function create(ctx, i) {
  const t = ctx.t
  const clock = createClock(ctx, i, 22)
  const now = () => ctx.data.carga || {}

  const pct = createText(ctx, i, { x: 0, y: 60, w: 480, h: 74, size: 60, color: COLORS.GREEN, text: '--%' })
  const bolt = createIcon(ctx, i, { x: 318, y: 75, w: 44, h: 44, src: 'bolt_v_44.png' })

  const car = createCar(ctx, i, { x: X, y: Y, only: 'plug' })
  // What is left to charge, darkened; a green line where it is, a white one at the limit
  const rect = (o) => {
    const w = createWidget(widget.FILL_RECT, o)
    w.setEnable(false)
    return w
  }
  const shadeAt = (level) => ({
    x: i * ctx.W + px(X + (CAR_W * level) / 100), y: px(Y - 4), w: px((CAR_W * (100 - level)) / 100 + 2), h: px(CAR_H + 8), color: COLORS.BACKGROUND, alpha: 184
  })
  const markAt = (level) => ({ x: i * ctx.W + px(X + (CAR_W * level) / 100) - 1, y: px(Y - 4), w: px(3), h: px(CAR_H + 8), color: COLORS.GREEN })
  const shade = rect(shadeAt(0))
  const mark = rect(markAt(0))
  const limitMark = createIcon(ctx, i, { x: X, y: Y - 4, w: 3, h: 152, src: 'limit.png' })
  const limitText = createText(ctx, i, { x: X - 40, y: Y - 28, w: 80, h: 24, size: 17, text: '' })

  const state = createText(ctx, i, { x: 0, y: 312, w: 480, h: 36, size: 24, text: t('no_data') })
  const detail = createText(ctx, i, { x: 0, y: 347, w: 480, h: 30, size: 19, color: COLORS.GRAY, text: '' })

  // One or two buttons at the bottom, whatever the moment calls for
  const slots = [116, 244, 180].map((x) => {
    const slot = { onTap: null }
    slot.widgets = createPill(ctx, i, { x, y: 386, w: 120, h: 50, size: 18, onTap: () => slot.onTap && slot.onTap(slot) })
    slot.label = slot.widgets[1]
    showAll(slot.widgets, false)
    return slot
  })
  function paintSlots(buttons) {
    const used = buttons.length === 1 ? [slots[2]] : slots.slice(0, buttons.length)
    slots.forEach((slot) => {
      const b = buttons[used.indexOf(slot)]
      slot.onTap = b ? b.onTap : null
      showAll(slot.widgets, !!b)
      if (!b) return
      put(slot.label, prop.TEXT, b.text)
      put(slot.label, prop.COLOR, b.color || COLORS.TEXT)
    })
  }

  // ---- What each button does ----
  const limit = (d) => ({
    text: none(d.limite) ? '--' : t('charge_to', { n: Math.round(d.limite) }),
    onTap: (slot) => {
      const value = now().limite
      if (none(value)) return notice(ctx, t('no_data_yet'))
      choose(ctx, {
        title: t('charge_to_now', { n: Math.round(value) }),
        options: LIMITS.map((v) => ({ value: v, text: `${v}%` })),
        onChoose: (v) => { if (v !== now().limite) ctx.send('limite', v, slot) }
      })
    }
  })
  const start = { text: t('charge'), color: COLORS.GREEN, onTap: (slot) => ctx.send('carga_empezar', null, slot) }
  const ask = {
    text: t('charge'), color: COLORS.GREEN,
    onTap: (slot) =>
      choose(ctx, {
        title: t('how_much'),
        options: (now().opciones || []).map((value) => ({ value, text: chargeOptionText(value) })),
        onChoose: (value) => ctx.send('cargar', value, slot)
      })
  }
  const stop = {
    text: t('stop'), color: COLORS.ORANGE,
    onTap: (slot) =>
      confirm(ctx, {
        title: t('confirm_stop_charge'),
        icon: 'stop_b_44.png', iconSize: 44,
        color: COLORS.CIRCLE, buttonTextColor: COLORS.ORANGE,
        onAccept: () => ctx.send(now().opciones ? 'cargar_parar' : 'carga_parar', null, slot)
      })
  }
  const port = (d) => (d.puerto === 'open'
    ? { text: t('close_port'), onTap: (slot) => ctx.send('puerto_cerrar', null, slot) }
    : {
        text: t('open_port'),
        onTap: (slot) => {
          if (now().puerto !== 'closed') return notice(ctx, t('no_data_yet'))
          confirm(ctx, {
            title: t('confirm_port'),
            icon: 'ev-plug-type2_n_56.png', iconSize: 56,
            color: COLORS.CIRCLE, buttonTextColor: COLORS.ORANGE,
            onAccept: () => ctx.send('puerto_abrir', null, slot)
          })
        }
      })

  function paint(d) {
    d = d || {}
    const b = none(d.bateria) ? null : d.bateria
    const plug = plugState(d)
    const charging = plug === 'on'
    const script = !!d.opciones
    const preparing = script && !charging && d.preparando === 'on'
    const level = Math.max(0, Math.min(100, b || 0))

    put(pct, prop.TEXT, b === null ? '--%' : `${Math.round(b)}%`)
    put(pct, prop.COLOR, batteryColor(b))
    put(bolt, prop.VISIBLE, charging)
    car.paint({ plug }, (ctx.data.principal || {}).modelo)

    const filling = charging && b !== null
    put(shade, prop.MORE, shadeAt(level))
    put(mark, prop.MORE, markAt(level))
    const showLimit = filling && !none(d.limite) && d.limite > level
    if (showLimit) {
      const x = X + (CAR_W * Math.min(100, d.limite)) / 100
      put(limitMark, prop.MORE, { x: i * ctx.W + px(x) - 1, y: px(Y - 4), w: px(3), h: px(152) })
      put(limitText, prop.MORE, { x: i * ctx.W + px(x - 40), y: px(Y - 28), w: px(80), h: px(24) })
      put(limitText, prop.TEXT, `${Math.round(d.limite)}%`)
    }
    showAll([shade, mark], filling)
    showAll([limitMark, limitText], showLimit)

    const last = lastChargeText(d, ctx.lang)
    const range = (ctx.data.principal || {}).autonomia
    const say = (a, c) => { put(state, prop.TEXT, a); put(detail, prop.TEXT, c) }
    if (charging) say(chargeEndText(d.restante, undefined, ctx.lang), chargeNowText(d, ctx.lang))
    else if (preparing) say(plug ? t('preparing') : t('plug_in'), plug ? t('plugged') : '')
    else if (plug === 'end') say(t('charge_end'), t('unplug_when'))
    else if (plug === 'in') say(t('plugged'), last)
    else if (d.enchufado === 'off') say(t('unplugged'), last || (none(range) ? '' : t('of_range', { n: Math.round(range) })))
    else say(none(b) ? t('no_data') : t('plug_unknown'), last)

    const first = d.enchufado === 'off' ? port(d) : limit(d)
    if (none(b) && none(d.enchufado)) paintSlots([])
    else if (charging || preparing) paintSlots([limit(d), stop])
    else if (script) paintSlots([first, ask])
    else if (d.enchufado === 'off') paintSlots([limit(d), first])
    else paintSlots(plug === 'in' ? [first, start] : [first])
  }

  return { clock, paint }
}
