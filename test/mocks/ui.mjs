// @zos/ui mock: records widgets and allows setProperty/getProperty
const R = () => globalThis.__FALSOS

export const widget = { TEXT: 1, IMG: 2, CIRCLE: 3, BUTTON: 4, FILL_RECT: 5, STROKE_RECT: 6, ARC: 7, ARC_PROGRESS: 8 }
export const prop = { X: 'X', Y: 'Y', W: 'W', H: 'H', TEXT: 'TEXT', COLOR: 'COLOR', SRC: 'SRC', MORE: 'MORE', VISIBLE: 'VISIBLE', TEXT_SIZE: 'TEXT_SIZE' }
export const text_style = { WRAP: 1 }
export const align = { LEFT: 0, CENTER_H: 1, TOP: 2, CENTER_V: 3, RIGHT: 4 }

export function createWidget(type, opts) {
  const w = {
    id: R().widgets.length + 1,
    type,
    opts: Object.assign({}, opts),
    enabled: true,
    setEnable(v) { w.enabled = v },
    props: {},
    setProperty(p, v) {
      if (type === 4 && p === 'MORE') throw new Error('BUTTON: the color cannot be changed')
      if (p === 'MORE' && v && typeof v === 'object') Object.assign(w.opts, v)
      else w.props[p] = v
    },
    getProperty(p) {
      return w.props[p]
    }
  }
  R().widgets.push(w)
  return w
}

export function deleteWidget(w) {
  w.deleted = true
}

export const getAppWidgetSize = () => ({ w: Math.round(R().width * 0.85), h: 190, margin: Math.round(R().width * 0.075), radius: 36 })
export const setAppWidgetSize = ({ h }) => { R().cardHeight = h }
