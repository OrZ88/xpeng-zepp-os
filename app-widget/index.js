// Quick card (swipe up from the watch face): the car as the app last saw it.
// Cards cannot talk to the phone: that is why it shows the time of the data.
// It never sends any order: its three shortcuts open the app on a screen.
// Cards have no language API either: the language detected by the main page
// is cached in localStorage ('xpeng.lang'); until the app runs once the card
// shows English.
import { createWidget, widget, prop, align, getAppWidgetSize, setAppWidgetSize } from '@zos/ui'
import { localStorage } from '@zos/storage'
import { push } from '@zos/router'
import { px } from '@zos/utils'
import { ART } from '../lib/car-art.js'
import { COLORS, MODELS, carImage, carState, batteryColor, dataTime, hourText, openText, readyHour, stateBits } from '../lib/format.js'
import { readPrefs, seasonTemp } from '../lib/prefs.js'
import { createT } from '../lib/i18n.js'

const HEIGHT = 288 // the most a card may take: 60 % of the screen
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

// The picture, reduced so that the cable starts at the edge of the card
const CAR = { x: 51, y: 27, scale: 0.6 }
const BAR = { x: 24, y: 136, w: 392, h: 9 }
// [text, screen, icon, its size]
const SHORTCUTS = [['card_open', 0, 'lock_v_48.png', 34], ['heating', 3, 'car-seat-heater_n_48.png', 36], ['charge', 2, 'bolt_v_28.png', 28]]

const refs = {}

const decorative = (type, options) => {
  const w = createWidget(type, options)
  w.setEnable(false)
  return w
}
const layer = (name) => {
  const [x, y, w, h] = ART[name]
  return {
    x: px(Math.max(0, Math.round(CAR.x + x * CAR.scale))), y: px(Math.round(CAR.y + y * CAR.scale)),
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

// One line with the most important thing
function phrase(d, season, target, programa) {
  if (openText(d, lang)) return [openText(d, lang), COLORS.ALERT]
  const charging = d.cargando === 'on'
  const bits = stateBits(d, season, target, Date.parse(d.ultimo_dato) || undefined, lang)
  if (charging) return d.restante > 0 ? [t('ready_plain', { time: bits[bits.length - 1].text.slice(-5) }), COLORS.GREEN] : [t('charging'), COLORS.GREEN]
  if (bits.length) return [bits[0].text, bits[0].color]
  const hour = readyHour(programa)
  if (hour) return [t(season === 'summer' ? 'cool_at' : 'warm_at', { time: hourText(hour) }), season === 'summer' ? COLORS.BLUE : COLORS.ORANGE]
  if (d.cierre === 'locked') return [t('locked') + (d.xguard === 'on' ? ` · ${t('xguard')}` : ''), COLORS.GREEN]
  if (d.cierre === 'unlocked') return [t('unlocked'), COLORS.ORANGE]
  return [t('tap_to_open'), COLORS.GRAY]
}

function paint() {
  const d = Object.assign({}, readData('xpeng.principal'))
  const prefs = readPrefs(read('xpeng.prefs'))
  // Hours later the car is no longer being prepared
  if (dataTime(d.ultimo_dato, undefined, lang).stale) Object.assign(d, { calentando: 'off', clima: null })
  const set = (w, text, color) => {
    w.setProperty(prop.TEXT, text)
    w.setProperty(prop.COLOR, color)
  }
  paintCar(d, prefs.season)
  set(refs.pct, none(d.bateria) ? '--%' : `${Math.round(d.bateria)}%`, batteryColor(d.bateria))
  refs.bolt.setProperty(prop.VISIBLE, d.cargando === 'on')
  set(refs.km, none(d.autonomia) ? t('no_value_km') : t('km', { n: Math.round(d.autonomia) }), COLORS.TEXT)
  const level = Math.max(3, Math.min(100, d.bateria || 0))
  refs.bar.setProperty(prop.MORE, { x: px(BAR.x), y: px(BAR.y), w: px(Math.round((BAR.w * level) / 100)), h: px(BAR.h), color: batteryColor(d.bateria) })
  refs.bar.setProperty(prop.VISIBLE, !none(d.bateria))
  refs.limit.setProperty(prop.VISIBLE, !none(d.limite) && d.limite < 100)
  if (!none(d.limite)) refs.limit.setProperty(prop.MORE, { x: px(Math.round(BAR.x + (BAR.w * d.limite) / 100)), y: px(BAR.y - 4), w: px(3), h: px(BAR.h + 8) })
  set(refs.state, ...phrase(d, prefs.season, seasonTemp(prefs), readData('xpeng.clima').programa))
  const time = dataTime(d.ultimo_dato, undefined, lang)
  set(refs.data, time.hours ? t('ago_short', { n: time.hours }) : time.clock || t('no_data'), time.stale ? COLORS.ORANGE : COLORS.GRAY)
  const summer = prefs.season === 'summer'
  refs.prepare.setProperty(prop.TEXT, t(summer ? 'cooling' : 'heating'))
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
    createWidget(widget.BUTTON, {
      x: 0, y: 0, w, h: px(HEIGHT), radius: radius || px(36),
      normal_color: COLORS.BACKGROUND, press_color: COLORS.CIRCLE, text: '',
      click_func: () => open(0)
    })
    for (const [slot, name] of SLOTS) {
      refs[slot] = name
        ? decorative(widget.IMG, Object.assign({ src: `${ART[name] ? name : `g6-${name}${name === 'heat' ? '-0' : ''}`}.png`, auto_scale: true }, layer(ART[name] ? name : `g6-${name}`)))
        : decorative(widget.IMG, { x: px(CAR.x), y: px(CAR.y), w: px(187), h: px(86), src: carImage(), auto_scale: true })
      if (name) refs[slot].setProperty(prop.VISIBLE, false)
    }
    const text = (x, y, width, size, color, side) => decorative(widget.TEXT, {
      x: px(x), y: px(y), w: px(width), h: px(size + 12), text_size: px(size), color, text: '',
      align_h: side === undefined ? align.CENTER_H : side, align_v: align.CENTER_V
    })
    refs.pct = text(266, 22, 130, 50, COLORS.GRAY)
    refs.bolt = decorative(widget.IMG, { x: px(394), y: px(40), w: px(28), h: px(28), src: 'bolt_v_28.png' })
    refs.km = text(266, 82, 150, 27, COLORS.TEXT)
    decorative(widget.FILL_RECT, { x: px(BAR.x), y: px(BAR.y), w: px(BAR.w), h: px(BAR.h), radius: px(4), color: 0x2a2d31 })
    refs.bar = decorative(widget.FILL_RECT, { x: px(BAR.x), y: px(BAR.y), w: px(12), h: px(BAR.h), radius: px(4), color: COLORS.GREEN })
    refs.limit = decorative(widget.FILL_RECT, { x: px(BAR.x), y: px(BAR.y - 4), w: px(3), h: px(BAR.h + 8), color: COLORS.TEXT })
    refs.state = text(24, 152, 300, 23, COLORS.GRAY, align.LEFT)
    refs.data = text(300, 153, 116, 20, COLORS.GRAY, align.RIGHT)
    SHORTCUTS.forEach(([name, screen, icon, size], n) => {
      const x = 20 + n * 136
      createWidget(widget.BUTTON, {
        x: px(x), y: px(194), w: px(128), h: px(78), radius: px(26), normal_color: COLORS.CIRCLE, press_color: 0x3a3a3c, text: '', click_func: () => open(screen)
      })
      const image = decorative(widget.IMG, { x: px(x + (128 - size) / 2), y: px(219 - size / 2), w: px(size), h: px(size), src: icon, auto_scale: true })
      const label = text(x, 237, 128, 18, COLORS.TEXT)
      label.setProperty(prop.TEXT, t(name))
      if (screen === 3) Object.assign(refs, { prepare: label, prepareIcon: image })
    })
    paint()
  },

  onResume() {
    if (refs.pct) paint()
  }
})
