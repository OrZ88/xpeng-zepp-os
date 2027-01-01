// Full-screen layers: confirmation (4 s), error notice (3 s) and the
// persistent "not configured" one.
// Safety rules:
//  - data arriving while a layer is open is stored and painted when it closes
//  - an old timer never closes a new layer (layer id)
//  - confirming checks that the SAME layer is still open on the SAME screen
//  - on_page closes any open layer
// All state lives in ctx.state (nothing at module level: testable in node).
import { createWidget, widget } from '@zos/ui'
import { px } from '@zos/utils'
import { createText, createIcon, clockText } from './common.js'
import { COLORS } from '../../lib/format.js'

export function hasLayer(ctx) {
  return !!ctx.state.layer
}

function closeLayer(ctx) {
  const layer = ctx.state.layer
  if (!layer) return
  ctx.state.layer = null
  if (layer.timer !== null) clearTimeout(layer.timer)
  for (const w of layer.widgets) {
    try {
      ctx.hmUI.deleteWidget(w)
    } catch (e) {
      // the widget is already gone
    }
  }
  // Data that arrived while the layer was open: paint it now
  if (ctx.repaintPending) {
    ctx.repaintPending = false
    ctx.paintCurrent()
  }
}

export function cancelLayer(ctx) {
  closeLayer(ctx)
}

function openLayer(ctx, kind, widgets, ms) {
  const id = ctx.state.layerId + 1
  ctx.state.layerId = id
  const layer = { kind, id, widgets, timer: null, screen: ctx.state.screen }
  ctx.state.layer = layer
  if (ms) {
    // The timer only closes ITS layer (never a newer one)
    layer.timer = setTimeout(() => {
      const current = ctx.state.layer
      if (current && current.id === id && current.screen === layer.screen) closeLayer(ctx)
    }, ms)
  }
  return layer
}

// Confirmation for delicate actions. The second tap only counts while the
// same layer is still open on the same screen (and after 400 ms: ctx.tap).
export function confirm(ctx, cfg) {
  if (ctx.state.layer) return // a layer is already on top
  const i = ctx.state.screen
  const OX = i * ctx.W
  const list = []

  list.push(createWidget(widget.FILL_RECT, { x: OX, y: 0, w: ctx.W, h: ctx.W, color: COLORS.BACKGROUND }))
  // Tapping outside the big circle cancels (created first: texts and the
  // circle stay on top of it)
  list.push(
    createWidget(widget.BUTTON, {
      x: OX,
      y: 0,
      w: ctx.W,
      h: ctx.W,
      radius: 0,
      normal_color: COLORS.BACKGROUND,
      press_color: COLORS.BACKGROUND,
      text: '',
      click_func: () =>
        ctx.tap(() => {
          const current = ctx.state.layer
          if (current && current.kind === 'confirm' && current.screen === i) closeLayer(ctx)
        })
    })
  )
  list.push(createText(ctx, i, { x: 0, y: 16, w: 480, h: 34, size: 26, color: COLORS.CLOCK, text: clockText() }))
  list.push(createText(ctx, i, { x: 0, y: 88, w: 480, h: 40, size: 28, text: cfg.title }))

  const d = 150
  const cx = 165 // (480 - 150) / 2, in design units
  const layer = openLayer(ctx, 'confirm', list, 4000)
  list.push(
    createWidget(widget.BUTTON, {
      x: OX + px(cx),
      y: px(157),
      w: px(d),
      h: px(d),
      radius: px(d / 2),
      normal_color: cfg.color === undefined ? COLORS.GREEN : cfg.color,
      press_color: 0x86efac,
      text: '',
      click_func: () =>
        ctx.tap(() => {
          const current = ctx.state.layer
          // Only counts while the same layer and screen are still open
          if (!current || current.id !== layer.id || current.kind !== 'confirm' || current.screen !== i) return
          closeLayer(ctx)
          cfg.onAccept()
        })
    })
  )
  if (cfg.icon) {
    list.push(createIcon(ctx, i, { x: cx + (d - cfg.iconSize) / 2, y: 157 + 22, w: cfg.iconSize, h: cfg.iconSize, src: cfg.icon }))
  }
  list.push(
    createText(ctx, i, {
      x: cx,
      y: 157 + d - 56,
      w: d,
      h: 30,
      size: 18,
      color: cfg.buttonTextColor === undefined ? COLORS.DARK : cfg.buttonTextColor,
      text: ctx.t('tap_again')
    })
  )
  list.push(createText(ctx, i, { x: 0, y: 338, w: 480, h: 30, size: 20, color: COLORS.GRAY, text: ctx.t('auto_cancel') }))
}

// Readable notice for 3 s. An open confirmation is closed by it, not lost.
export function notice(ctx, message) {
  if (ctx.state.layer) closeLayer(ctx) // the notice has priority
  const i = ctx.state.screen
  const OX = i * ctx.W
  const list = []
  list.push(createWidget(widget.FILL_RECT, { x: OX + px(40), y: px(180), w: px(400), h: px(120), color: COLORS.CIRCLE }))
  list.push(
    createText(ctx, i, {
      x: 50,
      y: 190,
      w: 380,
      h: 100,
      size: 22,
      color: COLORS.ORANGE,
      text: message
    })
  )
  openLayer(ctx, 'notice', list, 3000)
}

// Persistent "not configured" layer: opaque, no timer
export function settingsLayer(ctx) {
  if (ctx.state.layer && ctx.state.layer.kind === 'settings') return
  if (ctx.state.layer) return
  const i = ctx.state.screen
  const OX = i * ctx.W
  const list = []
  list.push(createWidget(widget.FILL_RECT, { x: OX, y: 0, w: ctx.W, h: ctx.W, color: COLORS.BACKGROUND }))
  list.push(createText(ctx, i, { x: 0, y: 16, w: 480, h: 34, size: 26, color: COLORS.CLOCK, text: clockText() }))
  list.push(createIcon(ctx, i, { x: 212, y: 126, w: 56, h: 56, src: 'car-search_b_56.png' }))
  list.push(
    createText(ctx, i, {
      x: 60,
      y: 200,
      w: 360,
      h: 90,
      size: 24,
      color: COLORS.ORANGE,
      text: ctx.t('settings_layer')
    })
  )
  openLayer(ctx, 'settings', list, 0)
}

export function closeSettingsLayer(ctx) {
  if (ctx.state.layer && ctx.state.layer.kind === 'settings') closeLayer(ctx)
}
