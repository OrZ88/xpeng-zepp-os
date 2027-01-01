// Customize: seat by seat (and wheel in winter), opened from Climate.
// Every tap moves to the next level
// Unknown state: "--" and a tap sends nothing
import { createRoundButton, paintRoundButton, showButton, createClock, bySeason } from './common.js'
import { notice } from './layers.js'
import { COLORS, seatLevelText, wheelLevelText, ventLevelText, nextSeat, nextWheel, nextVent } from '../../lib/format.js'

function seatButton(ctx, i, cfg) {
  const refs = createRoundButton(
    ctx,
    i,
    Object.assign({ iconSize: 48, iconDy: 18, textDy: 70, textSize: 17, icon: cfg.iconOff }, cfg, {
      onTap: () => refs.onTap()
    })
  )

  refs.onTap = () => {
    const current = (ctx.data.asientos || {})[cfg.key]
    if (current === null || current === undefined) return notice(ctx, ctx.t('no_data_yet'))
    ctx.send(cfg.action, cfg.value(current), refs)
  }

  refs.paint = (d) => {
    if (d === null || d === undefined) {
      paintRoundButton(refs, { icon: cfg.iconOff, text: '--', textColor: COLORS.TEXT })
    } else {
      const on = d !== 'Off'
      paintRoundButton(refs, { icon: on ? cfg.iconOn : cfg.iconOff, text: cfg.textOf(d, ctx.lang), textColor: on ? cfg.colorText : COLORS.TEXT })
    }
  }
  return refs
}

export function create(ctx, i) {
  const clock = createClock(ctx, i)

  const heated = (key, plaza, x, y) =>
    seatButton(ctx, i, {
      key, x, y, d: 108, text: '--', colorText: COLORS.ORANGE,
      iconOff: 'car-seat-heater_b_48.png', iconOn: 'car-seat-heater_n_48.png',
      action: 'asiento', value: (current) => ({ plaza, nivel: nextSeat(current) }), textOf: seatLevelText
    })
  const cooled = (key, plaza, x) =>
    seatButton(ctx, i, {
      key, x, y: 186, d: 108, text: '--', colorText: COLORS.BLUE,
      iconOff: 'car-seat-cooler_b_48.png', iconOn: 'car-seat-cooler_a_48.png',
      action: 'ventilar', value: (current) => ({ plaza, nivel: nextVent(current) }), textOf: ventLevelText
    })

  const winter = () => ({
    asiento_conductor: heated('asiento_conductor', 'conductor', 74, 86),
    asiento_pasajero: heated('asiento_pasajero', 'pasajero', 298, 86),
    asiento_tras_izq: heated('asiento_tras_izq', 'trasero_izq', 74, 286),
    asiento_tras_der: heated('asiento_tras_der', 'trasero_der', 298, 286),
    // Wheel: Off -> Low -> Medium -> High
    volante: seatButton(ctx, i, {
      key: 'volante', x: 186, y: 186, d: 108, text: '--', colorText: COLORS.ORANGE,
      iconOff: 'steering_b_48.png', iconOn: 'steering_n_48.png',
      action: 'volante', value: (current) => ({ nivel: nextWheel(current) }), textOf: wheelLevelText
    })
  })
  // Only the two front seats are ventilated
  const summer = () => ({
    ventila_conductor: cooled('ventila_conductor', 'conductor', 98),
    ventila_pasajero: cooled('ventila_pasajero', 'pasajero', 274)
  })
  const sets = bySeason(ctx, { winter, summer })
  sets.now()

  function paint(d) {
    d = d || {}
    const now = sets.now()
    for (const season of Object.keys(sets.made)) {
      const set = sets.made[season]
      for (const key of Object.keys(set)) showButton(set[key], set === now)
    }
    for (const key of Object.keys(now)) now[key].paint(d[key])
  }

  const widgets = () => {
    const out = [clock]
    for (const season of Object.keys(sets.made)) {
      for (const b of Object.values(sets.made[season])) out.push(b.button, b.icon, b.label)
    }
    return out.filter(Boolean)
  }
  return { clock, paint, widgets }
}
