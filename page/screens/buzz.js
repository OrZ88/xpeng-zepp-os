// The ONLY vibrations of the app, always the answer to an order to the car:
//   one tap  + green text          = the car did it (or a script was called)
//   two taps + orange explanation  = it failed, or nobody confirmed it
import { Vibrator, VIBRATOR_SCENE_SHORT_STRONG, VIBRATOR_SCENE_NOTIFICATION } from '@zos/sensor'
import { notice, sentNotice } from './layers.js'

function buzz(ctx, mode) {
  try {
    if (!ctx.vibrator) ctx.vibrator = new Vibrator()
    ctx.vibrator.stop()
    ctx.vibrator.start({ mode })
  } catch (e) {
    // no vibration available: the text says it anyway
  }
}

export function orderDone(ctx, key) {
  buzz(ctx, VIBRATOR_SCENE_SHORT_STRONG)
  sentNotice(ctx, ctx.t(key), 1800)
}

// The car has reached the temperature
export const arrived = (ctx) => orderDone(ctx, 'ready_go')

export function orderFailed(ctx, text) {
  buzz(ctx, VIBRATOR_SCENE_NOTIFICATION)
  notice(ctx, text)
}
