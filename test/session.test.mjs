// Tests for the Home Assistant session (lib/ha.js createSession), the REAL
// app-side service (app-side/index.js) and the REAL quick card
// (app-widget/index.js), with a fake HA server and in-memory storage.
import { register } from 'node:module'
import test from 'node:test'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'

register('./mocks/hooks.mjs', import.meta.url)

const { createSession } = await import('../lib/ha.js')
const { DEFAULT_SETTINGS } = await import('../lib/defaults.js')
const { COLORS } = await import('../lib/format.js')

const URL_HA = 'https://ha.ejemplo.eu'
const drain = () => new Promise((ok) => setImmediate(ok))

function deferred() {
  let resolve
  const promise = new Promise((ok) => (resolve = ok))
  return { promise, resolve }
}

// In-memory settings storage (like the phone settingsStorage)
function store(vals = {}) {
  const m = Object.assign({}, vals)
  return {
    getItem(k) {
      return k in m ? m[k] : null
    },
    setItem(k, v) {
      m[k] = String(v)
    },
    removeItem(k) {
      delete m[k]
    },
    map: m
  }
}

// Valid settings (no ha_token: the session provides the access token)
const CONFIG = { ha_url: URL_HA, vin: 'abc123', usuario: 'reloj' }

// Fake Home Assistant: login flow, tokens, revoke, /api/ and a few entities.
// 'buena' and 'otra' are accepted passwords; 'mala' is not; user 'mfa' asks
// for a second factor. broken = true makes every request fail (offline).
function fakeHa({ log = [], gates = {} } = {}) {
  const states = {
    'sensor.xpeng_abc123_battery': { state: '92', attributes: {} },
    'sensor.xpeng_abc123_range': { state: '349', attributes: {} },
    'sensor.xpeng_abc123_odometer': { state: '13290.6', attributes: {} },
    'sensor.xpeng_abc123_last_data_update': { state: new Date().toISOString(), attributes: {} },
    'lock.xpeng_abc123_door_lock': { state: 'locked', attributes: {} },
    'switch.xpeng_abc123_x_guard': { state: 'off', attributes: {} },
    'climate.xpeng_abc123_climate': { state: 'off', attributes: { current_temperature: 19, temperature: 20 } }
  }
  const fn = async (req) => {
    if (fn.broken) throw new Error('the network is gone')
    log.push({ url: req.url, method: req.method, body: req.body, auth: req.headers && req.headers.Authorization })
    if (!req.url.startsWith(URL_HA)) throw new Error('unexpected address ' + req.url)
    const path = req.url.slice(URL_HA.length)

    if (path === '/auth/login_flow') return { status: 200, body: JSON.stringify({ flow_id: 'abc123' }) }
    if (path === '/auth/login_flow/abc123') {
      if (gates.login) await gates.login.promise
      const b = JSON.parse(req.body)
      if (b.username === 'mfa') return { status: 200, body: JSON.stringify({ type: 'mfa', step_id: 'mfa' }) }
      if (b.username !== 'reloj' || (b.password !== 'buena' && b.password !== 'otra')) {
        return { status: 200, body: JSON.stringify({ type: 'form', step_id: null }) }
      }
      const code = b.password === 'buena' ? 'CODE123' : 'CODE456'
      return { status: 200, body: JSON.stringify({ type: 'create_entry', result: code }) }
    }
    if (path === '/auth/token') {
      const form = new URLSearchParams(req.body)
      if (form.get('grant_type') === 'authorization_code') {
        if (form.get('code') === 'CODE123') {
          return { status: 200, body: JSON.stringify({ refresh_token: 'REF1', access_token: 'ACC1', expires_in: 1800 }) }
        }
        if (form.get('code') === 'CODE456') {
          return { status: 200, body: JSON.stringify({ refresh_token: 'REF2', access_token: 'ACC3', expires_in: 1800 }) }
        }
        return { status: 400, body: '{}' }
      }
      if (form.get('refresh_token') === 'REF1') {
        return { status: 200, body: JSON.stringify({ access_token: 'ACC2', expires_in: 1800 }) }
      }
      return { status: 400, body: '{}' }
    }
    if (path === '/auth/revoke') {
      const form = new URLSearchParams(req.body)
      return { status: form.get('token') === 'REF1' || form.get('token') === 'REF2' ? 200 : 400, body: '{}' }
    }
    if (path === '/api/') return { status: 200, body: JSON.stringify({ message: 'API running.' }) }
    if (path.startsWith('/api/states/')) {
      const s = states[path.slice('/api/states/'.length)]
      return s ? { status: 200, body: JSON.stringify(s) } : { status: 404, body: '{}' }
    }
    if (path.startsWith('/api/services/')) return { status: 200, body: '{}' }
    return { status: 404, body: '{}' }
  }
  fn.broken = false
  return fn
}

const tokenCalls = (log) => log.filter((x) => x.url.endsWith('/auth/token')).length

// ---- createSession ----------------------------------------------------------------

test('login keeps only the grant, wipes the password and reuses the token', async () => {
  const log = []
  const ha = fakeHa({ log })
  const st = store(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  const clock = { t: 1000 }
  const s = createSession({ fetchImpl: ha, storage: st, now: () => clock.t })

  const r = await s.settings()
  assert.equal(r.error, undefined)
  assert.equal(r.settings.ha_token, 'ACC1')
  assert.equal(r.settings.ha_url, URL_HA)
  assert.equal(st.map.resultado_prueba, 'msg_connected')
  assert.equal(st.map.clave_nueva, '', 'the password is used once and wiped')
  // only the refresh grant is stored, tied to the address that issued it
  assert.deepEqual(JSON.parse(st.map.sesion), { url: URL_HA, refresh: 'REF1' })

  // A second call reuses the token in memory: no new /auth/token
  const calls = tokenCalls(log)
  const r2 = await s.settings()
  assert.equal(r2.settings.ha_token, 'ACC1')
  assert.equal(tokenCalls(log), calls)
})

test('a user field never touched logs in with its default', async () => {
  const before = DEFAULT_SETTINGS.usuario
  DEFAULT_SETTINGS.usuario = 'reloj'
  try {
    const st = store({ ha_url: URL_HA, vin: 'abc123', clave_nueva: 'buena' })
    const r = await createSession({ fetchImpl: fakeHa(), storage: st }).settings()
    assert.equal(r.error, undefined)
    assert.equal(st.map.resultado_prueba, 'msg_connected')
  } finally {
    DEFAULT_SETTINGS.usuario = before
  }
})

test('wrong password: err_bad_credentials, wiped and never retried', async () => {
  const log = []
  const st = store(Object.assign({}, CONFIG, { clave_nueva: 'mala' }))
  const s = createSession({ fetchImpl: fakeHa({ log }), storage: st })
  const r = await s.settings()
  assert.deepEqual(r, { error: 'token' })
  assert.equal(st.map.resultado_prueba, 'err_bad_credentials')
  assert.equal(st.map.clave_nueva, '', 'a rejected password is wiped')
  assert.equal(st.map.sesion, undefined, 'nothing was stored')
})

test('a user with MFA is rejected with a clear code', async () => {
  const st = store({ ha_url: URL_HA, vin: 'abc123', usuario: 'mfa', clave_nueva: 'buena' })
  const s = createSession({ fetchImpl: fakeHa(), storage: st })
  const r = await s.settings()
  assert.deepEqual(r, { error: 'token' })
  assert.equal(st.map.resultado_prueba, 'err_mfa')
  assert.equal(st.map.clave_nueva, '')
})

test('no response: err_no_response and the password stays (it may be the network)', async () => {
  const ha = fakeHa()
  ha.broken = true
  const st = store(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  const s = createSession({ fetchImpl: ha, storage: st })
  const r = await s.settings()
  assert.deepEqual(r, { error: 'red' })
  assert.equal(st.map.resultado_prueba, 'err_no_response')
  assert.equal(st.map.clave_nueva, 'buena', 'a network failure never wipes the password')
  assert.equal(st.map.sesion, undefined)
})

test('the stored grant is tied to the address: another URL means sin_configurar', async () => {
  const log = []
  const st = store(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  const s = createSession({ fetchImpl: fakeHa({ log }), storage: st })
  await s.settings()
  st.setItem('ha_url', 'https://otro.ejemplo.eu')
  const r = await s.settings()
  assert.deepEqual(r, { error: 'sin_configurar' })
  assert.equal(log.length, 3, 'no extra request for another address')
})

test('the access token renews when it expires (refresh grant)', async () => {
  const log = []
  const st = store(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  const clock = { t: 1000 }
  const s = createSession({ fetchImpl: fakeHa({ log }), storage: st, now: () => clock.t })
  await s.settings()
  // 30 minutes minus the 1 minute margin: the token is expired
  clock.t = 1000 + (1800 - 60) * 1000 + 1
  const r = await s.settings()
  assert.equal(r.settings.ha_token, 'ACC2')
  const grants = log.filter((x) => x.url.endsWith('/auth/token'))
  assert.equal(grants.length, 2)
  assert.ok(String(grants[1].body).includes('grant_type=refresh_token'))
  // and the new one is reused
  const r2 = await s.settings()
  assert.equal(r2.settings.ha_token, 'ACC2')
  assert.equal(tokenCalls(log), 2)
})

test('a password typed while another login runs is kept and used', async () => {
  const gates = { login: deferred() }
  const log = []
  const st = store(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  const s = createSession({ fetchImpl: fakeHa({ log, gates }), storage: st })
  const first = s.settings()
  await drain()
  await drain()
  st.setItem('clave_nueva', 'otra') // typed while the first login was running
  gates.login.resolve()
  const r1 = await first
  assert.equal(r1.settings.ha_token, 'ACC1')
  assert.equal(st.map.clave_nueva, 'otra', 'the newer password survives the old login')

  const r2 = await s.settings()
  assert.equal(r2.settings.ha_token, 'ACC3')
  assert.deepEqual(JSON.parse(st.map.sesion), { url: URL_HA, refresh: 'REF2' })
  assert.equal(st.map.clave_nueva, '')
  assert.equal(st.map.resultado_prueba, 'msg_connected')
})

test('logout revokes the grant in Home Assistant and wipes the phone', async () => {
  const log = []
  const st = store(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  const s = createSession({ fetchImpl: fakeHa({ log }), storage: st })
  await s.settings()
  await s.logout()
  const revoke = log.find((x) => x.url.endsWith('/auth/revoke'))
  assert.ok(revoke, 'the grant is revoked')
  assert.equal(String(revoke.body), 'token=REF1')
  assert.equal(st.map.sesion, '')
  assert.equal(st.map.clave_nueva, '')
  assert.equal(st.map.resultado_prueba, 'msg_disconnected')
  // nothing is left: the next call is sin_configurar
  assert.deepEqual(await s.settings(), { error: 'sin_configurar' })
})

test('logout without network: partial disconnection (the grant must be revoked by hand)', async () => {
  const ha = fakeHa()
  const st = store(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  const s = createSession({ fetchImpl: ha, storage: st })
  await s.settings()
  ha.broken = true
  await s.logout()
  assert.equal(st.map.sesion, '')
  assert.equal(st.map.resultado_prueba, 'msg_disconnected_partial')
})

test('fresh install (everything empty): sin_configurar and not a single request', async () => {
  const log = []
  const ha = fakeHa({ log })
  const r = await createSession({ fetchImpl: ha, storage: store() }).settings()
  assert.deepEqual(r, { error: 'sin_configurar' })
  // even with a password already typed: no address, no request
  const st2 = store({ clave_nueva: 'buena', usuario: 'reloj' })
  const r2 = await createSession({ fetchImpl: ha, storage: st2 }).settings()
  assert.deepEqual(r2, { error: 'sin_configurar' })
  // an empty user also blocks everything, even with address, car ID and password
  const st3 = store(Object.assign({}, CONFIG, { clave_nueva: 'buena', usuario: '' }))
  const r3 = await createSession({ fetchImpl: ha, storage: st3 }).settings()
  assert.deepEqual(r3, { error: 'sin_configurar' })
  assert.equal(log.length, 0, 'not a single request went out')
})

test('two settings() at the same time share one login', async () => {
  const log = []
  const st = store(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  const s = createSession({ fetchImpl: fakeHa({ log }), storage: st })
  const [r1, r2] = await Promise.all([s.settings(), s.settings()])
  assert.equal(r1.settings.ha_token, 'ACC1')
  assert.equal(r2.settings.ha_token, 'ACC1')
  assert.equal(tokenCalls(log), 1)
})

test('a rejected refresh grant gives a token error (the password must be typed again)', async () => {
  const st = store(Object.assign({}, CONFIG))
  st.setItem('sesion', JSON.stringify({ url: URL_HA, refresh: 'REF_VIEJO' }))
  const s = createSession({ fetchImpl: fakeHa(), storage: st })
  assert.deepEqual(await s.settings(), { error: 'token' })
})

// ---- the REAL app-side service ------------------------------------------------------

let sideCount = 0
async function sideEnv(vals) {
  globalThis.__FALSOS = { width: 480, widgets: [], scroll: null, gesture: null, vibrations: 0, map: {}, lang: 'en' }
  const log = []
  const ha = fakeHa({ log })
  globalThis.fetch = ha
  const settingsStorage = store(vals)
  // The real runtime only has settings.settingsStorage, never a bare global
  globalThis.settings = { settingsStorage }
  let cfg = null
  globalThis.AppSideService = (c) => {
    cfg = c
  }
  sideCount += 1
  await import(`../app-side/index.js?n=${sideCount}`)
  const ask = (method, params) => new Promise((resolve) => cfg.onRequest({ method, params }, (nul, r) => resolve(r)))
  const change = (key, newValue) => cfg.onSettingsChange({ key, newValue })
  return { ask, change, ha, log, settingsStorage }
}

test('app-side ESTADO: logs in and reads the group with the access token', async () => {
  const env = await sideEnv(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  const r = await env.ask('ESTADO', { group: 'principal' })
  assert.equal(r.ok, true)
  assert.equal(r.group, 'principal')
  assert.equal(r.data.bateria, 92)
  assert.equal(r.data.autonomia, 349)
  assert.equal(r.data.cierre, 'locked')
  assert.equal(r.data.calentando, 'off') // no heating script: read from the climate
  const states = env.log.filter((x) => x.url.includes('/api/states/'))
  assert.ok(states.length >= 7, 'one request per entity')
  for (const x of states) assert.equal(x.auth, 'Bearer ACC1')
})

test('app-side: keeps what the watch had chosen, and from then on the phone wins', async () => {
  const env = await sideEnv(Object.assign({}, CONFIG, { clave_nueva: 'buena', temp_verano: '19' }))
  const MINE = { season: 'summer', tWinter: 24, tSummer: 21, guardOnLock: true }
  const first = await env.ask('ESTADO', { group: 'principal', prefs: MINE })
  assert.deepEqual(first.data.prefs, Object.assign({}, MINE, { tSummer: 19 }))
  env.settingsStorage.setItem('temporada', 'winter')
  env.settingsStorage.setItem('guard_al_cerrar', '0')
  const then = await env.ask('ESTADO', { group: 'principal', prefs: MINE })
  assert.deepEqual(then.data.prefs, { season: 'winter', tWinter: 24, tSummer: 19, guardOnLock: false })
})

test('app-side ACCION: one POST with the token, answered with a code only', async () => {
  const env = await sideEnv(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  const r = await env.ask('ACCION', { action: 'abrir', value: null })
  assert.deepEqual(r, { ok: true })
  const posts = env.log.filter((x) => x.method === 'POST' && x.url.endsWith('/api/services/lock/unlock'))
  assert.equal(posts.length, 1)
  assert.equal(posts[0].auth, 'Bearer ACC1')
  assert.equal(JSON.parse(posts[0].body).entity_id, 'lock.xpeng_abc123_door_lock')
})

test('app-side rejects unknown methods and never touches the network', async () => {
  const env = await sideEnv(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  await env.ask('ESTADO', { group: 'principal' })
  const n = env.log.length
  const r = await env.ask('OTRO', {})
  assert.deepEqual(r, { ok: false, error: 'unknown_method' })
  assert.equal(env.log.length, n)
})

test('app-side with nothing configured: sin_configurar, not a single request', async () => {
  const env = await sideEnv({})
  const r = await env.ask('ESTADO', { group: 'principal' })
  assert.deepEqual(r, { ok: false, error: 'sin_configurar' })
  assert.equal(env.log.length, 0)
})

test('settings "probar": connection test with the token, result stored as a code', async () => {
  const env = await sideEnv(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  await env.change('probar', '1')
  assert.equal(env.settingsStorage.map.resultado_prueba, 'msg_connection_ok')
  const api = env.log.filter((x) => x.url.endsWith('/api/'))
  assert.equal(api.length, 1)
  assert.equal(api[0].auth, 'Bearer ACC1')
  assert.equal(api[0].method, 'GET')
})

test('settings "salir": revokes the grant and wipes the phone', async () => {
  const env = await sideEnv(Object.assign({}, CONFIG, { clave_nueva: 'buena' }))
  await env.ask('ESTADO', { group: 'principal' }) // logs in
  await env.change('salir', '1')
  assert.ok(env.log.some((x) => x.url.endsWith('/auth/revoke')))
  assert.equal(env.settingsStorage.map.sesion, '')
  assert.equal(env.settingsStorage.map.resultado_prueba, 'msg_disconnected')
})

// ---- the REAL quick card ---------------------------------------------------------

let widgetCount = 0
async function widgetEnv(mapVals) {
  globalThis.__FALSOS = {
    width: 480,
    widgets: [],
    scroll: null,
    gesture: null,
    vibrations: 0,
    map: Object.assign({}, mapVals),
    lang: 'en'
  }
  let cfg = null
  globalThis.AppWidget = (c) => {
    cfg = c
  }
  widgetCount += 1
  await import(`../app-widget/index.js?n=${widgetCount}`)
  cfg.build()
  return globalThis.__FALSOS
}

const textOf = (w) => (w.props.TEXT !== undefined ? w.props.TEXT : w.opts.text)
const texts = (r) => r.widgets.filter((w) => w.type === 1 && !w.deleted).map((w) => textOf(w))
const findText = (r, re) => r.widgets.find((w) => w.type === 1 && !w.deleted && re.test(textOf(w)))

test('quick card: cached data in English, one button, everything else disabled', async () => {
  const r = await widgetEnv({
    'xpeng.principal': JSON.stringify({ bateria: 92, autonomia: 349, cierre: 'locked', ultimo_dato: new Date().toISOString() })
  })
  const all = texts(r)
  assert.ok(all.includes('92%'))
  assert.ok(all.includes('349 km'))
  assert.ok(all.includes('Locked'))
  assert.ok(!all.some((text) => /ago/.test(text)), 'recent data: no notice')

  // The card and its three shortcuts only open the app, each on its screen
  const enabled = r.widgets.filter((w) => !w.deleted && w.enabled)
  assert.deepEqual(enabled.map((w) => w.type), [4, 4, 4, 4])
  enabled.forEach((w, n) => {
    w.opts.click_func()
    assert.deepEqual(r.push, { url: 'page/index' })
    assert.equal(JSON.parse(r.map['xpeng.goto']).screen, [0, 0, 3, 2][n])
  })

  // Card height requested and everything fits inside it
  assert.equal(r.cardHeight, 280)
  // x counts from the edge of the screen: the card is centered in it
  const size = { x: 36, w: 444, h: 280 }
  for (const w of r.widgets) assert.ok(w.opts.x >= size.x, `out of the card on the left: ${w.opts.x}`)
  for (const w of r.widgets) {
    if (w.deleted) continue
    assert.ok(w.opts.x + w.opts.w <= size.w + 1, `x out of the card: ${w.opts.x}+${w.opts.w}`)
    assert.ok(w.opts.y + w.opts.h <= size.h + 1, `y out of the card: ${w.opts.y}+${w.opts.h}`)
  }
})

test('quick card without data: placeholders, never a made-up value', async () => {
  const r = await widgetEnv({})
  const all = texts(r)
  assert.ok(all.includes('--%'))
  assert.ok(!all.some((text) => /\d/.test(text)))
  assert.ok(all.includes('Tap to open the app'))
})

test('quick card in Spanish with old data: "Dato de hace N h" in orange', async () => {
  const r = await widgetEnv({
    'xpeng.lang': 'es',
    'xpeng.principal': JSON.stringify({
      bateria: 10,
      autonomia: 80,
      cierre: 'locked',
      ultimo_dato: new Date(Date.now() - 5 * 3600000).toISOString()
    })
  })
  const all = texts(r)
  assert.ok(all.includes('Cerrado'))
  assert.equal(findText(r, /km$/), undefined, 'its place is taken by the age of the data')
  const data = findText(r, /^hace \d+ h$/)
  assert.ok(data)
  assert.equal(data.opts.color, COLORS.ORANGE, 'old data is orange')
})

// With VOLCAR_TARJETA=path it saves the card widgets to draw it (see tools/)
if (process.env.VOLCAR_TARJETA) {
  test('widget dump for drawing', async () => {
    const time = new Date(2027, 0, 15, 10, 20)
    const RealNow = Date.now
    Date.now = () => time.getTime() + 240000
    const base = { bateria: 78, autonomia: 342, cierre: 'locked', xguard: 'on', limite: 80, ultimo_dato: time.toISOString() }
    const cases = {
      normal: base,
      busy: Object.assign({}, base, { bateria: 62, autonomia: 268, xguard: 'off', cargando: 'on', enchufado: 'on', restante: 99, calentando: 'on' }),
      open: Object.assign({}, base, { xguard: 'off', cierre: 'unlocked', maletero_abierto: 'on' })
    }
    const out = []
    for (const lang of ['en', 'es']) {
      for (const name of Object.keys(cases)) {
        const r = await widgetEnv({ 'xpeng.lang': lang, 'xpeng.principal': JSON.stringify(cases[name]) })
        out.push({ lang, name, width: r.width, widgets: r.widgets.filter((w) => !w.deleted).map((w) => ({ type: w.type, o: w.opts, p: w.props })) })
      }
    }
    Date.now = RealNow
    writeFileSync(process.env.VOLCAR_TARJETA, JSON.stringify(out, null, 1))
  })
}
