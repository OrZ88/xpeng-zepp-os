// Customize, opened from Climate: the hour, the seats, and the season extras
import { createRoundButton, paintRoundButton, createClock, createText, widgetsOf } from './common.js'
import { notice } from './layers.js'
import { closePanel, openPanel } from './panel.js'
import { create as createSeats } from './seats.js'
import { create as createHour } from './hour.js'
import { COLORS, hourText, readyHour } from '../../lib/format.js'

export function create(ctx, i) {
  const t = ctx.t
  const clock = createClock(ctx, i, 22)
  const title = createText(ctx, i, { x: 0, y: 60, w: 480, h: 36, size: 24, text: t('customize') })
  const summer = ctx.prefs.season === 'summer'
  const color = summer ? COLORS.BLUE : COLORS.ORANGE

  // Each one opens in place of this panel and comes back to it
  const go = (make, group) => () => {
    closePanel(ctx)
    openPanel(ctx, make, group, create, 'clima')
  }
  const BIG = { y: 106, d: 132, iconSize: 56, iconDy: 24, textDy: 84, textSize: 18 }
  const hour = createRoundButton(ctx, i, Object.assign({ x: 96, icon: 'clock_b_56.png', text: t('at_hour'), onTap: go(createHour, 'clima') }, BIG))
  const seats = createRoundButton(ctx, i, Object.assign({ x: 252, icon: `car-seat-${summer ? 'cooler' : 'heater'}_b_56.png`, text: t('seats'), onTap: go(createSeats, 'asientos') }, BIG))

  const toggle = (x, key, icon, text) => {
    const refs = createRoundButton(ctx, i, {
      x, y: 250, d: 94, iconSize: 44, iconDy: 13, textDy: 59, textSize: 16, icon: `${icon}_b_44.png`, text: t(text), colorOn: color,
      onTap: () => {
        const state = (ctx.data.clima || {})[key]
        if (state !== 'on' && state !== 'off') return notice(ctx, t('no_data_yet'))
        ctx.send(`${key}_${state === 'on' ? 'no' : 'si'}`, null, refs)
      }
    })
    refs.paint = (d) => {
      const on = d[key] === 'on'
      paintRoundButton(refs, { on, icon: `${icon}_${on ? 'o' : 'b'}_44.png`, text: on || d[key] === 'off' ? t(text) : '--', textColor: on ? COLORS.DARK : COLORS.TEXT })
    }
    return refs
  }
  const extras = summer
    ? [toggle(193, 'max_frio', 'snowflake', 'max_cold')]
    : [toggle(134, 'desempanar_del', 'car-defrost-front', 'front'), toggle(252, 'desempanar_tra', 'car-defrost-rear', 'rear')]

  function paint(d) {
    d = d || {}
    const ready = readyHour(d.programa)
    paintRoundButton(hour, { text: ready ? hourText(ready) : t('at_hour'), textColor: ready ? color : COLORS.TEXT })
    for (const b of extras) b.paint(d)
  }
  return { clock, paint, widgets: () => [clock, title, ...widgetsOf([hour, seats, ...extras])], back: { x: 180, y: 362, w: 120, h: 54 } }
}
