// "At a time": the hour the car has to be ready at. It goes to the climate
// schedule of the car itself, once: nothing is kept in Home Assistant.
import { prop } from '@zos/ui'
import { put, createText, createPill, createRoundButton, showAll, createClock, widgetsOf } from './common.js'
import { notice } from './layers.js'
import { COLORS, AHEAD_MIN, addMinutes, hourText, readyHour } from '../../lib/format.js'

const STEP = 15

export function create(ctx, i) {
  const t = ctx.t
  const color = ctx.prefs.season === 'summer' ? COLORS.BLUE : COLORS.ORANGE
  const clock = createClock(ctx, i, 22)
  const title = createText(ctx, i, { x: 40, y: 78, w: 400, h: 36, size: 23, text: t('which_hour') })
  const time = createText(ctx, i, { x: 124, y: 138, w: 232, h: 104, size: 84, color, text: '--:--' })
  const starts = createText(ctx, i, { x: 0, y: 252, w: 480, h: 32, size: 20, color: COLORS.GRAY, text: '' })

  let chosen = null // ready hour on the screen, until it is sent
  const programa = () => (ctx.data.clima || {}).programa
  // What the car had the last time, in quarters; 8:00 the first time
  const shown = () => {
    if (chosen) return chosen
    const last = programa() && programa().hora
    return last ? addMinutes(last, AHEAD_MIN) : '08:00'
  }
  const move = (min) => () => {
    const [h, m] = shown().split(':').map(Number)
    const quarter = min > 0 ? Math.floor(m / STEP) * STEP : Math.ceil(m / STEP) * STEP
    chosen = addMinutes(`${h}:00`, quarter + min)
    paint()
  }
  const side = (x, icon, min) => createRoundButton(ctx, i, { x, y: 150, d: 84, icon: `${icon}_b_36.png`, iconSize: 36, iconDy: 24, fast: true, onTap: move(min) })
  const less = side(36, 'minus', -STEP)
  const more = side(360, 'plus', STEP)

  // The same hour the car already has: the button takes it away instead
  const send = (pill, action, value) => () => {
    if (!programa()) return notice(ctx, t('no_data_yet'))
    ctx.send(action, value && value(), { label: pill()[1] })
  }
  const PILL = { x: 145, y: 296, w: 190, h: 60, size: 23 }
  const set = createPill(ctx, i, Object.assign({ bg: color, color: COLORS.DARK, text: t('program'), onTap: send(() => set, 'programar', () => ({ start: addMinutes(shown(), -AHEAD_MIN) })) }, PILL))
  const remove = createPill(ctx, i, Object.assign({ text: t('program_off'), onTap: send(() => remove, 'programar_no') }, PILL))

  function paint() {
    const hour = shown()
    put(time, prop.TEXT, hourText(hour))
    put(starts, prop.TEXT, t('starts_at', { time: hourText(addMinutes(hour, -AHEAD_MIN)) }))
    const same = readyHour(programa()) === hour
    showAll(set, !same)
    showAll(remove, same)
    put(set[1], prop.TEXT, t('program'))
    put(remove[1], prop.TEXT, t('program_off'))
  }
  return {
    clock, paint, back: { x: 186, y: 376, w: 108, h: 54 },
    widgets: () => [clock, title, time, starts, ...set, ...remove, ...widgetsOf([less, more])]
  }
}
