// Seat by seat (and the wheel in winter), opened from Customize. The three bars
// are the level; every tap moves to the next one.
// Unknown state: a dash and a tap sends nothing
import { createWidget, widget, prop } from '@zos/ui'
import { px } from '@zos/utils'
import { put, createRoundButton, paintRoundButton, createText, createClock, widgetsOf } from './common.js'
import { notice } from './layers.js'
import { COLORS, SEAT_OPTIONS, VENT_OPTIONS, WHEEL_OPTIONS, levelOf, nextSeat, nextWheel, nextVent } from '../../lib/format.js'

const D = 112
const DARK_BAR = 0x4b5159

function seatButton(ctx, i, cfg) {
  const x = cfg.cx - D / 2
  const y = cfg.cy - D / 2
  const refs = createRoundButton(ctx, i, { x, y, d: D, iconSize: cfg.size || 56, iconDy: cfg.dy || 18, icon: cfg.iconOff, onTap: () => refs.onTap() })
  const barAt = (n, color) => ({ x: i * ctx.W + px(cfg.cx - 27 + n * 19), y: px(cfg.cy + 28), w: px(15), h: px(6), radius: px(3), color })
  const bars = [0, 1, 2].map((n) => {
    const w = createWidget(widget.FILL_RECT, barAt(n, DARK_BAR))
    w.setEnable(false)
    return w
  })
  // The "…" of an order shows in the name
  refs.label = createText(ctx, i, { x: cfg.cx - 70, y: cfg.labelY, w: 140, h: 26, size: 18, color: COLORS.GRAY, text: '' })
  refs.bars = bars
  refs.onTap = () => {
    const current = (ctx.data.asientos || {})[cfg.key]
    if (current === null || current === undefined) return notice(ctx, ctx.t('no_data_yet'))
    if (ctx.state.busy) return ctx.send(cfg.action, null, refs) // it only tells why not
    const value = cfg.value(current)
    // Heat (or Cool) does this again the next time: what is on the screen after the tap
    ctx.keepSeats(Object.assign(cfg.all(), { [cfg.key]: value.nivel }))
    ctx.send(cfg.action, value, refs)
  }
  refs.paint = (d) => {
    const known = d !== null && d !== undefined
    const level = known ? levelOf(cfg.options, d) : 0
    paintRoundButton(refs, { icon: level ? cfg.iconOn : cfg.iconOff, text: known ? cfg.name : `${cfg.name} --`.trim() })
    bars.forEach((w, n) => put(w, prop.MORE, barAt(n, n < level ? cfg.color : DARK_BAR)))
  }
  return refs
}

export function create(ctx, i) {
  const t = ctx.t
  const clock = createClock(ctx, i, 14)
  const all = () => Object.keys(seats).reduce((out, key) => Object.assign(out, { [key]: (ctx.data.asientos || {})[key] || 'Off' }), {})
  const heated = (key, plaza, name, cx, cy, labelY) => seatButton(ctx, i, {
    all, key, name: t(name), cx, cy, labelY, color: COLORS.ORANGE, options: SEAT_OPTIONS, size: 48, dy: 22,
    iconOff: 'car-seat-heater_b_48.png', iconOn: 'car-seat-heater_n_48.png',
    action: 'asiento', value: (current) => ({ plaza, nivel: nextSeat(current) })
  })
  const cooled = (key, plaza, name, cx) => seatButton(ctx, i, {
    all, key, name: t(name), cx, cy: 222, labelY: 132, color: COLORS.BLUE, options: VENT_OPTIONS, size: 48, dy: 22,
    iconOff: 'car-seat-cooler_b_48.png', iconOn: 'car-seat-cooler_a_48.png',
    action: 'ventilar', value: (current) => ({ plaza, nivel: nextVent(current) })
  })
  // Only the two front seats are ventilated
  const seats = ctx.prefs.season === 'summer'
    ? { ventila_conductor: cooled('ventila_conductor', 'conductor', 'seat_driver', 140), ventila_pasajero: cooled('ventila_pasajero', 'pasajero', 'seat_passenger', 340) }
    : {
        asiento_conductor: heated('asiento_conductor', 'conductor', 'seat_driver', 140, 140, 56),
        asiento_pasajero: heated('asiento_pasajero', 'pasajero', 'seat_passenger', 340, 140, 56),
        asiento_tras_izq: heated('asiento_tras_izq', 'trasero_izq', 'seat_rear', 140, 306, 364),
        asiento_tras_der: heated('asiento_tras_der', 'trasero_der', 'seat_rear', 340, 306, 364),
        // Wheel: Off -> Low -> Medium -> High
        volante: seatButton(ctx, i, {
          all, key: 'volante', name: '', cx: 240, cy: 222, labelY: 280, color: COLORS.ORANGE, options: WHEEL_OPTIONS, size: 48, dy: 22,
          iconOff: 'steering_b_48.png', iconOn: 'steering_n_48.png',
          action: 'volante', value: (current) => ({ nivel: nextWheel(current) })
        })
      }

  function paint(d) {
    for (const key of Object.keys(seats)) seats[key].paint((d || {})[key])
  }
  const list = Object.values(seats)
  return {
    clock, paint, back: { x: 186, y: 398, w: 108, h: 50 },
    widgets: () => [clock, ...widgetsOf(list), ...list.reduce((out, b) => out.concat(b.bars), [])]
  }
}
