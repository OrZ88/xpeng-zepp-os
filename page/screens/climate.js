// Screen 4 · Climate: interior, target with −/+, heat/cool (everything at once),
// the season extras and Customize, which opens the seats one by one.
// On/off: lower central zone (x180 y241 w120 h80), NOT the interior temperature
import { prop } from '@zos/ui'
import { put, createText, createZone, createRoundButton, paintRoundButton, showButton, createClock, createPrepare, createPill, bySeason } from './common.js'
import { notice } from './layers.js'
import { openPanel } from './panel.js'
import { create as createSeats } from './seats.js'
import { COLORS, clampTemp, insideTempText, targetTempText, ventLevelText, nextVent } from '../../lib/format.js'

const none = (v) => v === null || v === undefined

export function create(ctx, i) {
  const t = ctx.t
  const clock = createClock(ctx, i)

  const interior = createText(ctx, i, { x: 0, y: 56, w: 480, h: 36, size: 23, color: COLORS.GRAY, text: t('inside') })

  // Side buttons: defrost in winter; max cold and seat ventilation in summer
  const SIDE = { y: 104, d: 104, iconSize: 44, iconDy: 19, textDy: 69, textSize: 18, textColor: COLORS.TEXT }
  function toggle(x, key, icon, text, color) {
    const refs = createRoundButton(ctx, i, Object.assign({}, SIDE, {
      x, icon: `${icon}_b_44.png`, text: t(text), colorOn: color,
      onTap: () => {
        const state = (ctx.data.clima || {})[key]
        if (state !== 'on' && state !== 'off') return notice(ctx, t('no_data_yet'))
        ctx.send(`${key}_${state === 'on' ? 'no' : 'si'}`, null, refs)
      }
    }))
    refs.paint = (d) => {
      const on = d[key] === 'on'
      paintRoundButton(refs, { on, icon: `${icon}_${on ? 'o' : 'b'}_44.png`, text: on || d[key] === 'off' ? t(text) : '--', textColor: on ? COLORS.DARK : COLORS.TEXT })
    }
    return refs
  }
  const winter = () => [
    toggle(68, 'desempanar_del', 'car-defrost-front', 'front', COLORS.ORANGE),
    toggle(308, 'desempanar_tra', 'car-defrost-rear', 'rear', COLORS.ORANGE)
  ]
  const ventButton = () => {
    const vent = createRoundButton(ctx, i, Object.assign({}, SIDE, {
      x: 308, icon: 'fan_b_44.png', text: t('vent'),
      onTap: () => {
        const level = (ctx.data.clima || {}).ventila_conductor
        if (none(level)) return notice(ctx, t('no_data_yet'))
        ctx.send('ventilar', { plaza: 'conductor', nivel: nextVent(level) }, vent)
      }
    }))
    vent.paint = (d) => {
      const level = d.ventila_conductor
      const on = !none(level) && level !== 'Off'
      paintRoundButton(vent, {
        icon: on ? 'fan_a_44.png' : 'fan_b_44.png',
        text: none(level) ? '--' : on ? ventLevelText(level, ctx.lang) : t('vent'),
        textColor: on ? COLORS.BLUE : COLORS.TEXT
      })
    }
    return vent
  }
  const summer = () => [toggle(68, 'max_frio', 'snowflake', 'max_cold', COLORS.BLUE), ventButton()]
  const sides = bySeason(ctx, { winter, summer })
  sides.now()

  const prepare = createPrepare(ctx, i, { x: 182, y: 98, d: 116, iconDy: 20, textDy: 74, textSize: 18 }, 'clima')

  // − and +: change the on-screen target; it is sent ONCE, 1 s after the last tap
  createRoundButton(ctx, i, {
    x: 89, y: 236, d: 82, icon: 'minus_b_36.png', iconSize: 36, iconDy: 23, fast: true,
    onTap: () => changeTemp(-0.5)
  })
  createRoundButton(ctx, i, {
    x: 309, y: 236, d: 82, icon: 'plus_b_36.png', iconSize: 36, iconDy: 23, fast: true,
    onTap: () => changeTemp(0.5)
  })

  // Lower central zone: turns the climate on/off (the target sits on top)
  createZone(ctx, i, {
    x: 180, y: 241, w: 120, h: 80,
    onTap: () => {
      const c = (ctx.data.clima || {}).clima
      if (!c || c.estado === null || c.estado === undefined) return notice(ctx, t('no_data_yet'))
      ctx.send(c.estado === 'off' ? 'clima_encender' : 'clima_apagar', null, { label: climateState })
    }
  })
  const target = createText(ctx, i, { x: 160, y: 245, w: 160, h: 52, size: 38, text: t('no_value_deg') })
  const climateState = createText(ctx, i, { x: 0, y: 293, w: 480, h: 30, size: 20, color: COLORS.GRAY, text: t('no_data') })

  createPill(ctx, i, { x: 125, y: 342, w: 230, h: 62, size: 24, text: t('customize'), onTap: () => openPanel(ctx, createSeats, 'asientos') })

  let localTemp = null // target on screen (not sent yet)
  let pending = null // timer of the deferred send

  function changeTemp(delta) {
    const c = (ctx.data.clima || {}).clima
    const base = localTemp === null ? (c && c.objetivo) || 20 : localTemp
    localTemp = clampTemp(base + delta)
    put(target, prop.TEXT, targetTempText(localTemp, ctx.lang))
    if (pending) clearTimeout(pending)
    // A single send, 1 s after the last tap
    ctx.cancelTemp = () => { clearTimeout(pending); pending = null; localTemp = null }
    pending = setTimeout(() => {
      pending = null
      ctx.send('temperatura', localTemp, { label: target })
    }, 1000)
  }

  function paint(d) {
    d = d || {}
    const c = d.clima
    put(interior, prop.TEXT, `${t('inside')} · ${insideTempText(c && c.actual, ctx.lang)}`)
    put(climateState, prop.TEXT, c && c.estado && c.estado !== 'off' ? t('climate_on') : c && c.estado ? t('climate_off') : t('no_data'))

    // The HA target wins while no local change is pending
    if (pending === null) {
      if (c && c.objetivo !== null && c.objetivo !== undefined) {
        localTemp = null
        put(target, prop.TEXT, targetTempText(c.objetivo, ctx.lang))
      } else if (!c) {
        localTemp = null
        put(target, prop.TEXT, t('no_value_deg'))
      }
    }

    const now = sides.now()
    for (const season of Object.keys(sides.made)) {
      for (const b of sides.made[season]) showButton(b, sides.made[season] === now)
    }
    for (const b of now) b.paint(d)
    prepare.paint(d.calentando)
  }

  return { clock, paint }
}
