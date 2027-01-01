// "My buttons": the ones defined on the phone; with none, it says where to add
// them. Answers to choose from, when the button has them, are
// the confirmation; otherwise it asks first unless the user turned that off.
import { createText, createIcon, createRoundButton, paintRoundButton, createClock } from './common.js'
import { confirm, choose } from './layers.js'
import { COLORS, chargeOptionText } from '../../lib/format.js'

const PLACES = {
  1: [[172, 172]],
  2: [[96, 172], [248, 172]],
  3: [[96, 96], [248, 96], [172, 248]],
  4: [[96, 96], [248, 96], [96, 248], [248, 248]]
}

export function create(ctx, i) {
  const clock = createClock(ctx, i)
  if (!ctx.buttons.length) {
    createText(ctx, i, { x: 60, y: 96, w: 360, h: 40, size: 28, text: ctx.t('buttons_title') })
    createIcon(ctx, i, { x: 212, y: 150, w: 56, h: 56, src: 'my-star_b_56.png' })
    createText(ctx, i, { x: 60, y: 216, w: 360, h: 160, size: 22, color: COLORS.GRAY, wrap: true, text: ctx.t('buttons_where') })
    return { clock, paint() {} }
  }
  const all = ctx.buttons.map((b, n) => {
    const [x, y] = PLACES[ctx.buttons.length][n]
    const icon = `my-${b.icon}_b_56.png`
    const send = (option) => ctx.send('boton', { n, name: b.name, option }, refs)
    const refs = createRoundButton(ctx, i, {
      x, y, d: 136, icon, iconSize: 56, iconDy: 29, textDy: 87, textSize: 18, text: b.name,
      onTap: () => {
        if (b.options.length) {
          choose(ctx, { title: b.name, options: b.options.map((value) => ({ value, text: chargeOptionText(value) })), onChoose: send })
        } else if (b.ask) {
          confirm(ctx, { title: `${b.name}?`, icon, iconSize: 56, color: COLORS.CIRCLE, buttonTextColor: COLORS.GREEN, onAccept: () => send() })
        } else send()
      }
    })
    return { refs, name: b.name }
  })
  // The "…" of a finished order goes back to the name
  const paint = () => all.forEach(({ refs, name }) => paintRoundButton(refs, { text: name }))
  return { clock, paint }
}
