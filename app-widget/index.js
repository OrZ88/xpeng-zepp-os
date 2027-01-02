// Quick card (swipe up from the watch face): the car as the app last saw it.
// Cards cannot talk to the phone: that is why it shows the time of the data.
// It never sends any order: its three shortcuts open the app on a screen.
// Cards have no language API either: the language detected by the main page
// is cached in localStorage ('xpeng.lang'); until the app runs once the card
// shows English.
import { createWidget, widget, prop, align, getAppWidgetSize, setAppWidgetSize } from '@zos/ui'
import { localStorage } from '@zos/storage'
import { push } from '@zos/router'
import { getDeviceInfo } from '@zos/device'
import { px } from '@zos/utils'
import { ART } from '../lib/car-art.js'
import { COLORS, MODELS, carImage, carState, batteryColor, dataTime, hourText, openText, readyHour, stateBits } from '../lib/format.js'
import { readPrefs, seasonTemp } from '../lib/prefs.js'
import { createT } from '../lib/i18n.js'

// A card is 408 wide in the middle of a screen of 480, but x = 0 is the edge of
// the SCREEN, not that of the card as the manual says: everything goes through at().
const WIDTH = 408
const LEFT = Math.round((getDeviceInfo().width - px(WIDTH)) / 2)
const at = (x) => LEFT + px(x)
const HEIGHT = 280 // a card may take 288 at most: 60 % of the screen
const GROUND = 0x2c2c2e // the gray of the cards of the watch
const none = (v) => v === null || v === undefined
const read = (key) => {
  try {
    return localStorage.getItem(key, null)
  } catch (e) {
    return null
  }
}
const readData = (key) => {
  try {
    return JSON.parse(read(key)) || {}
  } catch (e) {
    return {}
  }
}

const lang = read('xpeng.lang') === 'es' ? 'es' : 'en'
const t = createT(lang)

const CAR = { x: 92, y: 12, scale: 0.72 }
const BAR = { x: 40, y: 172, w: 328, h: 8 }
// [screen, icon]: open the app, heat (or cool), charge
const SHORTCUTS = [[0, 'lock_v_48.png'], [3, 'car-seat-heater_n_48.png'], [2, 'bolt_v_28.png']]

const refs = {}

const decorative = (type, options) => {
  const w = createWidget(type, options)
  w.setEnable(false)
  return w
}
const layer = (name) => {
  const [x, y, w, h] = ART[name]
  return {
    x: at(Math.max(0, Math.round(CAR.x + x * CAR.scale))), y: px(Math.round(CAR.y + y * CAR.scale)),
    w: px(Math.round(w * CAR.scale)), h: px(Math.round(h * CAR.scale))
  }
}
// Layers over and under the car, in order; each slot is one image that changes
const SLOTS = [['glow', 'glow-heat'], ['ring', 'guard-back'], ['lf', 'open-lf'], ['car'], ['snow', 'snow'], ['glass', 'heat'], ['windows', 'open-windows'],
  ['hood', 'open-hood'], ['rf', 'open-rf'], ['rr', 'open-rr'], ['trunk', 'open-trunk'], ['front', 'guard-front'], ['plug', 'plug-in']]

function paintCar(d, season) {
  const model = MODELS.indexOf(d.modelo) < 0 ? MODELS[0] : d.modelo
  const s = carState(d, season)
  refs.car.setProperty(prop.SRC, carImage(model))
  const show = (slot, name, file) => {
    refs[slot].setProperty(prop.VISIBLE, !!name)
    if (!name) return
    const full = ART[name] ? name : `${model}-${name}`
    refs[slot].setProperty(prop.MORE, layer(full))
    refs[slot].setProperty(prop.SRC, `${file ? `${model}-${file}` : full}.png`)
  }
  show('glow', s.heat ? 'glow-heat' : s.cool ? 'glow-cool' : null)
  show('ring', s.guard && 'guard-back')
  show('front', s.guard && 'guard-front')
  show('snow', s.cool && 'snow')
  show('glass', s.heat ? 'heat' : s.cool ? 'cool' : null, s.heat ? 'heat-2' : 'cool-2')
  for (const part of Object.keys(s.open)) show(part, s.open[part] && `open-${part}`)
  show('plug', s.plug === 'on' ? 'plug' : s.plug && `plug-${s.plug}`, s.plug === 'on' ? 'plug-3' : undefined)
}

// Percentage, range and the most important thing, in one centred line. A card cannot
// measure a text: this is the width of each character, in parts of its size.
const LINE = { y: 120, h: 48, w: 384, gap: 12 }
const wide = (text, size) => Math.ceil(String(text).split('').reduce((sum, c) => sum + (/[\s.,:·°ilItjfr]/.test(c) ? 0.34 : /[%mwMWXG]/.test(c) ? 0.86 : 0.58), 0) * size) + 4
function paintLine(pieces) {
  const total = (list) => list.reduce((sum, p) => sum + wide(p.text, p.size), LINE.gap * (list.length - 1))
  // Too long: first without the range, and then the last one is shortened
  let list = pieces
  if (total(list) > LINE.w) list = pieces.filter((p) => !p.extra)
  let x = Math.max(0, (LINE.w - total(list)) / 2)
  for (const p of pieces) {
    const there = list.indexOf(p) >= 0
    p.w.setProperty(prop.VISIBLE, there)
    if (!there) continue
    const w = Math.min(wide(p.text, p.size), LINE.w - x)
    p.w.setProperty(prop.MORE, { x: at(Math.round(12 + x)), y: px(LINE.y), w: px(Math.round(w)), h: px(LINE.h), text: p.text, text_size: px(p.size), color: p.color, align_h: align.CENTER_H, align_v: align.CENTER_V })
    x += w + LINE.gap
  }
}

// The most important thing
function phrase(d, season, target, programa) {
  if (openText(d, lang)) return [openText(d, lang), COLORS.ALERT]
  const bits = stateBits(d, season, target, Date.parse(d.ultimo_dato) || undefined, lang)
  if (d.cargando === 'on') return [d.restante > 0 ? bits[bits.length - 1].text.slice(-5) : t('charging'), COLORS.GREEN]
  if (bits.length) return [bits[0].text, bits[0].color]
  const hour = readyHour(programa)
  if (hour) return [t(season === 'summer' ? 'cool_at' : 'warm_at', { time: hourText(hour) }), season === 'summer' ? COLORS.BLUE : COLORS.ORANGE]
  if (d.cierre === 'locked') return [t('locked'), COLORS.GREEN] // X-Guard shows on the car
  if (d.cierre === 'unlocked') return [t('unlocked'), COLORS.ORANGE]
  return [t('tap_to_open'), COLORS.GRAY]
}

function paint() {
  const d = Object.assign({}, readData('xpeng.principal'))
  const prefs = readPrefs(read('xpeng.prefs'))
  // Hours later the car is no longer being prepared
  if (dataTime(d.ultimo_dato, undefined, lang).stale) Object.assign(d, { calentando: 'off', clima: null })
  paintCar(d, prefs.season)
  const time = dataTime(d.ultimo_dato, undefined, lang)
  const [text, color] = phrase(d, prefs.season, seasonTemp(prefs), readData('xpeng.clima').programa)
  // Old data is always said, in the place of the range
  const range = time.hours ? { text: t('ago_short', { n: time.hours }), color: COLORS.ORANGE }
    : { text: none(d.autonomia) ? t('no_value_km') : t('km', { n: Math.round(d.autonomia) }), color: COLORS.TEXT, extra: true }
  paintLine([
    { w: refs.pct, text: none(d.bateria) ? '--%' : `${Math.round(d.bateria)}%`, size: 34, color: batteryColor(d.bateria) },
    Object.assign({ w: refs.km, size: 24 }, range),
    { w: refs.state, text, size: 24, color }
  ])
  const level = Math.max(3, Math.min(100, d.bateria || 0))
  refs.bar.setProperty(prop.MORE, { x: at(BAR.x), y: px(BAR.y), w: px(Math.round((BAR.w * level) / 100)), h: px(BAR.h), color: batteryColor(d.bateria) })
  refs.bar.setProperty(prop.VISIBLE, !none(d.bateria))
  refs.limit.setProperty(prop.VISIBLE, !none(d.limite) && d.limite < 100)
  if (!none(d.limite)) refs.limit.setProperty(prop.MORE, { x: at(Math.round(BAR.x + (BAR.w * d.limite) / 100)), y: px(BAR.y - 4), w: px(3), h: px(BAR.h + 8) })
  const summer = prefs.season === 'summer'
  refs.prepareIcon.setProperty(prop.SRC, summer ? 'car-seat-cooler_a_48.png' : 'car-seat-heater_n_48.png')
}

// The app starts on that screen; the mark is only good for a few seconds
function open(screen) {
  try {
    localStorage.setItem('xpeng.goto', JSON.stringify({ screen, at: Date.now() }))
  } catch (e) {
    // it opens on the first screen
  }
  push({ url: 'page/index' })
}

AppWidget({
  build() {
    setAppWidgetSize({ h: px(HEIGHT) })
    const { w, radius } = getAppWidgetSize()
    const width = w || px(WIDTH)
    createWidget(widget.BUTTON, {
      x: Math.round((getDeviceInfo().width - width) / 2), y: 0, w: width, h: px(HEIGHT), radius: radius || px(36),
      normal_color: GROUND, press_color: 0x3a3a3c, text: '',
      click_func: () => open(0)
    })
    for (const [slot, name] of SLOTS) {
      refs[slot] = name
        ? decorative(widget.IMG, Object.assign({ src: `${ART[name] ? name : `g6-${name}${name === 'heat' ? '-0' : ''}`}.png`, auto_scale: true }, layer(ART[name] ? name : `g6-${name}`)))
        : decorative(widget.IMG, { x: at(CAR.x), y: px(CAR.y), w: px(Math.round(312 * CAR.scale)), h: px(Math.round(144 * CAR.scale)), src: carImage(), auto_scale: true })
      if (name) refs[slot].setProperty(prop.VISIBLE, false)
    }
    for (const name of ['pct', 'km', 'state']) {
      refs[name] = decorative(widget.TEXT, { x: at(12), y: px(LINE.y), w: px(LINE.w), h: px(LINE.h), text_size: px(24), color: COLORS.GRAY, text: '', align_h: align.CENTER_H, align_v: align.CENTER_V })
    }
    decorative(widget.FILL_RECT, { x: at(BAR.x), y: px(BAR.y), w: px(BAR.w), h: px(BAR.h), radius: px(4), color: 0x48484c })
    refs.bar = decorative(widget.FILL_RECT, { x: at(BAR.x), y: px(BAR.y), w: px(12), h: px(BAR.h), radius: px(4), color: COLORS.GREEN })
    refs.limit = decorative(widget.FILL_RECT, { x: at(BAR.x), y: px(BAR.y - 4), w: px(3), h: px(BAR.h + 8), color: COLORS.TEXT })
    SHORTCUTS.forEach(([screen, icon], n) => {
      const x = 66 + n * 104
      createWidget(widget.BUTTON, {
        x: at(x), y: px(198), w: px(68), h: px(68), radius: px(34), normal_color: 0x48484c, press_color: 0x636366, text: '', click_func: () => open(screen)
      })
      const image = decorative(widget.IMG, { x: at(x + 17), y: px(215), w: px(34), h: px(34), src: icon, auto_scale: true })
      if (screen === 3) refs.prepareIcon = image
    })
    paint()
  },

  onResume() {
    if (refs.pct) paint()
  }
})
