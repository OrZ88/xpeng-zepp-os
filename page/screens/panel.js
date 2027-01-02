// A panel: a screen opened on top of another one, with its own data. Unlike the
// layers (confirmations, notices) it keeps painting and sending while open, and
// they appear on top of it. Back or changing screens closes it.
import { createWidget, widget } from '@zos/ui'
import { createPill } from './common.js'
import { COLORS } from '../../lib/format.js'

// back: what the Back button opens (with its group) instead of just closing
export function openPanel(ctx, create, group, back, backGroup) {
  if (ctx.state.panel || ctx.state.layer) return
  const i = ctx.state.screen
  // Swallows the taps that miss a button
  const cover = createWidget(widget.BUTTON, {
    x: i * ctx.W, y: 0, w: ctx.W, h: ctx.W, radius: 0, normal_color: COLORS.BACKGROUND, press_color: COLORS.BACKGROUND, text: '', click_func: () => {}
  })
  const inner = create(ctx, i)
  const pill = createPill(ctx, i, Object.assign({ size: 20, text: ctx.t('back') }, inner.back, { onTap: () => {
    closePanel(ctx)
    if (back) return openPanel(ctx, back, backGroup)
    // What is below may have sent something meanwhile (the temperature)
    ctx.paintCurrent()
    ctx.request(ctx.view().group, true)
  } }))
  ctx.state.panel = { group, clock: inner.clock, paint: inner.paint, widgets: [cover, ...inner.widgets(), ...pill], closed: false }
  if (!ctx.data[group]) ctx.data[group] = ctx.loadCache(group) || undefined
  inner.paint(ctx.data[group])
  ctx.request(group, false)
}

export function closePanel(ctx) {
  const panel = ctx.state.panel
  if (!panel) return
  ctx.state.panel = null
  panel.closed = true
  ctx.state.lastTap = Date.now() // like the layers: no tap goes through
  for (const w of panel.widgets) {
    try {
      ctx.hmUI.deleteWidget(w)
    } catch (e) {
      // the widget is already gone
    }
  }
}
