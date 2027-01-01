// Quick card (swipe up from the watch face): the last saved car data.
// Cards cannot talk to the phone: that is why it shows the data time and,
// when tapped, it opens the app. It never sends any order.
// Cards have no language API either: the language detected by the main page
// is cached in localStorage ('xpeng.lang'); until the app runs once the card
// shows English.
import { createWidget, widget, prop, align, getAppWidgetSize, setAppWidgetSize } from '@zos/ui'
import { localStorage } from '@zos/storage'
import { push } from '@zos/router'
import { px } from '@zos/utils'
import { COLORS, carImage, batteryColor, dataTime } from '../lib/format.js'
import { createT } from '../lib/i18n.js'

const HEIGHT = 190
const none = (v) => v === null || v === undefined

let lang = 'en'
try {
  const cached = localStorage.getItem('xpeng.lang', null)
  if (cached === 'es') lang = 'es'
} catch (e) {
  lang = 'en'
}
const t = createT(lang)

const refs = {}

function paint() {
  let d = {}
  try {
    d = JSON.parse(localStorage.getItem('xpeng.principal', '{}')) || {}
  } catch (e) {
    d = {}
  }
  const set = (w, text, color) => {
    w.setProperty(prop.TEXT, text)
    w.setProperty(prop.COLOR, color)
  }
  refs.car.setProperty(prop.SRC, carImage(d.modelo))
  set(refs.pct, none(d.bateria) ? '--%' : `${Math.round(d.bateria)}%`, batteryColor(d.bateria))
  set(refs.km, none(d.autonomia) ? t('no_value_km') : t('km', { n: Math.round(d.autonomia) }), COLORS.TEXT)
  if (d.cierre === 'locked') set(refs.lock, t('locked'), COLORS.GREEN)
  else if (d.cierre === 'unlocked') set(refs.lock, t('unlocked'), COLORS.ORANGE)
  else set(refs.lock, t('tap_to_open'), COLORS.GRAY)
  const h = dataTime(d.ultimo_dato, undefined, lang)
  set(refs.data, h.text, h.stale ? COLORS.ORANGE : COLORS.GRAY)
}

AppWidget({
  build() {
    setAppWidgetSize({ h: px(HEIGHT) })
    const { w, radius } = getAppWidgetSize()
    createWidget(widget.BUTTON, {
      x: 0, y: 0, w, h: px(HEIGHT), radius: radius || px(30),
      normal_color: COLORS.BACKGROUND, press_color: COLORS.CIRCLE, text: '',
      click_func: () => push({ url: 'page/index' })
    })
    refs.car = createWidget(widget.IMG, {
      x: px(16), y: px(20), w: px(195), h: px(90), src: carImage(), auto_scale: true
    })
    refs.car.setEnable(false)
    const x = px(216)
    const text = (xx, y, width, size, color) => {
      const w = createWidget(widget.TEXT, {
        x: xx, y: px(y), w: width, h: px(size + 12), text_size: px(size), color, text: '',
        align_h: align.CENTER_H, align_v: align.CENTER_V
      })
      w.setEnable(false)
      return w
    }
    refs.pct = text(x, 12, w - x - px(8), 42, COLORS.GRAY)
    refs.km = text(x, 68, w - x - px(8), 28, COLORS.TEXT)
    refs.lock = text(0, 112, w, 22, COLORS.GRAY)
    refs.data = text(0, 144, w, 19, COLORS.GRAY)
    paint()
  },

  onResume() {
    if (refs.pct) paint()
  }
})
