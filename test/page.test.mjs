// Tests for the REAL page (page/index.js) in node, with fake @zos/* and zml
// modules. The mocks record createWidget/setProperty/deleteWidget and allow
// tapping buttons by position (the topmost widget containing the point, like
// on the watch), with fake timers.
import { register } from 'node:module'
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { addMinutes, hourText, minutesBefore } from '../lib/format.js'

// The resolution hook must be registered BEFORE importing the page
register('./mocks/hooks.mjs', import.meta.url)

// ---- Fake clock and timers -------------------------------------------------------

const NOW = { t: 0 }
const TIMERS = new Map()
let timerId = 1
globalThis.Date.now = () => NOW.t
globalThis.setTimeout = (cb, ms) => {
  const id = timerId++
  TIMERS.set(id, { cb, at: NOW.t + (ms || 0), every: 0 })
  return id
}
globalThis.setInterval = (cb, ms) => {
  const id = timerId++
  TIMERS.set(id, { cb, at: NOW.t + (ms || 1), every: ms || 1 })
  return id
}
globalThis.clearTimeout = (id) => TIMERS.delete(id)
globalThis.clearInterval = (id) => TIMERS.delete(id)

function advance(ms) {
  const until = NOW.t + ms
  for (;;) {
    let nextId = null
    let nextAt = null
    for (const [id, t] of TIMERS) {
      if (t.at <= until && (nextAt === null || t.at < nextAt)) {
        nextAt = t.at
        nextId = id
      }
    }
    if (nextId === null) break
    const t = TIMERS.get(nextId)
    NOW.t = t.at
    if (t.every) t.at += t.every
    else TIMERS.delete(nextId)
    t.cb()
  }
  NOW.t = until
}

const drain = () => new Promise((ok) => setImmediate(ok))

// ---- One environment per screen width --------------------------------------------

const ROOT = fileURLToPath(new URL('..', import.meta.url)) // app/
let moduleCount = 0

async function createEnv(width, lang = 'en', { prefs, file = 'index', gpsAllowed, cache = {}, cold } = {}) {
  const map = Object.assign({}, cache, prefs ? { 'xpeng.prefs': JSON.stringify(prefs) } : {})
  globalThis.__FALSOS = { width, widgets: [], scroll: null, gesture: null, vibrations: 0, map, lang, gpsAllowed }
  const requests = []
  globalThis.Page = (cfg) => {
    globalThis.__FALSOS.page = cfg
  }
  // Fresh module (distinct query); the screens are pure and share no state
  moduleCount += 1
  await import(`../page/${file}.js?w=${width}&n=${moduleCount}&l=${lang}`)
  const page = globalThis.__FALSOS.page
  const fake = {
    request: (m) =>
      new Promise((resolve, reject) => {
        requests.push({ method: m.method, params: Object.assign({}, m.params), resolve, reject })
      })
  }
  page.build.call(fake)
  const ctx = fake._ctx
  if (cold) return { width, ctx, requests, fake, page }
  // Open for a while: every screen is built and the 400 ms guard is over
  advance(1400)
  return { width, ctx, requests, fake, page }
}

// Taps a point in DESIGN units (0..480) of the given screen: the topmost
// BUTTON widget containing the point receives the tap
function tap(env, xDesign, yDesign, screen = 0) {
  const r = globalThis.__FALSOS
  const W = r.width
  const ax = screen * W + Math.round((xDesign * W) / 480)
  const ay = Math.round((yDesign * W) / 480)
  const candidates = []
  for (const w of r.widgets) {
    if (!w.enabled || w.deleted || w.props.VISIBLE === false) continue
    const o = w.type === 3 ? { x: w.opts.center_x - w.opts.radius, y: w.opts.center_y - w.opts.radius, w: 2 * w.opts.radius, h: 2 * w.opts.radius } : w.opts
    if (ax >= o.x && ax <= o.x + o.w && ay >= o.y && ay <= o.y + o.h) candidates.push(w)
  }
  if (!candidates.length) return false
  const top = candidates[candidates.length - 1] // created later = on top
  top.opts.click_func && top.opts.click_func(top)
  return true
}

function textOf(w) {
  return w.props.TEXT !== undefined ? w.props.TEXT : w.opts.text
}

// Sample data (fake, never a real car)
const PRINCIPAL = {
  bateria: 92,
  autonomia: 349,
  odometro: 13290.6,
  ultimo_dato: new Date(0).toISOString(),
  cierre: 'locked',
  xguard: 'off',
  calentando: 'off'
}
const CLIMATE_BASE = { estado: 'off', actual: 19, objetivo: 20 }
const CLIMATE = {
  clima: CLIMATE_BASE,
  desempanar_del: 'off',
  desempanar_tra: 'on',
  calentando: 'off',
  programa: { hora: null, activa: false }
}
const SUMMER = {
  clima: { clima: CLIMATE_BASE, max_frio: 'on', calentando: 'off', programa: { hora: null, activa: false } },
  asientos: { ventila_conductor: 'Off', ventila_pasajero: 'Ventilation 1' }
}
const ALL = {
  controles: { ventanas: 'open', maletero: 'open', puerto: 'open' },
  clima: CLIMATE,
  asientos: { asiento_conductor: 'Off', asiento_pasajero: 'Heat 1', asiento_tras_izq: 'Heat 3', asiento_tras_der: 'Off', volante: 'High' },
  carga: { bateria: 50, cargando: 'on', enchufado: 'on', potencia: 7.2, corriente: 31, restante: 80, limite: 90, puerto: 'closed' }
}

async function respond(env, index, data) {
  env.requests[index].resolve(data)
  await drain()
  await drain()
}

const actions = (env) => env.requests.filter((p) => p.method === 'ACCION')

function findLabel(env, text) {
  const r = globalThis.__FALSOS
  for (const w of r.widgets) {
    if (w.type === 1 && !w.deleted && w.props.VISIBLE !== false && textOf(w) === text) return w
  }
  return null
}

// TEXT label at a design point (avoids ambiguity between screens)
function labelAt(env, xDesign, yDesign, screen = 0) {
  const r = globalThis.__FALSOS
  const W = r.width
  const ax = screen * W + Math.round((xDesign * W) / 480)
  const ay = Math.round((yDesign * W) / 480)
  for (let i = r.widgets.length - 1; i >= 0; i--) {
    const w = r.widgets[i]
    if (w.type !== 1 || w.deleted || w.props.VISIBLE === false) continue
    const o = w.opts
    if (ax >= o.x && ax <= o.x + o.w && ay >= o.y && ay <= o.y + o.h) return w
  }
  return null
}

// ---- 1 and 2: build, images and buttons inside the circle ------------------------

test('build throws nothing, images exist and no button leaves the circle', async () => {
  for (const width of [480, 466]) {
    const env = await createEnv(width)
    const r = globalThis.__FALSOS
    const W = r.width

    // Every referenced image exists in assets/common.r (paths relative to the package)
    for (const w of r.widgets) {
      if (w.type === 2) {
        // 2 = IMG
        const src = w.props.SRC !== undefined ? w.props.SRC : w.opts.src
        assert.ok(src, 'IMG without src')
        assert.ok(existsSync(`${ROOT}assets/common.r/${src}`), `missing assets/common.r/${src}`)
      }
      for (const field of ['x', 'y', 'w', 'h', 'radius', 'center_x', 'center_y']) {
        if (w.opts[field] !== undefined) assert.ok(Number.isFinite(w.opts[field]), `NaN in ${field}`)
      }
    }

    // Round buttons inside the screen circle (per swiper screen)
    let round = 0
    for (const w of r.widgets) {
      if (w.type !== 4 || !w.opts.radius || w.deleted) continue
      round++
      const pageIdx = Math.floor(w.opts.x / W)
      const lx = w.opts.x - pageIdx * W + w.opts.w / 2
      const cy = w.opts.y + w.opts.h / 2
      const dist = Math.hypot(lx - W / 2, cy - W / 2)
      assert.ok(
        dist + w.opts.radius <= W / 2 + 1,
        `round button outside the circle (width ${W}): center (${lx},${cy}) radius ${w.opts.radius} dist ${dist}`
      )
    }
    assert.ok(round >= 15, `expected the round buttons of the 5 screens (found ${round})`)

    // onGesture registered and GESTURE_RIGHT gated per screen
    assert.ok(typeof r.gesture === 'function')
    assert.equal(r.gesture(4), false) // 4 = GESTURE_RIGHT on screen 0: allowed to leave
    r.scroll.options.modeParams.on_page(5)
    assert.equal(r.gesture(4), true) // not the first screen: the app stays
    r.scroll.options.modeParams.on_page(0)
  }
})

// ---- 3: unlock confirmation --------------------------------------------------------

test('unlock car: 1 tap sends nothing, a double tap <400 ms sends nothing, at 600 ms one send', async () => {
  const env = await createEnv(480)
  const ctx = env.ctx
  await respond(env, 0, { ok: true, group: 'principal', data: PRINCIPAL })
  assert.equal(ctx.data.principal.cierre, 'locked')

  // First tap: only opens the confirmation
  assert.ok(tap(env, 130, 366), 'the lock button receives the tap')
  assert.equal(ctx.state.layer && ctx.state.layer.kind, 'confirm')
  assert.equal(actions(env).length, 0, 'one tap sends nothing')

  // Immediate second tap (<400 ms): does not count
  tap(env, 240, 240)
  assert.equal(actions(env).length, 0, 'a second tap at <400 ms sends nothing')

  // At 600 ms: 'abrir' is sent exactly ONCE
  advance(600)
  tap(env, 240, 240)
  const acts = actions(env)
  assert.equal(acts.length, 1)
  assert.equal(acts[0].params.action, 'abrir')
  await respond(env, 1, { ok: true })
  assert.equal(ctx.state.layer, null, 'accepting closes the layer')
})

test('the confirmation cancels itself after 4 s', async () => {
  const env = await createEnv(480)
  const ctx = env.ctx
  await respond(env, 0, { ok: true, group: 'principal', data: PRINCIPAL })
  tap(env, 130, 366)
  assert.equal(ctx.state.layer.kind, 'confirm')
  advance(4000)
  assert.equal(ctx.state.layer, null, 'cancelled by time')
  // the confirm circle is gone: a tap there reaches no button
  // (a point inside the circle but between the picture and the line)
  assert.equal(tap(env, 240, 270), false)
  assert.equal(actions(env).length, 0)
})

test('tapping outside the confirmation cancels it without sending', async () => {
  const env = await createEnv(480)
  const ctx = env.ctx
  await respond(env, 0, { ok: true, group: 'principal', data: PRINCIPAL })
  tap(env, 130, 366)
  advance(600)
  tap(env, 240, 40) // outside the big circle
  assert.equal(ctx.state.layer, null)
  assert.equal(actions(env).length, 0)
})

test('changing screens cancels the confirmation and a refresh does not paint over it', async () => {
  const started = NOW.t
  const env = await createEnv(480)
  const ctx = env.ctx
  const on_page = globalThis.__FALSOS.scroll.options.modeParams.on_page
  await respond(env, 0, { ok: true, group: 'principal', data: PRINCIPAL })
  tap(env, 130, 366)
  assert.ok(ctx.state.layer)

  // Changing screens cancels the layer
  on_page(5)
  assert.equal(ctx.state.layer, null)
  advance(500)
  assert.equal(actions(env).length, 0)

  // With the layer open, a data refresh does NOT paint over it
  // (back to Main, letting the 30 s refresh arrive with the layer open)
  await respond(env, 1, { ok: true, group: 'clima', data: CLIMATE }) // pending climate read
  on_page(0)
  advance(30000 - (NOW.t - started) % 30000 - 500) // right before the 30 s refresh
  tap(env, 130, 366) // reopens the confirmation
  assert.equal(ctx.state.layer.kind, 'confirm')
  const before = globalThis.__FALSOS.widgets.length
  advance(500) // the 30 s interval -> asks for the visible screen group (layer open)
  const p = env.requests[env.requests.length - 1]
  assert.equal(p.method, 'ESTADO')
  const fresh = Object.assign({}, PRINCIPAL, { bateria: 55 })
  await respond(env, env.requests.length - 1, { ok: true, group: 'principal', data: fresh })
  assert.equal(globalThis.__FALSOS.widgets.length, before, 'with the layer open nothing is created or painted on top')
  assert.equal(ctx.repaintPending, true, 'the data stays pending')

  // Closing the layer paints the pending data
  advance(600)
  tap(env, 240, 40) // outside: cancels
  assert.equal(ctx.repaintPending, false)
  assert.equal(ctx.data.principal.bateria, 55)
})

// ---- 4: heating and X-Guard -------------------------------------------------------

test('heating ON sends preparar_parar; X-Guard ON asks before switching off', async () => {
  const env = await createEnv(480)
  const ctx = env.ctx
  await respond(env, 0, { ok: true, group: 'principal', data: Object.assign({}, PRINCIPAL, { calentando: 'on', xguard: 'on' }) })

  // Heating on: tap = stop
  tap(env, 350, 366)
  const acts = actions(env)
  assert.equal(acts.length, 1)
  assert.deepEqual(acts[0].params, { action: 'preparar_parar', value: { season: 'winter', temp: 23 } })
  await respond(env, 1, { ok: true })

  // X-Guard on: tap asks for confirmation (nothing is sent)
  advance(900)
  tap(env, 240, 392)
  assert.equal(ctx.state.layer.kind, 'confirm')
  assert.equal(actions(env).length, 1, 'the guard is not removed without confirming')
  advance(600)
  tap(env, 240, 240)
  const acts2 = actions(env)
  assert.equal(acts2.length, 2)
  assert.equal(acts2[1].params.action, 'xguard_no')
  await respond(env, 2, { ok: true })
})

test('unknown state: "--" and a tap sends nothing', async () => {
  const env = await createEnv(480)
  const ctx = env.ctx
  await respond(env, 0, {
    ok: true,
    group: 'principal',
    data: { bateria: null, autonomia: null, odometro: null, ultimo_dato: null, cierre: null, xguard: null, calentando: null }
  })
  // With cierre null the button shows "--" and no confirmation opens
  tap(env, 130, 366)
  assert.equal(ctx.state.layer && ctx.state.layer.kind, 'notice', 'shows the no-data notice')
  assert.equal(actions(env).length, 0)
  advance(3100) // the notice goes away after 3 s
  assert.equal(ctx.state.layer, null)
})

// ---- 5: the "…" and a single action in flight ---------------------------------------

test('the "…" clears after success and after error, and only one ACCION runs at a time', async () => {
  const env = await createEnv(480)
  const ctx = env.ctx
  await respond(env, 0, { ok: true, group: 'principal', data: Object.assign({}, PRINCIPAL, { cierre: 'unlocked' }) })

  // Success: the button shows "…" while running and gets its text back at the end
  tap(env, 350, 366)
  assert.equal(actions(env).length, 1)
  const heatLabel = labelAt(env, 350, 394, 0) // label of the Main heating button
  assert.ok(heatLabel)
  assert.equal(textOf(heatLabel), '…', 'shows "…" while in flight')
  await respond(env, 1, { ok: true })
  assert.equal(textOf(heatLabel), 'Heat', 'after success it repaints from the data')

  // Two quick taps on different buttons: only one ACCION in flight
  advance(900)
  const before = actions(env).length
  tap(env, 350, 366) // heating (stays in flight)
  advance(900)
  tap(env, 130, 366) // lock open -> close; ignored, one is already running
  assert.equal(actions(env).length, before + 1, 'the second button launches no other ACCION')
  await respond(env, env.requests.length - 1, { ok: false, code: 'ha_not_allowed' })
  // After the error it also repaints (no "…" left behind)
  assert.equal(textOf(heatLabel), 'Heat')
  assert.equal(ctx.state.layer && ctx.state.layer.kind, 'notice', 'the error is shown in a layer')
  assert.equal(textOf(globalThis.__FALSOS.widgets.find((w) => !w.deleted && w.type === 1 && textOf(w) === 'Home Assistant does not allow it')), 'Home Assistant does not allow it')
  advance(3100)
})

// ---- 466 width screen: the same basic flow ------------------------------------------

test('on 466 the unlock flow works the same', async () => {
  const env = await createEnv(466)
  const ctx = env.ctx
  await respond(env, 0, { ok: true, group: 'principal', data: PRINCIPAL })
  tap(env, 130, 366)
  assert.equal(ctx.state.layer.kind, 'confirm')
  advance(600)
  tap(env, 240, 240)
  const acts = actions(env)
  assert.equal(acts.length, 1)
  assert.equal(acts[0].params.action, 'abrir')
  await respond(env, 1, { ok: true })
  assert.equal(ctx.state.layer, null)
})

// ---- "not configured" layer and no phone ----------------------------------------------

test('not configured shows its opaque layer; no phone uses the data line', async () => {
  const env = await createEnv(480)
  const ctx = env.ctx
  await respond(env, 0, { ok: false, error: 'sin_configurar' })
  assert.equal(ctx.state.layer && ctx.state.layer.kind, 'settings', 'opaque settings layer')

  // A good read closes the settings layer and paints
  advance(30000)
  const p = env.requests[env.requests.length - 1]
  await respond(env, env.requests.length - 1, { ok: true, group: 'principal', data: PRINCIPAL })
  assert.equal(ctx.state.layer, null, 'once configured the layer closes')

  // No phone: the data line says so in orange
  advance(30000) // next 30 s refresh -> new request
  env.requests[env.requests.length - 1].reject(new Error('no phone'))
  await drain()
  await drain()
  assert.equal(ctx.state.noPhone, true)
  const line = findLabel(env, 'No phone connection')
  assert.ok(line, 'the data line switches to "No phone connection"')
  void ctx
})

// ---- Every button responds even when the tap lands on its icon or text ----------------

const COMMON = [
  [0, 240, 370, 'xguard_si'], [0, 240, 420, 'xguard_si'],
  [0, 240, 200, 'actualizar'], [0, 240, 300, 'actualizar'],
  [1, 164, 150, 'ventanas_cerrar'], [1, 316, 192, 'maletero_cerrar'], [1, 164, 300, 'puerto_cerrar'],
  [3, 240, 390, 'preparar_parar']
]
const WINTER_CASES = [
  [0, 350, 340, 'preparar', { season: 'winter', temp: 23 }], [0, 350, 390, 'preparar', { season: 'winter', temp: 23 }],
  ['customize', 181, 297, 'desempanar_del_si'], ['customize', 299, 297, 'desempanar_tra_no'],
  ['seats', 140, 130, 'asiento', { plaza: 'conductor', nivel: 'Heat 1' }], ['seats', 340, 160, 'asiento', { plaza: 'pasajero', nivel: 'Heat 2' }],
  ['seats', 140, 300, 'asiento', { plaza: 'trasero_izq', nivel: 'Off' }], ['seats', 340, 330, 'asiento', { plaza: 'trasero_der', nivel: 'Heat 1' }],
  ['seats', 240, 230, 'volante', { nivel: 'Off' }]
]
const SUMMER_CASES = [
  [0, 350, 366, 'preparar', { season: 'summer', temp: 19 }],
  ['customize', 240, 297, 'max_frio_no'],
  ['seats', 140, 240, 'ventilar', { plaza: 'conductor', nivel: 'Ventilation 1' }], ['seats', 340, 240, 'ventilar', { plaza: 'pasajero', nivel: 'Ventilation 2' }]
]
for (const width of [480, 466]) {
  for (const [season, cases] of [['winter', WINTER_CASES], ['summer', SUMMER_CASES]]) {
    test(`every button sends exactly its action (${width}, ${season})`, async () => {
      for (const [screen, x, y, action, value] of [...COMMON, ...cases]) {
        const env = await createEnv(width, 'en', { prefs: { season, tSummer: 19 } })
        env.ctx.paintGroup('principal', PRINCIPAL)
        const data = season === 'summer' ? Object.assign({}, ALL, SUMMER) : Object.assign({}, ALL)
        if (screen === 3) data.clima = Object.assign({}, data.clima, { calentando: 'on' })
        for (const g of Object.keys(data)) env.ctx.paintGroup(g, data[g])
        if (screen === 'seats') openSeats(env)
        else if (screen === 'customize') openCustomize(env)
        else go(screen)
        tap(env, x, y, typeof screen === 'string' ? 3 : screen)
        const a = actions(env)
        assert.equal(a.length, 1, `${action}: one action`)
        assert.equal(a[0].params.action, action)
        if (value) assert.deepEqual(a[0].params.value, value)
      }
    })
  }
}

// Climate -> Customize -> Seats
function openCustomize(env) {
  go(3)
  tap(env, 240, 372, 3)
  advance(450)
}
function openSeats(env) {
  openCustomize(env)
  tap(env, 318, 170, 3)
  advance(450)
}
const go = (screen) => globalThis.__FALSOS.scroll.options.modeParams.on_page(screen)

test('summer seats: the wheel and the rear seats are gone, not just dark', async () => {
  const env = await createEnv(480, 'en', { prefs: { season: 'summer' } })
  env.ctx.paintGroup('asientos', SUMMER.asientos)
  openSeats(env)
  for (const [x, y] of [[140, 120], [340, 120], [140, 330], [340, 330], [240, 222]]) tap(env, x, y, 3)
  assert.equal(actions(env).length, 0)
})

// The two buttons of Charging are at the left and right; a single one, in the middle
const LEFT = 176
const RIGHT = 304
const DOWN = 410

test('charging: start only plugged in and idle, stop asks first, the port opens when unplugged', async () => {
  const env = await createEnv(480)
  go(2)
  env.ctx.paintGroup('carga', Object.assign({}, ALL.carga, { cargando: 'off', enchufado: 'off' }))
  tap(env, RIGHT, DOWN, 2)
  assert.ok(findLabel(env, 'Open the charge port?'), 'opening asks first')
  assert.equal(actions(env).length, 0)
  advance(600)
  tap(env, 240, 230, 2)
  assert.deepEqual(actions(env).map((a) => a.params.action), ['puerto_abrir'])
  actions(env)[0].resolve({ ok: true })
  await settle()
  advance(900)
  env.ctx.paintGroup('carga', Object.assign({}, ALL.carga, { cargando: 'off' }))
  tap(env, RIGHT, DOWN, 2)
  assert.equal(actions(env)[1].params.action, 'carga_empezar')
  actions(env)[1].resolve({ ok: true })
  await settle()
  advance(900)
  env.ctx.paintGroup('carga', ALL.carga)
  tap(env, RIGHT, DOWN, 2)
  assert.equal(actions(env).length, 2)
  advance(600)
  tap(env, 240, 230, 2)
  assert.equal(actions(env)[2].params.action, 'carga_parar')
})

test('charging: plugged in, charging, finished and not known are told apart', async () => {
  const env = await createEnv(480)
  go(2)
  const cable = () => shown(/^g6-plug-/)
  const see = (d) => env.ctx.paintGroup('carga', Object.assign({}, ALL.carga, { limite: 80 }, d))
  see({ cargando: 'off', enchufado: 'off' })
  assert.ok(findLabel(env, 'Not plugged in'))
  assert.deepEqual(cable(), [])
  see({ cargando: 'off' })
  assert.ok(findLabel(env, 'Plugged in, not charging'))
  assert.deepEqual(cable(), ['g6-plug-in.png'])
  see({ cargando: 'off', bateria: 80 })
  assert.ok(findLabel(env, 'Charging finished'))
  assert.deepEqual(cable(), ['g6-plug-end.png'])
  see({ cargando: 'off', enchufado: null })
  assert.ok(findLabel(env, 'Not known if plugged in'))
  assert.deepEqual(cable(), [])
  // Charging: the energy moves, and stops moving when nobody looks
  see({})
  const before = cable()[0]
  advance(1000)
  assert.notEqual(cable()[0], before)
  go(1)
  const still = cable()[0]
  advance(3000)
  assert.equal(cable()[0], still)
  go(2)
  advance(1500)
  assert.notEqual(cable()[0], still)
})

const ASKING = Object.assign({}, ALL.carga, { cargando: 'off', enchufado: 'off', opciones: ['work', '40', '75', '100'], preparando: 'off' })

test('charge with a script: asks how much, sends that answer once; cancel sends nothing', async () => {
  for (const width of [480, 466]) {
    for (const [x, y, value] of [[172, 170, 'work'], [308, 170, '40'], [172, 298, '75'], [308, 298, '100']]) {
      const env = await createEnv(width)
      go(2)
      env.ctx.paintGroup('carga', ASKING)
      tap(env, RIGHT, DOWN, 2)
      assert.ok(findLabel(env, 'How much to charge?') && findLabel(env, 'Work') && findLabel(env, '40%'))
      advance(200)
      tap(env, x, y, 2)
      assert.equal(actions(env).length, 0, 'the same finger does not choose by accident')
      advance(500)
      tap(env, 20, 240, 2) // misses every answer
      assert.equal(env.ctx.state.layer.kind, 'choose')
      advance(500)
      tap(env, x, y, 2)
      tap(env, x, y, 2)
      assert.deepEqual(actions(env).map((a) => a.params), [{ action: 'cargar', value }])
    }
  }
  const env = await createEnv(480)
  go(2)
  env.ctx.paintGroup('carga', ASKING)
  tap(env, RIGHT, DOWN, 2)
  advance(900)
  tap(env, 240, 405, 2) // cancel
  assert.equal(env.ctx.state.layer, null)
  advance(900)
  tap(env, RIGHT, DOWN, 2)
  advance(15000) // forgotten: it closes itself
  assert.equal(env.ctx.state.layer, null)
  tap(env, RIGHT, DOWN, 2) // a late finger does not press what is below
  assert.equal(actions(env).length, 0)
})

test('charge with a script: waiting for the plug says so, and Stop goes through the script', async () => {
  const env = await createEnv(480)
  go(2)
  for (const data of [{ preparando: 'on' }, { cargando: 'on' }]) {
    env.ctx.paintGroup('carga', Object.assign({}, ASKING, data))
    if (data.preparando) assert.ok(findLabel(env, 'Plug the car in'))
    const before = actions(env).length
    tap(env, RIGHT, DOWN, 2)
    advance(600)
    tap(env, 240, 230, 2)
    assert.equal(actions(env)[before].params.action, 'cargar_parar')
    actions(env)[before].resolve({ ok: true })
    await drain()
    await drain()
    advance(500)
  }
})

test('vibration: one tap with green text when sent, two with orange when not', async () => {
  for (const file of ['index', 'find']) {
    for (const [answer, mode, text, color] of [[{ ok: true }, 'one', 'Sent', 0x4ade80], [{ ok: false, code: 'ha_error' }, 'two', 'Home Assistant gave an error', 0xfb923c], [null, 'two', 'No phone connection', 0xfb923c]]) {
      const env = await createEnv(480, 'en', { file })
      if (file === 'index') env.ctx.paintGroup('principal', PRINCIPAL)
      assert.equal(globalThis.__FALSOS.vibrations, 0)
      tap(env, file === 'index' ? 240 : 180, file === 'index' ? 394 : 392)
      const order = actions(env)[0]
      if (answer) order.resolve(answer)
      else order.reject(new Error('no phone'))
      await drain()
      await drain()
      assert.equal(globalThis.__FALSOS.vibrations, 1)
      assert.equal(globalThis.__FALSOS.buzz, mode)
      assert.equal(findLabel(env, text).opts.color, color)
      advance(3100)
      assert.equal(findLabel(env, text), null, 'the text goes away')
    }
  }
})

// Images in sight whose name matches
const shown = (re) => globalThis.__FALSOS.widgets.filter((w) => w.type === 2 && !w.deleted && w.props.VISIBLE !== false && re.test(w.props.SRC || w.opts.src)).map((w) => w.props.SRC || w.opts.src)

test('the car drawn is the model chosen on the phone', async () => {
  const env = await createEnv(480)
  const car = globalThis.__FALSOS.widgets.find((w) => w.type === 2 && w.opts.src === 'car-g6.png')
  env.ctx.paintGroup('principal', Object.assign({}, PRINCIPAL, { modelo: 'p7' }))
  assert.equal(car.props.SRC, 'car-p7.png')
  for (const m of ['g6', 'g9', 'p7']) assert.ok(existsSync(`${ROOT}assets/common.r/car-${m}.png`))
})

test('charge limit: choosing the current one sends nothing; another one is sent', async () => {
  for (const [x, y, sent] of [[308, 170, 0], [172, 170, 1]]) { // 90, 80
    const env = await createEnv(480)
    go(2)
    env.ctx.paintGroup('carga', ALL.carga) // limit 90
    assert.ok(findLabel(env, 'Limit 90 %'))
    tap(env, LEFT, DOWN, 2)
    assert.ok(findLabel(env, 'Charge limit (now 90 %)'))
    advance(500)
    tap(env, x, y, 2)
    assert.deepEqual(actions(env).map((a) => a.params), sent ? [{ action: 'limite', value: 80 }] : [])
  }
})

test('what is open shows in red, most serious first', async () => {
  const env = await createEnv(480)
  env.ctx.paintGroup('principal', Object.assign({}, PRINCIPAL, { ventanas_abiertas: 'on', maletero_abierto: 'on', puertas: 'off', capo: null }))
  const line = findLabel(env, '2 open')
  assert.ok(line)
  assert.equal(line.props.COLOR, 0xf87171)
  env.ctx.paintGroup('principal', PRINCIPAL) // unknown or closed: the usual data time
  assert.match(textOf(line), /^Data/)
})

test('season, temperature and X-Guard on lock come from the phone', async () => {
  const env = await createEnv(480)
  assert.deepEqual(env.requests[0].params, { group: 'principal', season: 'winter', prefs: { season: 'winter', tWinter: 23, tSummer: 20, guardOnLock: false } })
  for (const g of Object.keys(ALL)) env.ctx.paintGroup(g, ALL[g])
  const PHONE = { season: 'summer', tWinter: 23, tSummer: 21, guardOnLock: true }
  const withPrefs = (d) => ({ ok: true, group: 'principal', data: Object.assign({}, PRINCIPAL, d, { prefs: PHONE }) })
  await respond(env, 0, withPrefs({ calentando: 'on' }))
  assert.deepEqual(JSON.parse(globalThis.__FALSOS.map['xpeng.prefs']), PHONE)
  // what belonged to winter is forgotten, in memory and in the cache
  assert.deepEqual(env.ctx.data.asientos, {})
  assert.deepEqual(env.ctx.data.clima, { clima: CLIMATE_BASE, programa: CLIMATE.programa })
  tap(env, 350, 366)
  assert.equal(actions(env).length, 0, 'no order until there is data of the summer')
  assert.equal(last(env).params.season, 'summer', 'asked again for summer')
  last(env).resolve(withPrefs({}))
  await settle()
  assert.equal(env.ctx.data.principal.prefs, undefined)
  const asked = env.requests.length
  advance(4000)
  tap(env, 350, 366)
  assert.deepEqual(actions(env)[0].params.value, { season: 'summer', temp: 21 })
  assert.equal(env.requests.length, asked + 1, 'the same again changes nothing')
})

test('the season does not change under a question', async () => {
  const env = await createEnv(480)
  env.ctx.paintGroup('principal', PRINCIPAL)
  tap(env, 130, 366)
  await respond(env, 0, { ok: true, group: 'principal', data: Object.assign({}, PRINCIPAL, { prefs: { season: 'summer', tWinter: 23, tSummer: 21, guardOnLock: false } }) })
  assert.equal(env.ctx.state.layer.kind, 'confirm')
  assert.equal(env.ctx.prefs.season, 'winter')
})

test('lock: plain, or with X-Guard when the preference is on; its failure is explained', async () => {
  for (const guardOnLock of [false, true]) {
    const env = await createEnv(480, 'en', { prefs: { guardOnLock } })
    env.ctx.paintGroup('principal', Object.assign({}, PRINCIPAL, { cierre: 'unlocked' }))
    tap(env, 130, 366)
    assert.deepEqual(actions(env)[0].params, { action: 'cerrar', value: guardOnLock ? { guard: true } : null })
    actions(env)[0].resolve({ ok: false, code: 'guard' })
    await drain()
    await drain()
    assert.ok(findLabel(env, 'Locked, but X-Guard did not turn on'))
  }
})

// ---- Find the car --------------------------------------------------------------------

const CAR = { lat: 40, lon: -3, hora: new Date(0).toISOString() }

test('Find opens its page; lights and horn send one order each', async () => {
  const index = await createEnv(480)
  go(1)
  tap(index, 316, 300, 1)
  assert.equal(globalThis.__FALSOS.push.url, 'page/find')
  for (const width of [480, 466]) {
    for (const [x, action] of [[180, 'luces'], [300, 'claxon']]) {
      const env = await createEnv(width, 'en', { file: 'find' })
      assert.deepEqual(env.requests[0].params, { group: 'posicion' })
      tap(env, x, 392)
      advance(500)
      tap(env, x, 392) // the first one is still running
      assert.deepEqual(actions(env).map((a) => a.params.action), [action])
      actions(env)[0].resolve({ ok: false, code: 'ha_error' })
      await drain()
      await drain()
      assert.equal(env.ctx.state.layer.kind, 'notice')
      assert.ok(findLabel(env, 'Lights') && findLabel(env, 'Horn'), 'no "…" left')
    }
  }
})

test('Find: searching, calibrating, arrow, arriving; nothing is stored; sensors stop', async () => {
  const env = await createEnv(480, 'en', { file: 'find' })
  const f = globalThis.__FALSOS
  const arrow = f.widgets.find((w) => w.type === 2 && w.opts.src === 'navigation_v_130.png')
  await respond(env, 0, { ok: true, group: 'posicion', data: CAR })
  assert.ok(findLabel(env, 'Searching GPS…'))
  f.gps.move(39.994, -3) // 667 m south of the car
  assert.ok(findLabel(env, '670 m') && findLabel(env, 'about 12 min on foot · straight line'))
  assert.ok(findLabel(env, 'Move the watch in a figure 8'))
  assert.equal(arrow.props.VISIBLE, false)
  f.compass.turn(90) // looking east, the car is north: arrow to the left
  assert.equal(arrow.props.VISIBLE, true)
  assert.equal(arrow.opts.angle, 270)
  assert.equal(findLabel(env, 'Move the watch in a figure 8'), null)
  f.gps.move(39.9999, -3)
  assert.ok(findLabel(env, 'You are here'))
  assert.equal(arrow.props.VISIBLE, false)
  // signal lost: the old point is dropped and the page says so
  f.gps.status = 'V'
  advance(15000)
  assert.ok(findLabel(env, 'You are here'))
  advance(15000)
  assert.ok(findLabel(env, 'Searching GPS…'))
  // hidden page: sensors off; in front again: on
  env.page.onPause.call(env.fake)
  assert.equal(f.gps.running || f.compass.running, false)
  env.page.onResume.call(env.fake)
  assert.equal(f.gps.running && f.compass.running, true)
  assert.equal(f.gesture(4), false, 'swiping right goes back')
  f.gps.move(39.994, -3)
  assert.equal(JSON.stringify(f.map).includes('39.99'), false)
  assert.equal(JSON.stringify(f.map).includes('lat'), false)
  env.page.onDestroy.call(env.fake)
  assert.equal(f.gps.running || f.compass.running, false)
  assert.equal(f.gps.cb || f.compass.cb, null)
  assert.equal(env.ctx.car, null)
})

test('Find: no permission, no position and no phone say so; the position is asked again', async () => {
  const env = await createEnv(480, 'en', { file: 'find', gpsAllowed: false })
  await respond(env, 0, { ok: true, group: 'posicion', data: { lat: null, lon: null, hora: null } })
  assert.ok(findLabel(env, 'The car gives no position'))
  advance(15000)
  env.requests[1].reject(new Error('no phone'))
  await drain()
  await drain()
  assert.ok(findLabel(env, 'No phone connection'))
  advance(15000)
  await respond(env, 2, { ok: true, group: 'posicion', data: CAR })
  assert.ok(findLabel(env, 'Allow location for this app'))
  advance(60000)
  assert.equal(env.requests.length, 3, 'once known it is not asked again')
  env.page.onDestroy.call(env.fake)
})

// Rough width of a text (DejaVu/Roboto average) against its widget and the circle
test('texts fit in both languages and seasons', async () => {
  for (const lang of ['en', 'es']) {
    for (const season of ['winter', 'summer']) {
      const env = await createEnv(480, lang, { prefs: { season } })
      env.ctx.paintGroup('principal', Object.assign({}, PRINCIPAL, { ventanas_abiertas: 'on', maletero_abierto: 'on' }))
      const data = season === 'summer' ? Object.assign({}, ALL, SUMMER) : ALL
      for (const g of Object.keys(data)) env.ctx.paintGroup(g, data[g])
      for (const s of env.ctx.screens) s.paint(env.ctx.data[GROUP_OF(env, s)])
      for (const w of globalThis.__FALSOS.widgets) {
        if (w.type !== 1 || w.props.VISIBLE === false) continue
        const text = String(textOf(w))
        const y = w.opts.y + w.opts.h / 2 - 240
        const room = Math.min(w.opts.w, 2 * Math.sqrt(Math.max(0, 240 * 240 - y * y)))
        if (w.opts.text_style) { // several lines
          assert.ok(Math.ceil((text.length * w.opts.text_size * 0.55) / w.opts.w) * w.opts.text_size * 1.3 <= w.opts.h, text)
          continue
        }
        assert.ok(text.length * w.opts.text_size * 0.5 <= room + 2, `"${text}" (${lang}) needs ${text.length * w.opts.text_size * 0.5} of ${room}`)
      }
    }
  }
})
const GROUP_OF = (env, s) => ['principal', 'controles', 'carga', 'clima', null, 'avisos'][env.ctx.screens.indexOf(s)]

test('swiping during an order leaves no "…" on the origin screen', async () => {
  const env = await createEnv(480)
  env.ctx.paintGroup('principal', PRINCIPAL)
  tap(env, 350, 366)
  globalThis.__FALSOS.scroll.options.modeParams.on_page(1)
  const order = actions(env)[0]
  order.resolve({ ok: true })
  await drain()
  await drain()
  const dots = globalThis.__FALSOS.widgets.filter((w) => !w.deleted && w.type === 1 && textOf(w) === '…')
  assert.equal(dots.length, 0)
})

// On top = created later; an opaque background created after would cover the text
function isVisible(w) {
  const ws = globalThis.__FALSOS.widgets.filter((x) => !x.deleted)
  const cx = w.opts.x + w.opts.w / 2
  const cy = w.opts.y + w.opts.h / 2
  return !ws.slice(ws.indexOf(w) + 1).some(
    (x) => (x.type === 4 || x.type === 5) && x.props.VISIBLE !== false &&
      cx >= x.opts.x && cx <= x.opts.x + x.opts.w && cy >= x.opts.y && cy <= x.opts.y + x.opts.h)
}

test('the confirmation shows the title of what is about to happen', async () => {
  const env = await createEnv(480)
  env.ctx.paintGroup('principal', PRINCIPAL)
  tap(env, 130, 366)
  const title = globalThis.__FALSOS.widgets.find((w) => !w.deleted && w.type === 1 && textOf(w) === 'Unlock the car?')
  assert.ok(title, 'there is a title')
  assert.ok(isVisible(title), 'nothing covers it')
})

test('customize: opens over the climate, keeps working and goes back clean', async () => {
  for (const [season, icons] of [['winter', 5], ['summer', 2]]) {
    const env = await createEnv(480, 'en', { prefs: { season } })
    const alive = () => globalThis.__FALSOS.widgets.filter((w) => !w.deleted)
    go(3)
    env.ctx.paintGroup('clima', season === 'summer' ? SUMMER.clima : CLIMATE)
    const before = alive().length
    openSeats(env)
    assert.equal(last(env).params.group, 'asientos', 'asks for the seats')
    const seats = season === 'summer' ? SUMMER.asientos : ALL.asientos
    last(env).resolve({ ok: true, group: 'asientos', data: seats })
    await settle()
    assert.equal(alive().slice(before).filter((w) => w.type === 2).length, icons)
    tap(env, 240, 110, 3) // empty place: the climate button below gets nothing
    assert.equal(actions(env).length, 0)
    tap(env, 140, season === 'summer' ? 222 : 140, 3)
    assert.equal(actions(env).length, 1)
    actions(env)[0].resolve({ ok: true })
    await settle()
    assert.equal(alive().filter((w) => w.type === 1 && textOf(w) === '…').length, 0)
    advance(3000)
    assert.equal(last(env).params.group, 'asientos', 'reads the seats again')
    advance(3000)
    for (const q of env.requests) if (q.params.group === 'clima') q.resolve({ ok: true, group: 'clima', data: {} })
    await settle()
    tap(env, 240, 420, 3) // Back: to Customize
    assert.ok(env.ctx.state.panel && findLabel(env, 'At a time'))
    advance(900)
    tap(env, 240, 388, 3) // Back: to Climate
    assert.equal(env.ctx.state.panel, null)
    assert.equal(last(env).params.group, 'clima')
    assert.equal(alive().length, before, 'nothing left behind')
    // swiping away closes it too, also with an order on its way
    advance(900)
    openSeats(env)
    tap(env, 140, season === 'summer' ? 222 : 140, 3)
    go(2)
    assert.equal(env.ctx.state.panel, null)
    actions(env)[1].resolve({ ok: true })
    await settle()
  }
})

test('climate: heat now with one tap; running, the degrees, when it will be there, and one notice', async () => {
  const env = await createEnv(480)
  const heat = (actual) => ({ ok: true, group: 'clima', data: { clima: { estado: 'heat_cool', actual, objetivo: 23 }, calentando: 'on' } })
  go(3)
  env.ctx.paintGroup('clima', Object.assign({}, CLIMATE, { programa: { hora: '05:40', activa: true } }))
  assert.ok(findLabel(env, 'to 23°') && findLabel(env, 'Scheduled for 6:00') && findLabel(env, 'Inside · 19 °C'))
  tap(env, 240, 180, 3)
  assert.deepEqual(actions(env)[0].params, { action: 'preparar', value: { season: 'winter', temp: 23 } })
  actions(env)[0].resolve({ ok: true })
  await settle()
  env.ctx.paintGroup('clima', heat(6).data)
  assert.ok(findLabel(env, '6°') && globalThis.__FALSOS.widgets.some((w) => w.props.VISIBLE !== false && /^23° at \d\d:\d\d$/.test(textOf(w) || '')))
  assert.equal(findLabel(env, 'Customize'), null)
  assert.ok(shown(/^g6-heat/).length)
  advance(240000)
  env.ctx.paintGroup('clima', heat(12).data)
  assert.ok(globalThis.__FALSOS.widgets.some((w) => w.props.VISIBLE !== false && /^23° at \d\d:\d\d$/.test(textOf(w) || '')))
  const buzzes = globalThis.__FALSOS.vibrations
  env.ctx.paintGroup('clima', heat(23).data)
  env.ctx.paintGroup('clima', heat(23.5).data)
  assert.equal(globalThis.__FALSOS.vibrations, buzzes + 1)
  assert.deepEqual(shown(/^g6-heat/), [], 'there: the glow goes off')
  tap(env, 240, 390, 3)
  assert.equal(actions(env)[1].params.action, 'preparar_parar')
})

const startFor = (ready) => addMinutes(ready, -minutesBefore(ready, 23, CLIMATE.clima.actual, 'winter', Date.now()))

test('Heat repeats the seats as they were last left', async () => {
  const env = await createEnv(480)
  const off = { asiento_conductor: 'Off', asiento_pasajero: 'Off', asiento_tras_izq: 'Off', asiento_tras_der: 'Off', volante: 'Off' }
  env.ctx.paintGroup('asientos', off)
  env.ctx.paintGroup('clima', CLIMATE)
  go(3)
  assert.ok(findLabel(env, 'with the seats'))
  openSeats(env)
  tap(env, 340, 140, 3)
  const seats = Object.assign({}, off, { asiento_pasajero: 'Heat 1' })
  assert.deepEqual(JSON.parse(globalThis.__FALSOS.map['xpeng.seats']), { winter: seats })
  assert.deepEqual(env.ctx.prepareValue(), { season: 'winter', temp: 23, seats })
  // the next time the app is opened
  const again = await createEnv(480, 'en', { cache: { 'xpeng.seats': JSON.stringify({ winter: seats }) } })
  go(3)
  again.ctx.paintGroup('clima', CLIMATE)
  assert.ok(findLabel(again, 'Passenger'))
  tap(again, 240, 180, 3)
  assert.deepEqual(actions(again)[0].params, { action: 'preparar', value: { season: 'winter', temp: 23, seats } })
})

test('at a time: a quarter more or less, starts by the degrees to go, and the same hour takes it away', async () => {
  for (const width of [480, 466]) {
    const env = await createEnv(width)
    env.ctx.paintGroup('clima', CLIMATE)
    openCustomize(env)
    tap(env, 162, 170, 3)
    advance(450)
    assert.ok(findLabel(env, '8:00') && findLabel(env, `The car starts at ${hourText(startFor('08:00'))}`))
    for (let n = 0; n < 8; n++) tap(env, 78, 192, 3) // as fast as the finger goes
    tap(env, 402, 192, 3)
    assert.ok(findLabel(env, '6:15'))
    tap(env, 240, 326, 3)
    assert.deepEqual(actions(env).map((a) => a.params), [{ action: 'programar', value: { start: startFor('06:15'), ready: '06:15' } }])
    actions(env)[0].resolve({ ok: true })
    await settle()
    advance(900)
    env.ctx.paintGroup('clima', Object.assign({}, CLIMATE, { programa: { hora: '05:55', activa: true, lista: '06:15' } }))
    assert.ok(findLabel(env, 'The car starts at 5:55'))
    assert.ok(findLabel(env, 'Remove') && !findLabel(env, 'Schedule'))
    tap(env, 240, 326, 3)
    assert.deepEqual(actions(env)[1].params, { action: 'programar_no', value: undefined })
  }
})

test('what is open lights up on the car picture, with everything else on', async () => {
  const env = await createEnv(480)
  const marks = () => shown(/open-/)
  env.ctx.paintGroup('principal', PRINCIPAL)
  assert.deepEqual(marks(), [])
  env.ctx.paintGroup('principal', Object.assign({}, PRINCIPAL, { modelo: 'g9', puertas: 'on', abiertas: ['conductor'], maletero_abierto: 'on', calentando: 'on', xguard: 'on', cargando: 'on' }))
  assert.deepEqual(marks().sort(), ['g9-open-lf.png', 'g9-open-trunk.png'])
  assert.deepEqual(shown(/^g9-(heat|plug)|^glow|^guard/).sort(), ['g9-heat-0.png', 'g9-plug-0.png', 'glow-heat.png', 'guard-back.png', 'guard-front.png'])
  assert.ok(findLabel(env, '2 open · '))
  env.ctx.paintGroup('principal', Object.assign({}, PRINCIPAL, { puertas: 'on', abiertas: ['tras_izq'] }))
  assert.deepEqual(marks(), [], 'that door is not in the picture')
  assert.ok(findLabel(env, 'Rear left door open'), 'but the text says it')
  const layers = ['open-hood', 'open-lf', 'open-rf', 'open-rr', 'open-trunk', 'open-windows', 'heat-0', 'heat-1', 'heat-2', 'cool-0', 'cool-1', 'cool-2', 'snow', 'plug-in', 'plug-end']
  for (let n = 0; n < 12; n++) layers.push(`plug-${n}`)
  for (const m of ['g6', 'g9', 'p7']) for (const p of layers) assert.ok(existsSync(`${ROOT}assets/common.r/${m}-${p}.png`), `${m}-${p}`)
})

test('a shortcut of the card opens the app on its screen, once and only if recent', async () => {
  for (const [at, screen] of [[0, 3], [-60000, 0]]) {
    const env = await createEnv(480, 'en', { cache: { 'xpeng.goto': JSON.stringify({ screen: 3, at: NOW.t + at }) } })
    assert.equal(env.ctx.state.screen, screen)
    assert.equal(globalThis.__FALSOS.map['xpeng.goto'], 'null')
  }
})

// ---- Speed: what is created and written -------------------------------------------

test('only the first screen is built at start; the rest come one by one, or on arrival', async () => {
  const env = await createEnv(480, 'en', { cold: true })
  const r = globalThis.__FALSOS
  assert.equal(env.ctx.screens.filter(Boolean).length, 1)
  assert.ok(r.widgets.length <= 30, `${r.widgets.length} widgets at start`)
  go(5) // sooner than the background work
  assert.ok(env.ctx.screens[5] && !env.ctx.screens[2])
  advance(300)
  assert.ok(!env.ctx.screens[2], 'nothing is built while swiping')
  advance(2500)
  assert.equal(env.ctx.screens.filter(Boolean).length, 6)
  const total = r.widgets.length
  advance(5000)
  go(1)
  assert.equal(r.widgets.length, total, 'nothing is ever created twice')
})

test('the same data again writes nothing on the screen; swiping through asks once', async () => {
  const env = await createEnv(480)
  env.ctx.paintGroup('principal', PRINCIPAL)
  let writes = 0
  for (const w of globalThis.__FALSOS.widgets) {
    const real = w.setProperty
    w.setProperty = (...a) => { writes++; real(...a) }
  }
  env.ctx.paintGroup('principal', Object.assign({}, PRINCIPAL))
  assert.equal(writes, 0)
  env.ctx.paintGroup('principal', Object.assign({}, PRINCIPAL, { autonomia: 300 }))
  assert.equal(writes, 1)
  const before = env.requests.length
  go(1); advance(100); go(2); advance(100); go(5); advance(600)
  assert.deepEqual(env.requests.slice(before).map((q) => q.params.group), ['avisos'])
})

// ---- My buttons --------------------------------------------------------------------

const MINE = [
  { name: 'Gate', icon: 'home', ask: true, options: [] },
  { name: 'Charge', icon: 'bolt', ask: true, options: ['work', '50'] },
  { name: 'Night', icon: 'star', ask: false, options: [] }
]
const WITH_MINE = { cache: { 'xpeng.principal': JSON.stringify(Object.assign({}, PRINCIPAL, { botones: MINE })) } }

test('my buttons have their screen and each one sends itself, asking first', async () => {
  for (const width of [480, 466]) {
    const env = await createEnv(width, 'en', WITH_MINE)
    assert.equal(globalThis.__FALSOS.scroll.options.count, 6)
    for (const w of globalThis.__FALSOS.widgets) if (w.type === 2) assert.ok(existsSync(`${ROOT}assets/common.r/${w.opts.src}`), w.opts.src)
    go(4)
    tap(env, 164, 164, 4)
    assert.equal(actions(env).length, 0, 'asks first')
    advance(600)
    tap(env, 240, 230, 4)
    assert.deepEqual(actions(env).map((q) => q.params), [{ action: 'boton', value: { n: 0, name: 'Gate', option: undefined } }])
    actions(env)[0].resolve({ ok: true })
    await drain(); await drain()
    assert.ok(findLabel(env, 'Gate'), 'the name comes back')
    advance(600)
    tap(env, 316, 164, 4) // with answers
    advance(600)
    tap(env, 308, 234, 4)
    assert.deepEqual(actions(env)[1].params.value, { n: 1, name: 'Charge', option: '50' })
    actions(env)[1].resolve({ ok: false, code: 'button' })
    await drain(); await drain()
    assert.ok(findLabel(env, 'That button changed. Open the app again'))
    advance(3500)
    tap(env, 240, 316, 4) // no question
    assert.equal(actions(env)[2].params.value.name, 'Night')
  }
})

test('with no buttons of your own, that screen says where to add them', async () => {
  const env = await createEnv(480)
  const where = findLabel(env, 'Add up to 4 of your own on the phone: Zepp app → My XPENG → settings → My buttons')
  assert.ok(where && where.opts.x === 4 * 480 + 60 && where.opts.text_style, 'on its screen, in several lines')
})

// ---- What the car answered ---------------------------------------------------------

const last = (env) => env.requests[env.requests.length - 1]
const settle = async () => { await drain(); await drain() }

test('the answer of the car: waiting, then done, refused with its reason, or silent', async () => {
  for (const file of ['index', 'find']) {
    for (const [answer, mode, text] of [
      [{ ok: true, state: 'done' }, 'one', 'Done by the car'],
      [{ ok: true, state: 'rejected', reply: 1 }, 'two', 'The car has no connection (a garage?). Nothing was done'],
      [{ ok: true, state: 'rejected', reply: 421 }, 'two', 'The car refused it (code 421)'],
      [{ ok: true, state: 'silent' }, 'two', 'Sent, but the car did not answer'],
      [null, 'two', 'Sent, but the car did not answer']
    ]) {
      const env = await createEnv(480, 'en', { file })
      if (file === 'index') env.ctx.paintGroup('principal', PRINCIPAL)
      tap(env, file === 'index' ? 240 : 180, file === 'index' ? 394 : 392)
      actions(env)[0].resolve({ ok: true, since: 7 })
      await settle()
      assert.ok(findLabel(env, 'Waiting for the car…'))
      assert.equal(globalThis.__FALSOS.vibrations, 0, 'nothing is certain yet')
      const q = env.requests.find((x) => x.method === 'RESPUESTA')
      assert.deepEqual(q.params, { since: 7 })
      if (answer) q.resolve(answer)
      else q.reject(new Error('no phone'))
      await settle()
      assert.ok(findLabel(env, text), text)
      assert.equal(findLabel(env, 'Waiting for the car…'), null)
      assert.equal(globalThis.__FALSOS.vibrations, 1)
      assert.equal(globalThis.__FALSOS.buzz, mode)
      assert.equal(actions(env).length, 1, 'never sent again')
    }
  }
})

test('while the car has not answered no other order is sent', async () => {
  const env = await createEnv(480)
  env.ctx.paintGroup('principal', PRINCIPAL)
  tap(env, 240, 394)
  actions(env)[0].resolve({ ok: true, since: 1 })
  await settle()
  advance(600)
  tap(env, 240, 394)
  await settle()
  assert.equal(actions(env).length, 1)
  assert.ok(findLabel(env, 'Waiting for the car…'), 'it says why')
  env.requests.find((x) => x.method === 'RESPUESTA').resolve({ ok: true, state: 'done' })
  await settle()
  advance(3000)
  tap(env, 240, 394)
  assert.equal(actions(env).length, 2)
  actions(env)[1].resolve({ ok: false, code: 'car', reply: 8 })
  await settle()
  assert.ok(findLabel(env, 'This car does not support it'))
  advance(4000)
  tap(env, 240, 394)
  assert.equal(actions(env).length, 3, 'free again')
})

test('an answer that arrives after closing the app, or from before the demo, changes nothing', async () => {
  const env = await createEnv(480)
  env.ctx.paintGroup('principal', PRINCIPAL)
  const before = env.requests.find((x) => x.method === 'ESTADO')
  env.ctx.startDemo()
  advance(400)
  await settle()
  const painted = env.ctx.data.principal
  before.resolve({ ok: true, group: 'principal', data: PRINCIPAL })
  await settle()
  assert.equal(env.ctx.data.principal, painted)
  env.ctx.demo = false
  env.ctx.send('xguard_on', null, null)
  env.ctx.closed = true
  const widgets = globalThis.__FALSOS.widgets.length
  actions(env)[0].resolve({ ok: true, since: 1 })
  await settle()
  assert.equal(globalThis.__FALSOS.widgets.length, widgets)
  assert.equal(globalThis.__FALSOS.vibrations, 0)
  assert.equal(env.requests.filter((x) => x.method === 'RESPUESTA').length, 0)
})

test('warnings: tires, maintenance and update first, then the messages; a tap shows all of it', async () => {
  const env = await createEnv(480)
  go(5)
  env.ctx.paintGroup('avisos', { ruedas: [2.4, 2.4, 2.8, 2.8], revision: 175, revision_km: 9000, actualizacion: null, mensajes: [] })
  assert.ok(findLabel(env, 'All good') && findLabel(env, '2.4 · 2.4   |   2.8 · 2.8') && findLabel(env, 'Maintenance: in 175 days'))
  assert.equal(tap(env, 240, 120, 5), false)
  env.ctx.paintGroup('avisos', { ruedas: [2.4, 1.9, 2.8, null], revision: 175, revision_km: 800, actualizacion: '5.13', mensajes: [] })
  assert.ok(findLabel(env, 'Front right tire low: 1.9 bar') && findLabel(env, 'Warnings (3)') && findLabel(env, '+2 more'))
  tap(env, 240, 200, 5)
  assert.ok(globalThis.__FALSOS.widgets.some((w) => !w.deleted && textOf(w) === 'Maintenance in 800 km\nCar update ready: 5.13'))
  advance(600)
  tap(env, 240, 300, 5)
  advance(600)
  const SENTRY = '10:26: Der Sentry-Modus hat ungewöhnliche Schwingungen an diesem Fahrzeug entdeckt: ABC***123. Das Video kann wiedergegeben werden.'
  env.ctx.paintGroup('avisos', { ruedas: [], revision: null, mensajes: [{ texto: SENTRY, hora: null }] })
  tap(env, 240, 120, 5)
  assert.equal(env.ctx.state.layer.kind, 'read')
  assert.ok(globalThis.__FALSOS.widgets.some((w) => !w.deleted && /^Sentry mode noticed/.test(textOf(w) || '')))
  advance(600)
  tap(env, 240, 300, 5)
  assert.equal(env.ctx.state.layer, null)
  assert.equal(actions(env).length, 0)
})

test('charging says when it ends, kW and A; idle, the last charge', async () => {
  const env = await createEnv(480)
  go(2)
  env.ctx.paintGroup('carga', ALL.carga)
  const end = new Date(NOW.t + 80 * 60000)
  assert.ok(findLabel(env, `Ready at ${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')} · 1 h 20 min`))
  assert.ok(findLabel(env, '7.2 kW · 31 A'))
  env.ctx.paintGroup('carga', Object.assign({}, ALL.carga, { cargando: 'off', enchufado: 'off', ultima_energia: 7.7, ultima_autonomia: 51 }))
  assert.ok(findLabel(env, 'Not plugged in') && findLabel(env, 'Last: 7.7 kWh · +51 km'))
})

test('the demonstration works without a phone and stores nothing', async () => {
  const env = await createEnv(480)
  await respond(env, 0, { ok: false, error: 'sin_configurar' })
  tap(env, 240, 360)
  const sent = env.requests.length
  for (let n = 0; n < 6; n++) { go(n); advance(1000); await settle() }
  go(0)
  advance(900)
  assert.ok(findLabel(env, '78%'))
  tap(env, 240, 394)
  tap(env, 240, 240)
  for (let n = 0; n < 4; n++) { advance(700); await settle() }
  assert.equal(env.requests.length, sent, 'nothing is asked or sent')
  assert.equal(globalThis.__FALSOS.map['xpeng.principal'], undefined)
})

test('new buttons restart the page once, only from a quiet first screen', async () => {
  const fresh = { ok: true, group: 'principal', data: Object.assign({}, PRINCIPAL, { botones: MINE }) }
  const quiet = await createEnv(480)
  await respond(quiet, 0, fresh)
  assert.equal(globalThis.__FALSOS.replaced, 1)
  const same = await createEnv(480, 'en', WITH_MINE)
  await respond(same, 0, fresh)
  assert.equal(globalThis.__FALSOS.replaced, undefined)
  const away = await createEnv(480)
  go(2)
  await respond(away, 0, fresh)
  assert.equal(globalThis.__FALSOS.replaced, undefined)
})

// ---- Languages ---------------------------------------------------------------------

// Spanish words that must never appear on an English build (whole words only,
// so "Climate" does not match "Clima")
const SPANISH_WORDS = [
  'Calentar', 'Parar', 'Cerrado', 'Abierto', 'Abiertas', 'Vigilando', 'Maletero', 'Ventanas',
  'Puerto', 'Buscar', 'Apagado', 'Nivel', 'Bajo', 'Medio', 'Alto', 'Cargando', 'Enchufado',
  'Quedan', 'Límite', 'Interior', 'batería', 'autonomía', 'datos', 'móvil', 'contraseña',
  'Dato', 'Máx', 'hace', 'Clima', 'carga', 'coche', 'Sin', 'encendido', 'apagado'
]

test('an English build shows no Spanish word anywhere', async () => {
  const env = await createEnv(480, 'en')
  // the settings layer (sin_configurar) paints its text too
  await respond(env, 0, { ok: false, error: 'sin_configurar' })
  assert.equal(env.ctx.state.layer.kind, 'settings')
  advance(30000)
  await respond(env, env.requests.length - 1, { ok: true, group: 'principal', data: PRINCIPAL })
  assert.equal(env.ctx.state.layer, null)
  // paint the other screens with data
  for (const g of Object.keys(ALL)) env.ctx.paintGroup(g, ALL[g])
  advance(500) // the guard after a layer closes
  // open the unlock confirmation (layer texts as well)
  tap(env, 130, 366)
  assert.equal(env.ctx.state.layer.kind, 'confirm')
  // every text widget, painted or initial, must be free of Spanish words
  const texts = globalThis.__FALSOS.widgets.filter((w) => w.type === 1 && !w.deleted).map((w) => textOf(w))
  assert.ok(texts.length > 30, 'there are texts to check')
  for (const word of SPANISH_WORDS) {
    const re = new RegExp(`\\b${word}\\b`)
    for (const text of texts) {
      assert.equal(re.test(text), false, `Spanish word "${word}" inside "${text}"`)
    }
  }
})

test('a Spanish build shows the Spanish labels and caches the language', async () => {
  const env = await createEnv(480, 'es')
  await respond(env, 0, { ok: true, group: 'principal', data: PRINCIPAL })
  assert.ok(findLabel(env, 'Calentar'), 'the heating button reads "Calentar"')
  assert.ok(findLabel(env, 'Cerrado'), 'the lock label is translated')
  // the language is cached for the quick card
  assert.equal(globalThis.__FALSOS.map['xpeng.lang'], 'es')
  // a Spanish confirm title also appears
  env.ctx.paintGroup('principal', Object.assign({}, PRINCIPAL, { cierre: 'locked' }))
  tap(env, 130, 366)
  assert.ok(findLabel(env, '¿Abrir el coche?'), 'the confirmation title is translated')
})

// With DUMP=path it saves the real widgets of every screen, season and
// language with made-up data, for tools/render-screens.mjs.
if (process.env.DUMP) {
  test('widget dump for the SVG renderer', async () => {
    const { writeFileSync } = await import('node:fs')
    // Fixed time and made-up data (never a real car)
    const CLOCK = new Date(2027, 0, 15, 10, 24).getTime()
    const ago = (min) => new Date(CLOCK - min * 60000).toISOString()
    const base = { bateria: 62, autonomia: 268, odometro: 12480, ultimo_dato: ago(4), cierre: 'locked', xguard: 'on', calentando: 'off' }
    const warm = (actual) => ({ clima: { estado: 'heat_cool', actual, objetivo: 23 }, desempanar_del: 'on', desempanar_tra: 'off', calentando: 'on' })
    const winter = {
      principal: Object.assign({}, base, { calentando: 'on', clima: { estado: 'heat_cool', actual: 14, objetivo: 23 }, cargando: 'on', enchufado: 'on', restante: 95, limite: 80 }),
      controles: { ventanas: 'closed', maletero: 'closed', puerto: 'closed' },
      clima: { clima: { estado: 'off', actual: 6, objetivo: 23 }, desempanar_del: 'on', desempanar_tra: 'off', calentando: 'off', programa: { hora: '05:35', activa: true, lista: '06:00' } },
      asientos: { asiento_conductor: 'Heat 3', asiento_pasajero: 'Heat 1', asiento_tras_izq: 'Off', asiento_tras_der: 'Off', volante: 'Medium' },
      carga: { bateria: 62, cargando: 'on', enchufado: 'on', potencia: 7.2, corriente: 32, restante: 95, limite: 80, puerto: 'open' },
      avisos: { ruedas: [2.4, 2.4, 2.8, 2.8], revision: 21, mensajes: [], actualizacion: null }
    }
    const summer = {
      principal: Object.assign({}, base, { cierre: 'unlocked', xguard: 'off', maletero_abierto: 'on', puertas: 'on', abiertas: ['conductor'], modelo: 'g6' }),
      controles: { ventanas: 'open', maletero: 'closed', puerto: 'closed' },
      clima: { clima: { estado: 'heat_cool', actual: 31, objetivo: 20 }, max_frio: 'on', calentando: 'on', programa: { hora: null, activa: false } },
      asientos: { ventila_conductor: 'Ventilation 3', ventila_pasajero: 'Off' },
      carga: winter.carga,
      avisos: winter.avisos
    }
    // new Date() is the fixed time too, so the clock agrees with the data
    const RealDate = Date
    globalThis.Date = class extends RealDate {
      constructor(...args) { super(...(args.length ? args : [NOW.t])) }
    }
    const out = []
    const save = (lang, name) => out.push({
      lang, name, width: 480,
      widgets: globalThis.__FALSOS.widgets.filter((w) => !w.deleted).map((w) => ({ type: w.type, o: Object.assign({}, w.opts), p: Object.assign({}, w.props) }))
    })
    for (const lang of ['en', 'es']) {
      for (const [season, data] of [['winter', winter], ['summer', summer]]) {
        TIMERS.clear() // those of earlier tests would all fire on the jump
        NOW.t = CLOCK - 1400 // createEnv advances 1.4 s
        const env = await createEnv(480, lang, { prefs: { season, guardOnLock: season === 'summer' } })
        Object.keys(data).forEach((g) => {
          if (g !== 'asientos') go(env.ctx.groups.indexOf(g))
          env.ctx.paintGroup(g, data[g])
        })
        go(0)
        save(lang, season)
        if (season === 'winter') {
          openCustomize(env)
          save(lang, 'customize')
          tap(env, 162, 170, 3)
          save(lang, 'hour')
          go(3)
          advance(450)
        } else env.ctx.paintGroup('clima', Object.assign({}, data.clima, { calentando: 'off', clima: { estado: 'off', actual: 31, objetivo: 20 } }))
        openSeats(env)
        save(lang, `seats-${season}`)
        go(0)
        if (season === 'winter') {
          go(3)
          env.ctx.paintGroup('clima', warm(6))
          advance(6 * 60000)
          env.ctx.paintGroup('clima', warm(14))
          save(lang, 'heating')
          for (const [name, d] of [['charge-plugged', { cargando: 'off' }], ['charge-end', { cargando: 'off', bateria: 80 }], ['charge-out', { cargando: 'off', enchufado: 'off' }]]) {
            go(2)
            env.ctx.paintGroup('carga', Object.assign({}, winter.carga, d))
            save(lang, name)
          }
          go(0)
          advance(500)
          tap(env, 130, 366)
          save(lang, 'confirm')
          go(2)
          env.ctx.paintGroup('carga', Object.assign({}, winter.carga, { cargando: 'off', opciones: [lang === 'es' ? 'trabajo' : 'work', '50', '75', '100'], preparando: 'off' }))
          advance(500)
          tap(env, RIGHT, DOWN, 2)
          save(lang, 'how-much')
        }
      }
      TIMERS.clear()
      NOW.t = CLOCK - 1400
      const es = lang === 'es'
      const mine = [[es ? 'Portón' : 'Gate', 'home'], [es ? 'Cargar' : 'Charge', 'bolt'], [es ? 'Noche' : 'Night', 'star'], [es ? 'Aviso' : 'Bell', 'bell']]
      await createEnv(480, lang, { cache: { 'xpeng.principal': JSON.stringify({ botones: mine.map(([name, icon]) => ({ name, icon, ask: true, options: [] })) }) } })
      save(lang, 'buttons')
      TIMERS.clear()
      NOW.t = CLOCK - 1400
      const env = await createEnv(480, lang, { file: 'find' })
      await respond(env, 0, { ok: true, group: 'posicion', data: { lat: 40, lon: -3, hora: ago(64) } })
      globalThis.__FALSOS.gps.move(39.9942, -3)
      globalThis.__FALSOS.compass.turn(322)
      save(lang, 'find')
    }
    writeFileSync(process.env.DUMP, JSON.stringify(out))
  })
}
