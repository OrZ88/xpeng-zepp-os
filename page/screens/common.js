// Widget helpers shared by the 5 screens.
// UNIT RULE: config values are in DESIGN units (0..480) and only these helpers
// convert with px(); the screen offset is i * ctx.W in real pixels.
// TAP RULE: on Zepp OS the topmost widget keeps the touch, so everything
// decorative carries setEnable(false) and the tap reaches the button below.
import { createWidget, widget, prop, align, text_style } from '@zos/ui'
import { px } from '@zos/utils'
import { COLORS } from '../../lib/format.js'
import { seasonTemp } from '../../lib/prefs.js'

const DESIGN = 480

// Every write to a widget costs the watch a redraw: a value it already shows is
// not written again. All the writes of the 6 screens go through here.
const shown = new WeakMap()
export function put(w, key, value) {
  let last = shown.get(w)
  if (!last) shown.set(w, (last = {}))
  const mark = typeof value === 'object' ? JSON.stringify(value) : value
  if (last[key] === mark) return
  last[key] = mark
  w.setProperty(key, value)
}

// Season widgets: each set is created the first time its season is shown
export function bySeason(ctx, makers) {
  const made = {}
  return {
    made,
    now() {
      const season = ctx.prefs.season
      if (!made[season]) made[season] = makers[season]()
      return made[season]
    }
  }
}

function decorative(type, options) {
  const w = createWidget(type, options)
  w.setEnable(false)
  return w
}

export function createText(ctx, i, cfg) {
  return decorative(widget.TEXT, {
    x: i * ctx.W + px(cfg.x),
    y: px(cfg.y),
    w: px(cfg.w || DESIGN - cfg.x),
    h: px(cfg.h || (cfg.size || 20) + 8),
    color: cfg.color === undefined ? COLORS.TEXT : cfg.color,
    text_size: px(cfg.size || 20),
    text: cfg.text || '',
    align_h: cfg.side === undefined ? align.CENTER_H : cfg.side,
    align_v: align.CENTER_V,
    ...(cfg.wrap ? { text_style: text_style.WRAP } : {})
  })
}

export function createIcon(ctx, i, cfg) {
  return decorative(widget.IMG, {
    x: i * ctx.W + px(cfg.x),
    y: px(cfg.y),
    w: px(cfg.w),
    h: px(cfg.h),
    src: cfg.src,
    // Only a 466 px screen needs the image to shrink. At 480 it is drawn as it is:
    // scaling every icon on every frame makes the swipe heavier.
    ...(ctx.W === DESIGN ? {} : { auto_scale: true })
  })
}

// Rectangular tap zone (black on black)
export function createZone(ctx, i, cfg) {
  return createWidget(widget.BUTTON, {
    x: i * ctx.W + px(cfg.x),
    y: px(cfg.y),
    w: px(cfg.w),
    h: px(cfg.h),
    radius: 0,
    normal_color: COLORS.BACKGROUND,
    press_color: 0x1c1c1e,
    text: '',
    click_func: () => ctx.tap(cfg.onTap)
  })
}

// Flat button with a text; returns its widgets
export function createPill(ctx, i, cfg) {
  const button = createWidget(widget.BUTTON, {
    x: i * ctx.W + px(cfg.x), y: px(cfg.y), w: px(cfg.w), h: px(cfg.h), radius: px(cfg.h / 2),
    normal_color: cfg.bg === undefined ? COLORS.CIRCLE : cfg.bg, press_color: pressedColor(cfg.bg), text: '', click_func: () => ctx.tap(cfg.onTap)
  })
  return [button, createText(ctx, i, { x: cfg.x, y: cfg.y + (cfg.h - 34) / 2, w: cfg.w, h: 34, size: cfg.size || 22, color: cfg.color, text: cfg.text || '' })]
}

function pressedColor(color) {
  if (color === COLORS.ORANGE) return 0xfdba74
  if (color === COLORS.GREEN) return 0x86efac
  if (color === COLORS.BLUE) return 0x93c5fd
  return 0x3a3a3c
}

// Round button: created ONCE and then only updated, so the layer order never
// changes. The color of a BUTTON cannot change afterwards: buttons that light
// up (colorOn) carry a circle of that color on top, shown or hidden.
export function createRoundButton(ctx, i, cfg) {
  const color = cfg.color === undefined ? COLORS.CIRCLE : cfg.color
  const button = createWidget(widget.BUTTON, {
    x: i * ctx.W + px(cfg.x),
    y: px(cfg.y),
    w: px(cfg.d),
    h: px(cfg.d),
    radius: px(cfg.d / 2),
    normal_color: color,
    press_color: pressedColor(color),
    text: '',
    // fast: − and + take every tap (they send nothing by themselves)
    click_func: () => (cfg.fast ? cfg.onTap() : ctx.tap(cfg.onTap))
  })
  let fill = null
  if (cfg.colorOn !== undefined) {
    fill = decorative(widget.CIRCLE, {
      center_x: i * ctx.W + px(cfg.x + cfg.d / 2),
      center_y: px(cfg.y + cfg.d / 2),
      radius: px(cfg.d / 2),
      color: cfg.colorOn
    })
    put(fill, prop.VISIBLE, false)
  }
  const icon = cfg.icon
    ? createIcon(ctx, i, {
        x: cfg.x + (cfg.d - cfg.iconSize) / 2,
        y: cfg.y + cfg.iconDy,
        w: cfg.iconSize,
        h: cfg.iconSize,
        src: cfg.icon
      })
    : null
  const label = cfg.text === undefined
    ? null
    : createText(ctx, i, {
        x: cfg.x,
        y: cfg.y + cfg.textDy,
        w: cfg.d,
        h: (cfg.textSize || 18) + 8,
        size: cfg.textSize || 18,
        color: cfg.textColor,
        text: cfg.text
      })
  return { button, fill, icon, label, hidden: false }
}

// Repaints a round button without recreating anything
export function paintRoundButton(refs, cfg) {
  if (cfg.on !== undefined && refs.fill) put(refs.fill, prop.VISIBLE, cfg.on && !refs.hidden)
  if (cfg.icon !== undefined && refs.icon) put(refs.icon, prop.SRC, cfg.icon)
  if (refs.label) {
    if (cfg.text !== undefined) put(refs.label, prop.TEXT, cfg.text)
    if (cfg.textColor !== undefined) put(refs.label, prop.COLOR, cfg.textColor)
  }
}

// Shows or hides loose widgets
export function showAll(widgets, visible) {
  for (const w of widgets) put(w, prop.VISIBLE, visible)
}

// Shows or hides the whole button (not just its background). A hidden button
// gets no taps. The colored fill comes back with the next paint.
export function showButton(refs, visible) {
  if (refs.hidden === !visible) return
  refs.hidden = !visible
  for (const w of [refs.button, refs.icon, refs.label]) if (w) put(w, prop.VISIBLE, visible)
  if (!visible && refs.fill) put(refs.fill, prop.VISIBLE, false)
}

export const isSummer = (ctx) => ctx.prefs.season === 'summer'

// The main "prepare the car" button: Heat in winter, Cool in summer. A BUTTON
// cannot change its color, so there is one per season and only one is shown.
export function createPrepare(ctx, i, cfg) {
  const make = (season, icon, text, color) => {
    const refs = createRoundButton(ctx, i, Object.assign({}, cfg, {
      icon: `${icon}_b_48.png`, iconSize: 48, text: ctx.t(text), textColor: color, colorOn: color,
      onTap: () => {
        if (season !== ctx.prefs.season) return // in case a hidden button got the tap
        const state = ctx.prepareState(ctx.data.principal)
        if (state === 'on') ctx.send('preparar_parar', { season }, refs)
        else if (state === 'off') ctx.send('preparar', { season, temp: seasonTemp(ctx.prefs) }, refs)
        else ctx.notice(ctx.t('no_data_yet'))
      }
    }))
    refs.paint = (state) => {
      const on = state === 'on'
      paintRoundButton(refs, {
        on,
        icon: `${icon}_${on ? 'o' : 'b'}_48.png`,
        text: on ? ctx.t('stop') : state === 'off' ? ctx.t(text) : '--',
        textColor: on ? COLORS.DARK : color
      })
    }
    return refs
  }
  const set = bySeason(ctx, {
    winter: () => make('winter', 'car-seat-heater', 'heating', COLORS.ORANGE),
    summer: () => make('summer', 'car-seat-cooler', 'cooling', COLORS.BLUE)
  })
  set.now()
  return {
    paint(state) {
      const now = set.now()
      for (const season of Object.keys(set.made)) showButton(set.made[season], set.made[season] === now)
      now.paint(state)
    }
  }
}

// Small clock at the top
export function createClock(ctx, i, y = 16) {
  return createText(ctx, i, { x: 0, y, w: DESIGN, h: 34, size: 26, color: COLORS.CLOCK, text: clockText() })
}

export function clockText() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// Arc open at the bottom, leaving room for the page dots.
// 0° is at 3 o'clock; it starts bottom-left (-245°) and ends bottom-right (65°).
const ARC_START = -245
const ARC_TOTAL = 310

// level 0..100
export function arcEndAngle(level) {
  return ARC_START + (ARC_TOTAL / 100) * Math.max(0, Math.min(100, level || 0))
}

export function createArc(ctx, i, cfg) {
  return decorative(widget.ARC, {
    x: i * ctx.W + px(cfg.x),
    y: px(cfg.y),
    w: px(cfg.w),
    h: px(cfg.w),
    start_angle: ARC_START,
    end_angle: arcEndAngle(cfg.level),
    color: cfg.color,
    line_width: px(cfg.width || 10)
  })
}

// Every widget of some round buttons, for a panel to delete
export const widgetsOf = (list) => list.reduce((out, b) => out.concat([b.button, b.fill, b.icon, b.label]), []).filter(Boolean)
