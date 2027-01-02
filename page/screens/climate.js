// Screen 4 · Climate. Quiet: one big button that heats (or cools) right now,
// and Customize below. Running: a ring that fills with the temperature inside,
// when it will be there, and Stop.
import { createWidget, widget, prop } from '@zos/ui'
import { px } from '@zos/utils'
import { put, createText, createRoundButton, createPill, showAll, showButton, createClock, createArc, arcEndAngle, bySeason, isSummer } from './common.js'
import { createCar } from './car.js'
import { openPanel } from './panel.js'
import { create as createCustomize } from './customize.js'
import { COLORS, hourText, insideTempText, readyHour, reached, riseEnd, riseLevel, targetTempText } from '../../lib/format.js'
import { seasonTemp } from '../../lib/prefs.js'

const none = (v) => v === null || v === undefined

// What goes with the climate: the seats as they were last left
const NAMES = { asiento_conductor: 'seat_driver', ventila_conductor: 'seat_driver', asiento_pasajero: 'seat_passenger', ventila_pasajero: 'seat_passenger', asiento_tras_izq: 'seat_rear', asiento_tras_der: 'seat_rear', volante: 'wheel' }
function seatsText(ctx) {
  const last = ctx.seatsNow()
  if (!last) return ctx.t('with_seats')
  const on = Object.keys(last).filter((key) => last[key] !== 'Off').map((key) => ctx.t(NAMES[key]))
  const names = on.filter((name, n) => on.indexOf(name) === n)
  return names.length ? names.join(' + ') : ctx.t('no_seats')
}

export function create(ctx, i) {
  const t = ctx.t

  // ---- Running ----
  const ring = createArc(ctx, i, { x: 12, y: 12, w: 456, width: 12, color: 0x2a2d31, level: 100 })
  const value = createArc(ctx, i, { x: 12, y: 12, w: 456, width: 12, color: COLORS.ORANGE, level: 0 })
  const car = createCar(ctx, i, { x: 84, y: 200, only: 'climate' })
  const degrees = createText(ctx, i, { x: 0, y: 72, w: 480, h: 88, size: 76, color: COLORS.ORANGE, text: '--°' })
  const phrase = createText(ctx, i, { x: 40, y: 158, w: 400, h: 34, size: 23, text: '' })
  const stop = createPill(ctx, i, { x: 175, y: 362, w: 130, h: 56, size: 23, text: t('stop'), onTap: () => ctx.send('preparar_parar', ctx.prepareValue(), { label: stop[1] }) })

  // ---- Quiet ----
  const clock = createClock(ctx, i, 28)
  const interior = createText(ctx, i, { x: 0, y: 66, w: 480, h: 32, size: 21, color: COLORS.GRAY, text: t('inside') })
  // A BUTTON cannot change its color: one per season
  const big = (season, icon, text, color) => () => {
    const refs = createRoundButton(ctx, i, {
      x: 164, y: 106, d: 152, color, icon: `${icon}_o_76.png`, iconSize: 76, iconDy: 22, textDy: 100, textSize: 20, text: t(text), textColor: COLORS.DARK,
      onTap: () => {
        if (season !== ctx.prefs.season) return
        if (ctx.prepareState(ctx.data.clima) !== 'off') return ctx.notice(t('no_data_yet'))
        ctx.send('preparar', ctx.prepareValue(), refs)
      }
    })
    refs.name = t(text)
    return refs
  }
  const go = bySeason(ctx, {
    winter: big('winter', 'car-seat-heater', 'heating', COLORS.ORANGE),
    summer: big('summer', 'car-seat-cooler', 'cooling', COLORS.BLUE)
  })
  go.now()
  const goal = createText(ctx, i, { x: 0, y: 268, w: 480, h: 34, size: 24, text: '' })
  const note = createText(ctx, i, { x: 0, y: 302, w: 480, h: 30, size: 19, color: COLORS.GRAY, text: t('with_seats') })
  const customize = createPill(ctx, i, { x: 145, y: 346, w: 190, h: 58, size: 22, text: t('customize'), onTap: () => openPanel(ctx, createCustomize, 'clima') })

  function paint(d) {
    d = d || {}
    const summer = isSummer(ctx)
    const c = d.clima || {}
    const on = ctx.prepareState(d) === 'on'
    const color = summer ? COLORS.BLUE : COLORS.ORANGE
    const wanted = on && !none(c.objetivo) ? c.objetivo : seasonTemp(ctx.prefs)

    showAll([ring, value, degrees, phrase, ...stop], on)
    showAll([interior, goal, note, ...customize], !on)
    const now = go.now()
    for (const season of Object.keys(go.made)) showButton(go.made[season], !on && go.made[season] === now)
    put(stop[1], prop.TEXT, t('stop'))
    put(now.label, prop.TEXT, now.name)

    if (on) {
      const there = reached(c.actual, wanted, ctx.prefs.season)
      const tone = there ? COLORS.GREEN : color
      put(value, prop.MORE, { end_angle: arcEndAngle(there ? 100 : riseLevel(ctx.rise, c.actual, wanted)), color: tone })
      put(degrees, prop.TEXT, none(c.actual) ? t('no_value_deg') : `${Math.round(c.actual)}°`)
      put(degrees, prop.COLOR, tone)
      put(phrase, prop.TEXT, there ? t('ready_go')
        : riseEnd(ctx.rise, c.actual, wanted, Date.now(), ctx.lang) || t(summer ? 'cooling_to' : 'heating_to', { temp: targetTempText(wanted, ctx.lang) }))
      car.paint({ heat: !summer && !there, cool: summer && !there, plug: null }, (ctx.data.principal || {}).modelo)
      return
    }
    car.paint(null)
    put(interior, prop.TEXT, `${t('inside')} · ${insideTempText(c.actual, ctx.lang)}`)
    put(goal, prop.TEXT, t('to_temp', { temp: targetTempText(wanted, ctx.lang) }))
    const hour = readyHour(d.programa)
    put(note, prop.TEXT, hour ? t('programmed', { time: hourText(hour) }) : seatsText(ctx))
    put(note, prop.COLOR, hour ? color : COLORS.GRAY)
  }

  return { clock, paint }
}
