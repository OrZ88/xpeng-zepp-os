// Screen 2 · Controls: windows, trunk, charge port and find-my-car
import { push } from '@zos/router'
import { createRoundButton, paintRoundButton, createClock } from './common.js'
import { confirm, notice } from './layers.js'
import { COLORS } from '../../lib/format.js'

// One control: opening asks for confirmation; closing goes straight ahead;
// with no data nothing is sent
function control(ctx, i, cfg) {
  // The tap resolves at that moment (refs already exists when pressed).
  // The icon widget is created with iconOff and paint() only swaps its SRC.
  const refs = createRoundButton(
    ctx,
    i,
    Object.assign({ iconSize: 56, iconDy: 29, textDy: 87, textSize: 18 }, cfg, { icon: cfg.iconOff, onTap: () => refs.onTap() })
  )

  refs.onTap = () => {
    const d = (ctx.data.controles || {})[cfg.key]
    if (d === 'open') return ctx.send(cfg.actionClose, null, refs)
    if (d === 'closed') {
      confirm(ctx, {
        title: cfg.title,
        icon: cfg.iconOn, iconSize: 56,
        color: COLORS.CIRCLE, buttonTextColor: COLORS.ORANGE,
        onAccept: () => ctx.send(cfg.actionOpen, null, refs)
      })
    } else {
      notice(ctx, ctx.t('no_data_yet'))
    }
  }

  refs.paint = (d) => {
    if (d === 'open') {
      paintRoundButton(refs, { icon: cfg.iconOn, text: cfg.textOpen, textColor: COLORS.ORANGE })
    } else {
      paintRoundButton(refs, { icon: cfg.iconOff, text: d === 'closed' ? cfg.text : '--', textColor: COLORS.TEXT })
    }
  }
  return refs
}

export function create(ctx, i) {
  const t = ctx.t
  const clock = createClock(ctx, i)

  const windows = control(ctx, i, {
    key: 'ventanas', x: 96, y: 96, d: 136,
    iconOff: 'car-door_b_56.png', iconOn: 'car-door_n_56.png',
    text: t('windows'), textOpen: t('windows_open'),
    title: t('confirm_ventilate'),
    actionOpen: 'ventanas_ventilar', actionClose: 'ventanas_cerrar'
  })

  const trunk = control(ctx, i, {
    key: 'maletero', x: 248, y: 96, d: 136,
    iconOff: 'car-back_b_56.png', iconOn: 'car-back_n_56.png',
    text: t('trunk'), textOpen: t('open'),
    title: t('confirm_trunk'),
    actionOpen: 'maletero_abrir', actionClose: 'maletero_cerrar'
  })

  const port = control(ctx, i, {
    key: 'puerto', x: 96, y: 248, d: 136,
    iconOff: 'ev-plug-type2_b_56.png', iconOn: 'ev-plug-type2_n_56.png',
    text: t('port'), textOpen: t('open'),
    title: t('confirm_port'),
    actionOpen: 'puerto_abrir', actionClose: 'puerto_cerrar'
  })

  // Opens its own page; lights and horn live there
  createRoundButton(ctx, i, {
    x: 248, y: 248, d: 136, icon: 'car-search_b_56.png', iconSize: 56, iconDy: 29, textDy: 87,
    textSize: 18, text: t('find'), textColor: COLORS.TEXT,
    onTap: () => (ctx.demo ? notice(ctx, t('demo_no')) : push({ url: 'page/find' }))
  })

  function paint(d) {
    d = d || {}
    windows.paint(d.ventanas)
    trunk.paint(d.maletero)
    port.paint(d.puerto)
  }

  return { clock, paint }
}
