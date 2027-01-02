// Screen 1 · Main: the car with everything that is going on, and three buttons
import { prop, align } from '@zos/ui'
import { put, createText, createIcon, createZone, createRoundButton, paintRoundButton, createClock, createPrepare } from './common.js'
import { createCar } from './car.js'
import { confirm, notice } from './layers.js'
import { COLORS, batteryColor, carState, dataTime, stateBits } from '../../lib/format.js'
import { seasonTemp } from '../../lib/prefs.js'

const LINE = { y: 285, h: 36, size: 23 }

export function create(ctx, i) {
  const t = ctx.t

  // Tapping the car or the line below asks the car for fresh data. The zones
  // are black: they go first, below everything.
  createZone(ctx, i, { x: 84, y: 122, w: 312, h: 144, onTap: () => ctx.refreshAndRead() })
  createZone(ctx, i, { x: 150, y: 276, w: 180, h: 48, onTap: () => ctx.refreshAndRead() })
  const car = createCar(ctx, i, { x: 84, y: 122 })

  const clock = createClock(ctx, i)
  const pct = createText(ctx, i, { x: 76, y: 52, w: 150, h: 48, size: 38, color: COLORS.GREEN, text: '--%' })
  const bolt = createIcon(ctx, i, { x: 202, y: 62, w: 28, h: 28, src: 'bolt_v_28.png' })
  put(bolt, prop.VISIBLE, false)
  const range = createText(ctx, i, { x: 236, y: 52, w: 164, h: 48, size: 36, text: t('no_value_km') })

  // What is going on, in up to two colors: one text in the middle, or two that
  // meet at a point worked out from their length
  const data = createText(ctx, i, Object.assign({ x: 0, w: 480, text: t('no_data') }, LINE))
  const pair = [align.RIGHT, align.LEFT].map((side) => createText(ctx, i, Object.assign({ x: 0, w: 240, side }, LINE)))

  function paintLine(bits) {
    const two = bits.length === 2
    if (two) {
      const [a, b] = [`${bits[0].text} · `, bits[1].text]
      const split = Math.round(240 + ((a.length - b.length) * LINE.size) / 4)
      const at = (w, x, width, text, color) => {
        put(w, prop.MORE, { x: i * ctx.W + Math.round((x * ctx.W) / 480), w: Math.round((width * ctx.W) / 480) })
        put(w, prop.TEXT, text)
        put(w, prop.COLOR, color)
      }
      at(pair[0], 0, split, a, bits[0].color)
      at(pair[1], split, 480 - split, b, bits[1].color)
    } else {
      put(data, prop.TEXT, bits[0].text)
      put(data, prop.COLOR, bits[0].color)
    }
    put(data, prop.VISIBLE, !two)
    for (const w of pair) put(w, prop.VISIBLE, two)
  }

  // Three 90-unit buttons: lock, X-Guard and heat/cool (created ONCE, then only setProperty)
  const lock = createRoundButton(ctx, i, {
    x: 85, y: 327, d: 90, icon: 'lock_b_48.png', iconSize: 48, iconDy: 8, textDy: 55,
    textSize: 16, text: '--',
    onTap: () => {
      const d = ctx.data.principal || {}
      if (d.cierre === 'locked') {
        confirm(ctx, {
          title: t('confirm_unlock'),
          icon: 'lock-open-variant_o_64.png', iconSize: 64,
          color: COLORS.GREEN,
          onAccept: () => ctx.send('abrir', null, lock)
        })
      } else if (d.cierre === 'unlocked') {
        ctx.send('cerrar', ctx.prefs.guardOnLock ? { guard: true } : null, lock)
      } else {
        notice(ctx, t('no_data_yet'))
      }
    }
  })

  const xguard = createRoundButton(ctx, i, {
    x: 195, y: 349, d: 90, icon: 'cctv_b_44.png', iconSize: 44, iconDy: 10, textDy: 54,
    textSize: 16, text: t('xguard'),
    onTap: () => {
      const d = ctx.data.principal || {}
      if (d.xguard === 'on') {
        // Turning the guard off asks for confirmation
        confirm(ctx, {
          title: t('confirm_xguard'),
          icon: 'cctv_o_44.png', iconSize: 44,
          color: COLORS.GREEN,
          onAccept: () => ctx.send('xguard_no', null, xguard)
        })
      } else if (d.xguard === 'off') {
        ctx.send('xguard_si', null, xguard)
      } else {
        notice(ctx, t('no_data_yet'))
      }
    }
  })

  const prepare = createPrepare(ctx, i, { x: 305, y: 327, d: 90, iconDy: 8, textDy: 55, textSize: 16 })

  function paint(d) {
    d = d || {}
    const season = ctx.prefs.season
    // With no model read, the picture already there stays
    car.paint(carState(d, season), d.modelo)
    const b = d.bateria
    put(pct, prop.TEXT, b === null || b === undefined ? '--%' : `${Math.round(b)}%`)
    put(pct, prop.COLOR, batteryColor(b))
    put(bolt, prop.VISIBLE, d.cargando === 'on')
    put(range, prop.TEXT,
      d.autonomia === null || d.autonomia === undefined ? t('no_value_km') : t('km', { n: Math.round(d.autonomia) })
    )

    // One line: no phone, then what is going on, then the time of the data.
    // Old data says so next to what it tells.
    const time = dataTime(d.ultimo_dato, undefined, ctx.lang)
    const old = { text: time.text, color: time.stale ? COLORS.ORANGE : COLORS.GRAY }
    const bits = stateBits(d, season, seasonTemp(ctx.prefs), undefined, ctx.lang)
    if (ctx.state.noPhone) paintLine([{ text: t('err_phone'), color: COLORS.ORANGE }])
    else if (!bits.length) paintLine([old])
    else if (bits.length === 1 && time.stale) paintLine([{ text: bits[0].text, color: bits[0].color }, { text: t('ago_short', { n: time.hours }), color: COLORS.ORANGE }])
    else paintLine(bits)

    // Lock button (never recreated: only setProperty)
    if (d.cierre === 'locked') {
      paintRoundButton(lock, { icon: 'lock_v_48.png', text: t('locked'), textColor: COLORS.GREEN })
    } else if (d.cierre === 'unlocked') {
      paintRoundButton(lock, { icon: 'lock-open-variant_n_48.png', text: t('unlocked'), textColor: COLORS.ORANGE })
    } else {
      paintRoundButton(lock, { icon: 'lock_b_48.png', text: '--', textColor: COLORS.TEXT })
    }

    // X-Guard: white when off, green "Guarding" when on
    if (d.xguard === 'on') {
      paintRoundButton(xguard, { icon: 'cctv_v_44.png', text: t('guarding'), textColor: COLORS.GREEN })
    } else {
      paintRoundButton(xguard, { icon: 'cctv_b_44.png', text: d.xguard === 'off' ? t('xguard') : '--', textColor: COLORS.TEXT })
    }

    prepare.paint(ctx.prepareState(d))
  }

  return { clock, paint, refs: { data } }
}
