// Screen 5 · Charging: arc with the %, power, charge limit and start/stop.
// With a charging script in the settings (d.opciones) "Charge" asks how much
// first, and Stop goes through the script too.
import { prop } from '@zos/ui'
import { createText, createRoundButton, paintRoundButton, showButton, createClock, createArc, arcEndAngle } from './common.js'
import { confirm, choose, notice } from './layers.js'
import { COLORS, batteryColor, minutesText, decimalNumber, chargeOptionText } from '../../lib/format.js'

export function create(ctx, i) {
  const t = ctx.t
  const clock = createClock(ctx, i, 28)

  // Arc background (gray, always at 100 %); the value arc only changes angle and color
  createArc(ctx, i, { x: 10, y: 10, w: 460, color: 0x222222, level: 100 })
  const valueArc = createArc(ctx, i, { x: 10, y: 10, w: 460, color: COLORS.GREEN, level: 0 })

  const pct = createText(ctx, i, { x: 0, y: 72, w: 480, h: 76, size: 60, color: COLORS.GREEN, text: '--%' })
  const state = createText(ctx, i, { x: 0, y: 144, w: 480, h: 36, size: 24, text: t('no_data') })
  const detail = createText(ctx, i, { x: 0, y: 179, w: 480, h: 30, size: 20, color: COLORS.GRAY, text: '' })
  const limitTitle = createText(ctx, i, { x: 0, y: 217, w: 480, h: 30, size: 19, color: COLORS.GRAY, text: t('charge_to') })

  // Limit kept by the car itself: the current limit is green
  const limits = [[80, 81], [90, 197], [100, 313]].map(([value, x]) => {
    const refs = createRoundButton(ctx, i, {
      x, y: 247, d: 86, textDy: 26, textSize: 25, text: `${value}%`, colorOn: COLORS.GREEN,
      onTap: () => {
        const now = (ctx.data.carga || {}).limite
        if (now === null || now === undefined) return notice(ctx, t('no_data_yet'))
        if (now !== value) ctx.send('limite', value, refs)
      }
    })
    refs.value = value
    return refs
  })

  const withScript = () => !!(ctx.data.carga || {}).opciones

  // Start (plugged in and idle) or Stop (charging, asks first); hidden otherwise
  const BUTTON = { x: 194, y: 348, d: 92, iconSize: 40, iconDy: 12, textDy: 55, textSize: 16 }
  const start = createRoundButton(ctx, i, Object.assign({}, BUTTON, {
    icon: 'play_b_40.png', text: t('start'), onTap: () => ctx.send('carga_empezar', null, start)
  }))
  const stop = createRoundButton(ctx, i, Object.assign({}, BUTTON, {
    icon: 'stop_b_44.png', text: t('stop'),
    onTap: () =>
      confirm(ctx, {
        title: t('confirm_stop_charge'),
        icon: 'stop_b_44.png', iconSize: 44,
        color: COLORS.CIRCLE, buttonTextColor: COLORS.ORANGE,
        onAccept: () => ctx.send(withScript() ? 'cargar_parar' : 'carga_parar', null, stop)
      })
  }))
  const ask = createRoundButton(ctx, i, Object.assign({}, BUTTON, {
    icon: 'play_b_40.png', text: t('charge'), textColor: COLORS.GREEN,
    onTap: () =>
      choose(ctx, {
        title: t('how_much'),
        options: ((ctx.data.carga || {}).opciones || []).map((value) => ({ value, text: chargeOptionText(value) })),
        onChoose: (value) => ctx.send('cargar', value, ask)
      })
  }))
  showButton(ask, false)
  showButton(start, false)
  showButton(stop, false)

  function paint(d) {
    d = d || {}
    const b = d.bateria === null || d.bateria === undefined ? null : d.bateria
    const charging = d.cargando === 'on'
    const plugged = d.enchufado === 'on'
    const script = !!d.opciones
    const preparing = script && !charging && d.preparando === 'on'

    valueArc.setProperty(prop.MORE, { end_angle: arcEndAngle(b), color: batteryColor(b) })

    pct.setProperty(prop.TEXT, b === null || b === undefined ? '--%' : `${Math.round(b)}%`)
    pct.setProperty(prop.COLOR, batteryColor(b))

    const kw = decimalNumber(d.potencia, 1, ctx.lang)
    if (charging) {
      state.setProperty(prop.TEXT, kw === null ? t('charging') : t('charging_kw', { n: kw }))
      detail.setProperty(prop.TEXT, t('remaining', { time: minutesText(d.restante, ctx.lang) }))
    } else if (preparing) {
      state.setProperty(prop.TEXT, plugged ? t('preparing') : t('plug_in'))
      detail.setProperty(prop.TEXT, plugged ? t('plugged') : '')
    } else {
      state.setProperty(prop.TEXT, d.cargando === 'off' ? t('not_charging') : t('no_data'))
      detail.setProperty(prop.TEXT, plugged ? t('plugged') : d.enchufado === 'off' ? t('unplugged') : '')
    }

    // A limit set elsewhere (85 %...) lights no button: its value is written
    const limit = d.limite
    const other = typeof limit === 'number' && !limits.some((l) => l.value === limit)
    limitTitle.setProperty(prop.TEXT, other ? t('charge_to_now', { n: Math.round(limit) }) : t('charge_to'))
    for (const l of limits) {
      paintRoundButton(l, { on: l.value === limit, text: `${l.value}%`, textColor: l.value === limit ? COLORS.DARK : COLORS.TEXT })
    }

    // paint() also runs when an order ends: the "…" must not stay
    paintRoundButton(stop, { text: t('stop') })
    paintRoundButton(start, { text: t('start') })
    paintRoundButton(ask, { text: t('charge') })
    showButton(stop, charging || preparing)
    showButton(start, !script && plugged && d.cargando === 'off')
    showButton(ask, script && !charging && !preparing)
  }

  return { clock, paint }
}
