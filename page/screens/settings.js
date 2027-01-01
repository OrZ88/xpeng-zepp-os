// Screen 6 · Settings: season, its temperature and X-Guard on lock.
// Everything stays on the watch: this screen never sends an order to the car.
import { createWidget, widget, prop } from '@zos/ui'
import { px } from '@zos/utils'
import { createText, createRoundButton, paintRoundButton, createClock, isSummer } from './common.js'
import { COLORS, targetTempText } from '../../lib/format.js'
import { seasonTemp, withTemp } from '../../lib/prefs.js'

export function create(ctx, i) {
  const t = ctx.t
  const clock = createClock(ctx, i)
  const X = i * ctx.W
  createText(ctx, i, { x: 0, y: 53, w: 480, h: 38, size: 26, text: t('settings') })

  const season = (name, x, icon, colorOn) => {
    const refs = createRoundButton(ctx, i, {
      x, y: 104, d: 116, icon: `${icon}_b_48.png`, iconSize: 48, iconDy: 19, textDy: 73, textSize: 19, text: t(name), colorOn,
      onTap: () => ctx.setPrefs(Object.assign({}, ctx.prefs, { season: name }))
    })
    refs.paint = (on) => paintRoundButton(refs, { on, icon: `${icon}_${on ? 'o' : 'b'}_48.png`, textColor: on ? COLORS.DARK : COLORS.TEXT })
    return refs
  }
  const winter = season('winter', 107, 'snowflake', COLORS.ORANGE)
  const summer = season('summer', 257, 'weather-sunny', COLORS.BLUE)

  createText(ctx, i, { x: 0, y: 231, w: 480, h: 30, size: 19, color: COLORS.GRAY, text: t('prepare_temp') })
  const SMALL = { y: 260, d: 72, iconSize: 32, iconDy: 20, fast: true }
  createRoundButton(ctx, i, Object.assign({}, SMALL, { x: 94, icon: 'minus_b_36.png', onTap: () => ctx.setPrefs(withTemp(ctx.prefs, -1)) }))
  createRoundButton(ctx, i, Object.assign({}, SMALL, { x: 314, icon: 'plus_b_36.png', onTap: () => ctx.setPrefs(withTemp(ctx.prefs, 1)) }))
  const temp = createText(ctx, i, { x: 170, y: 270, w: 140, h: 52, size: 40, text: '' })

  // The whole row is the switch
  createWidget(widget.BUTTON, {
    x: X + px(92), y: px(350), w: px(296), h: px(66), radius: px(33),
    normal_color: COLORS.CIRCLE, press_color: 0x3a3a3c, text: '',
    click_func: () => ctx.tap(() => ctx.setPrefs(Object.assign({}, ctx.prefs, { guardOnLock: !ctx.prefs.guardOnLock })))
  })
  createText(ctx, i, { x: 114, y: 366, w: 194, h: 34, size: 21, left: true, text: t('guard_on_lock') })
  const piece = (type, options) => {
    const w = createWidget(type, options)
    w.setEnable(false)
    return w
  }
  const track = (color) => piece(widget.FILL_RECT, { x: X + px(312), y: px(367), w: px(58), h: px(32), radius: px(16), color })
  const knob = (x) => piece(widget.CIRCLE, { center_x: X + px(x), center_y: px(383), radius: px(13), color: COLORS.TEXT })
  const off = [track(0x48484a), knob(328)]
  const on = [track(COLORS.GREEN), knob(354)]

  function paint() {
    winter.paint(!isSummer(ctx))
    summer.paint(isSummer(ctx))
    temp.setProperty(prop.TEXT, targetTempText(seasonTemp(ctx.prefs), ctx.lang))
    for (const w of off) w.setProperty(prop.VISIBLE, !ctx.prefs.guardOnLock)
    for (const w of on) w.setProperty(prop.VISIBLE, ctx.prefs.guardOnLock)
  }
  paint()

  return { clock, paint }
}
