// What happened to an order, from "sent" to what the car itself answered.
//   Home Assistant accepted it            -> "waiting for the car" (no vibration)
//   the car did it                        -> one tap, green
//   the car refused, or never answered    -> two taps, orange, with the reason
// Orders that go through a script of the user have no single answer: for them
// "sent" is the end (one tap, green).
import { orderDone, orderFailed } from './buzz.js'
import { sentNotice } from './layers.js'
import { ACTION_ERRORS, READ_ERRORS } from './errors.js'

const REASONS = { 1: 'car_offline', 8: 'car_unsupported', 10401: 'car_no_charge' }
const reason = (ctx, code) => ctx.t(REASONS[code] || 'car_rejected', { n: code })

export function waitingNotice(ctx) {
  sentNotice(ctx, ctx.t('car_waiting'), 20000)
}

// Resolves when the order is over. Until then no other one is sent, so that an
// answer is never taken for that of another order.
export function orderAnswered(ctx, r, onDone) {
  if (!r || r.ok !== true) {
    if (r && r.code === 'car') return orderFailed(ctx, reason(ctx, r.reply))
    return orderFailed(ctx, ctx.t((r && (ACTION_ERRORS[r.code] || READ_ERRORS[r.error])) || 'err_action_generic'))
  }
  if (!Number.isInteger(r.since)) return orderDone(ctx, 'sent')
  waitingNotice(ctx)
  ctx.waitingCar = true
  return ctx.ask('RESPUESTA', { since: r.since })
    .then((a) => {
      ctx.waitingCar = false
      if (ctx.closed) return
      if (a && a.state === 'done') {
        orderDone(ctx, 'car_done')
        if (onDone) onDone()
      } else if (a && a.state === 'rejected') orderFailed(ctx, reason(ctx, a.reply))
      else orderFailed(ctx, ctx.t('car_silent'))
    })
    .catch(() => {
      ctx.waitingCar = false
      if (!ctx.closed) orderFailed(ctx, ctx.t('car_silent'))
    })
}
