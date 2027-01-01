// Screen 1 · Main (like the mock-up, with X-Guard)
import { createWidget, widget, prop } from '@zos/ui'
import { px } from '@zos/utils'
import { put, createText, createIcon, createZone, createRoundButton, paintRoundButton, createClock, createPrepare } from './common.js'
import { confirm, notice } from './layers.js'
import { COLORS, carImage, kmText, batteryColor, dataTime, openText, openParts, openImage } from '../../lib/format.js'

export function create(ctx, i) {
  const t = ctx.t
  const clock = createClock(ctx, i)

  const pct = createText(ctx, i, { x: 84, y: 66, w: 150, h: 48, size: 38, color: COLORS.GREEN, text: '--%' })
  // Battery bar: two flat rectangles, far lighter to move than a ring
  const barAt = (level, color) => ({
    x: i * ctx.W + px(99), y: px(120), w: Math.max(px(12), Math.round(px(120) * Math.min(100, level || 0) / 100)), h: px(12), radius: px(6), color
  })
  createWidget(widget.FILL_RECT, barAt(100, 0x333336)).setEnable(false)
  const bar = createWidget(widget.FILL_RECT, barAt(0, COLORS.GRAY))
  bar.setEnable(false)
  const range = createText(ctx, i, { x: 232, y: 66, w: 170, h: 48, size: 38, text: t('no_value_km') })
  createText(ctx, i, { x: 232, y: 112, w: 170, h: 26, size: 19, color: COLORS.GRAY, text: t('range') })

  // The car picture: invisible button below, image on top (tap = refresh)
  createZone(ctx, i, { x: 112, y: 146, w: 256, h: 118, onTap: () => ctx.refreshAndRead() })
  const car = createIcon(ctx, i, { x: 112, y: 146, w: 256, h: 118, src: carImage() })

  // What is open lights up in red on the picture. Each mark exists only from
  // the first time it is needed.
  const marks = {}
  let model = null
  function paintMarks(d) {
    const open = openParts(d)
    for (const part of Object.keys(open)) {
      const src = openImage(model, part)
      if (open[part] && !marks[part]) marks[part] = createIcon(ctx, i, { x: 112, y: 146, w: 256, h: 118, src })
      if (!marks[part]) continue
      put(marks[part], prop.SRC, src)
      put(marks[part], prop.VISIBLE, open[part])
    }
  }

  // The "Data at ..." line also refreshes when tapped
  createZone(ctx, i, { x: 180, y: 268, w: 120, h: 58, onTap: () => ctx.refreshAndRead() })
  const odometer = createText(ctx, i, { x: 0, y: 268, w: 480, h: 34, size: 24, text: t('no_value_km') })
  const data = createText(ctx, i, { x: 0, y: 299, w: 480, h: 28, size: 19, color: COLORS.GRAY, text: t('no_data') })

  // Three 92-unit buttons: lock, X-Guard and heat/cool (created ONCE, then only setProperty)
  const lock = createRoundButton(ctx, i, {
    x: 84, y: 320, d: 92, icon: 'lock_b_48.png', iconSize: 48, iconDy: 9, textDy: 56,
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
    x: 194, y: 346, d: 92, icon: 'cctv_b_44.png', iconSize: 44, iconDy: 11, textDy: 55,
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

  const prepare = createPrepare(ctx, i, { x: 304, y: 320, d: 92, iconDy: 9, textDy: 56, textSize: 16 }, 'principal')

  function paint(d) {
    d = d || {}
    // With no model read, the picture already there stays
    if (d.modelo) {
      model = d.modelo
      put(car, prop.SRC, carImage(model))
    }
    paintMarks(d)
    const b = d.bateria
    put(pct, prop.TEXT, b === null || b === undefined ? '--%' : `${Math.round(b)}%`)
    put(pct, prop.COLOR, batteryColor(b))
    put(bar, prop.MORE, barAt(b, batteryColor(b)))
    put(range, prop.TEXT,
      d.autonomia === null || d.autonomia === undefined ? t('no_value_km') : t('km', { n: Math.round(d.autonomia) })
    )
    put(odometer, prop.TEXT, kmText(d.odometro, ctx.lang))

    // One line: no phone, then whatever is open (red), then the data time
    const open = openText(d, ctx.lang)
    if (ctx.state.noPhone) {
      put(data, prop.TEXT, t('err_phone'))
      put(data, prop.COLOR, COLORS.ORANGE)
    } else if (open) {
      put(data, prop.TEXT, open)
      put(data, prop.COLOR, COLORS.ALERT)
    } else {
      const h = dataTime(d.ultimo_dato, undefined, ctx.lang)
      put(data, prop.TEXT, h.text)
      put(data, prop.COLOR, h.stale ? COLORS.ORANGE : COLORS.GRAY)
    }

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

    prepare.paint(d.calentando)
  }

  return { clock, paint, refs: { odometer, data } }
}
