// The picture of the car and its state, as layers that add up: glow, guard
// rings and driver door behind; tint, windows, open parts, rings and cable in
// front. Each layer is a ready-made image that is shown or hidden; only the
// lit windows and the cable move, and only while they are in sight.
import { prop } from '@zos/ui'
import { px } from '@zos/utils'
import { put, createIcon } from './common.js'
import { ART, CAR_W, CAR_H } from '../../lib/car-art.js'
import { carImage, MODELS } from '../../lib/format.js'

const FRAMES = 12
const FRAME_MS = 180
const QUIET_MS = 500 // no drawing right after a swipe
const WINDOWS = [0, 1, 2, 1]

// full: with everything (Main). If not, just what `only` says, created at once
// so that it stays below the panels: 'climate' or 'plug'.
export function createCar(ctx, i, cfg) {
  const made = {}
  let model = MODELS[0]
  let state = null
  let frame = 0
  let timer = null

  const nameOf = (layer) => (ART[layer] ? layer : `${model}-${layer}`)
  const box = (layer) => {
    const [x, y, w, h] = ART[nameOf(layer)]
    return { x: cfg.x + x, y: cfg.y + y, w, h }
  }
  const make = (slot, layer, file) => {
    made[slot] = createIcon(ctx, i, Object.assign({ src: `${file || nameOf(layer)}.png` }, box(layer)))
    return made[slot]
  }
  // Shows `layer` in its slot; null hides it
  function show(slot, layer, file) {
    if (!layer) return made[slot] && put(made[slot], prop.VISIBLE, false)
    const w = made[slot] || make(slot, layer, file)
    const b = box(layer)
    put(w, prop.MORE, { x: i * ctx.W + px(b.x), y: px(b.y), w: px(b.w), h: px(b.h) })
    put(w, prop.SRC, `${file || nameOf(layer)}.png`)
    put(w, prop.VISIBLE, true)
  }
  const hidden = (slot, layer, file) => put(make(slot, layer, file), prop.VISIBLE, false)

  // What goes behind exists from the start: the order on the watch is the order of creation
  if (cfg.only !== 'plug') hidden('glow', 'glow-heat')
  if (!cfg.only) {
    hidden('ring', 'guard-back')
    hidden('lf', 'open-lf')
  }
  const car = createIcon(ctx, i, { x: cfg.x, y: cfg.y, w: CAR_W, h: CAR_H, src: carImage() })
  if (cfg.only === 'climate') {
    hidden('snow', 'snow')
    hidden('glass', 'heat', `${model}-heat-0`)
  }
  if (cfg.only === 'plug') hidden('plug', 'plug', `${model}-plug-0`)

  const moving = () => state && (state.heat || state.cool || state.plug === 'on')

  function drawMoving() {
    const warm = state.heat ? 'heat' : state.cool ? 'cool' : null
    show('glass', warm, `${model}-${warm}-${WINDOWS[Math.floor(frame / 3) % 4]}`)
    if (state.plug === 'on') show('plug', 'plug', `${model}-plug-${frame}`)
    else show('plug', state.plug && `plug-${state.plug}`)
  }

  function tick() {
    timer = null
    // Out of sight it stops; painting the screen on arrival starts it again
    if (ctx.closed || !moving() || ctx.state.screen !== i) return
    timer = setTimeout(tick, FRAME_MS)
    if (ctx.state.layer || ctx.state.panel || Date.now() - (ctx.state.movedAt || 0) < QUIET_MS) return
    frame = (frame + 1) % FRAMES
    drawMoving()
  }

  // next: what carState() says, or null to hide it all
  function paint(next, newModel) {
    state = next
    if (MODELS.indexOf(newModel) >= 0) model = newModel
    put(car, prop.VISIBLE, !!next)
    if (!next) {
      for (const slot of Object.keys(made)) show(slot, null)
      return
    }
    put(car, prop.SRC, carImage(model))
    if (cfg.only !== 'plug') {
      show('glow', next.heat ? 'glow-heat' : next.cool ? 'glow-cool' : null)
      show('snow', next.cool ? 'snow' : null)
    }
    if (!cfg.only) {
      for (const part of ['lf', 'windows', 'hood', 'rf', 'rr', 'trunk']) show(part, next.open[part] ? `open-${part}` : null)
      show('ring', next.guard ? 'guard-back' : null)
      show('ringFront', next.guard ? 'guard-front' : null)
    }
    drawMoving()
    if (moving() && !timer && ctx.state.screen === i) timer = setTimeout(tick, FRAME_MS)
  }
  return { car, paint }
}
