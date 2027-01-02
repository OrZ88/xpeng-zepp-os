// Warnings: low tires, a maintenance that is near, an update of the car and the
// messages of the XPENG app that matter. Below, always, what was checked. Tapping a row shows its whole text.
import { createWidget, widget, prop } from '@zos/ui'
import { px } from '@zos/utils'
import { put, createText, createClock } from './common.js'
import { readText } from './layers.js'
import { COLORS, decimalNumber, kmText, warningTexts } from '../../lib/format.js'

const ROWS = 2

export function create(ctx, i) {
  const t = ctx.t
  const clock = createClock(ctx, i)
  const title = createText(ctx, i, { x: 0, y: 52, w: 480, h: 34, size: 24, text: t('warnings') })
  const empty = createText(ctx, i, { x: 60, y: 146, w: 360, h: 44, size: 28, color: COLORS.GRAY, text: t('no_data') })
  let texts = []
  const rows = []
  for (let n = 0; n < ROWS; n++) {
    const y = 92 + n * 82
    const back = createWidget(widget.BUTTON, {
      x: i * ctx.W + px(62), y: px(y), w: px(356), h: px(76), radius: px(22),
      normal_color: COLORS.CIRCLE, press_color: 0x3a3a3c, text: '',
      click_func: () => ctx.tap(() => { if (texts[n]) readText(ctx, texts[n].more || texts[n].text) })
    })
    const label = createText(ctx, i, { x: 80, y: y + 6, w: 320, h: 64, size: 19, text: '', wrap: true })
    rows.push([back, label])
  }
  createText(ctx, i, { x: 0, y: 276, w: 480, h: 28, size: 18, color: COLORS.GRAY, text: t('tires') })
  const tires = createText(ctx, i, { x: 70, y: 304, w: 340, h: 34, size: 23, text: '--' })

  const service = createText(ctx, i, { x: 70, y: 352, w: 340, h: 32, size: 20, color: COLORS.GRAY, text: '' })
  const odometer = createText(ctx, i, { x: 110, y: 388, w: 260, h: 32, size: 20, color: COLORS.GRAY, text: '' })

  function paint(d) {
    texts = d ? warningTexts(d, ctx.lang) : []
    put(title, prop.TEXT, texts.length > ROWS ? `${t('warnings')} (${texts.length})` : t('warnings'))
    put(empty, prop.VISIBLE, !texts.length)
    put(empty, prop.TEXT, d ? t('no_warnings') : t('no_data'))
    put(empty, prop.COLOR, d ? COLORS.GREEN : COLORS.GRAY)
    // More than fit: the last row opens all the others
    if (texts.length > ROWS) {
      const rest = texts.slice(ROWS - 1)
      const serious = rest.some((w) => w.serious)
      texts = texts.slice(0, ROWS - 1).concat({ serious, text: t('more_warnings', { n: rest.length }), more: rest.map((w) => w.text).join('\n') })
    }
    rows.forEach(([back, label], n) => {
      const w = texts[n]
      put(back, prop.VISIBLE, !!w)
      put(label, prop.VISIBLE, !!w)
      if (!w) return
      put(label, prop.TEXT, w.text)
      put(label, prop.COLOR, w.serious ? COLORS.ORANGE : COLORS.TEXT)
    })
    const bar = ((d && d.ruedas) || []).map((v) => decimalNumber(v, 1, ctx.lang) || '--')
    put(tires, prop.TEXT, bar.length === 4 ? `${bar[0]} · ${bar[1]}   |   ${bar[2]} · ${bar[3]}` : '--')
    const days = d && d.revision
    put(service, prop.TEXT, days > 30 ? t('maintenance_far', { n: Math.round(days) }) : '')
    const km = (ctx.data.principal || {}).odometro
    put(odometer, prop.TEXT, km === null || km === undefined ? '' : kmText(km, ctx.lang))
  }
  return { clock, paint }
}
