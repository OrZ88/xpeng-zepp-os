// Full-screen layers: confirmation (4 s), question (15 s), notices and the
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
  // A finger already on its way must not press what was below the layer
  ctx.state.lastTap = Date.now()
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
  dropSent(ctx)
  closeLayer(ctx)
}

function dropSent(ctx) {
  const sent = ctx.state.sent
  if (!sent) return
  ctx.state.sent = null
  clearTimeout(sent.timer)
  for (const w of sent.widgets) {
    try {
      ctx.hmUI.deleteWidget(w)
    } catch (e) {
      // the widget is already gone
    }
  }
}

function openLayer(ctx, kind, widgets, ms) {
  dropSent(ctx)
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

// Question with up to four answers in a grid. Choosing one IS the confirmation;
// Cancel, swiping or 15 s without touching it close it and send nothing.
export function choose(ctx, cfg) {
  if (ctx.state.layer) return
  const i = ctx.state.screen
  const OX = i * ctx.W
  const list = []
  const layer = openLayer(ctx, 'choose', list, 15000)
  const close = (then) => () => ctx.tap(() => {
    const current = ctx.state.layer
    if (!current || current.id !== layer.id || current.screen !== i) return
    closeLayer(ctx)
    if (then) then()
  })
  const button = (x, y, w, h, click) => list.push(createWidget(widget.BUTTON, {
    x: OX + px(x), y: px(y), w: px(w), h: px(h), radius: px(h / 2),
    normal_color: COLORS.CIRCLE, press_color: 0x86efac, text: '', click_func: click
  }))
  // The full-screen button swallows the taps that miss an answer
  list.push(createWidget(widget.BUTTON, {
    x: OX, y: 0, w: ctx.W, h: ctx.W, radius: 0, normal_color: COLORS.BACKGROUND, press_color: COLORS.BACKGROUND, text: '', click_func: () => {}
  }))
  list.push(createText(ctx, i, { x: 0, y: 16, w: 480, h: 34, size: 26, color: COLORS.CLOCK, text: clockText() }))
  list.push(createText(ctx, i, { x: 0, y: 62, w: 480, h: 40, size: 27, text: cfg.title }))
  const D = 116
  const n = cfg.options.length
  cfg.options.forEach(({ text, value }, k) => {
    const alone = k === n - 1 && n % 2 === 1 // an odd last one goes in the middle
    const x = alone ? 182 : k % 2 ? 250 : 114
    const y = (n > 2 ? 112 : 176) + Math.floor(k / 2) * 128
    button(x, y, D, D, close(() => cfg.onChoose(value)))
    list.push(createText(ctx, i, { x, y: y + 36, w: D, h: 44, size: text.length > 5 ? 22 : 32, color: COLORS.GREEN, text }))
  })
  button(160, 376, 160, 58, close())
  list.push(createText(ctx, i, { x: 160, y: 388, w: 160, h: 34, size: 22, color: COLORS.GRAY, text: ctx.t('cancel') }))
}

// Short green line: how the order is going. It is not a layer: painting goes on
// below it, and any layer replaces it.
export function sentNotice(ctx, text, ms) {
  if (ctx.state.layer) return
  dropSent(ctx)
  const i = ctx.state.screen
  const sent = {
    widgets: [
      createWidget(widget.FILL_RECT, { x: i * ctx.W + px(100), y: px(210), w: px(280), h: px(60), radius: px(30), color: COLORS.CIRCLE }),
      createText(ctx, i, { x: 100, y: 218, w: 280, h: 44, size: 24, color: COLORS.GREEN, text })
    ]
  }
  sent.widgets[0].setEnable(false)
  sent.timer = setTimeout(() => { if (ctx.state.sent === sent) dropSent(ctx) }, ms)
  ctx.state.sent = sent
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
      wrap: true,
      text: message
    })
  )
  openLayer(ctx, 'notice', list, 3000)
}

// A long text on the whole screen; a tap or 30 s closes it
export function readText(ctx, text) {
  if (ctx.state.layer) return
  const i = ctx.state.screen
  const list = []
  const layer = openLayer(ctx, 'read', list, 30000)
  list.push(createWidget(widget.BUTTON, {
    x: i * ctx.W, y: 0, w: ctx.W, h: ctx.W, radius: 0, normal_color: COLORS.BACKGROUND, press_color: COLORS.BACKGROUND, text: '',
    click_func: () => ctx.tap(() => { if (ctx.state.layer && ctx.state.layer.id === layer.id) closeLayer(ctx) })
  }))
  list.push(createText(ctx, i, { x: 60, y: 80, w: 360, h: 300, size: 23, wrap: true, text }))
}

// Persistent "not configured" layer: opaque, no timer
export function settingsLayer(ctx) {
  dropSent(ctx)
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
      wrap: true,
      text: ctx.t('settings_layer')
    })
  )
  list.push(createWidget(widget.BUTTON, {
    x: OX + px(120), y: px(330), w: px(240), h: px(64), radius: px(32),
    normal_color: COLORS.CIRCLE, press_color: 0x3a3a3c, text: '', click_func: () => ctx.tap(() => ctx.startDemo())
  }))
  list.push(createText(ctx, i, { x: 120, y: 343, w: 240, h: 38, size: 23, text: ctx.t('demo_start') }))
  openLayer(ctx, 'settings', list, 0)
}

export function closeSettingsLayer(ctx) {
  if (ctx.state.layer && ctx.state.layer.kind === 'settings') closeLayer(ctx)
}
