// Tests for the side-service logic (lib/ha.js) with a fake fetch.
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  normalizeSettings,
  validateSettings,
  readSettings,
  settingsReady,
  groupIds,
  readGroup,
  summarize,
  translateAction,
  runAction, sendOrder, waitAnswer,
  testConnection,
  createSession,
  mapLimit,
  ACTIONS,
  SEAT_LEVELS,
  WHEEL_LEVELS,
  VENT_LEVELS
} from '../lib/ha.js'

const SETTINGS = normalizeSettings({
  ha_url: 'https://ha.home.example/',
  ha_token: 'SECRET_TOKEN',
  usuario: 'watch',
  vin: '123456',
  script_calentar: 'script.car_heat',
  script_parar: 'script.car_heat_stop'
})
// No stop script: "Stop" turns the heat script off
const NO_STOP = normalizeSettings({
  ha_url: 'https://ha.home.example',
  ha_token: 'SECRET_TOKEN',
  usuario: 'watch',
  vin: '123456',
  script_calentar: 'script.car_heat',
  script_parar: ''
})
// No heat script at all: heating drives the car climate directly
const NO_SCRIPT = normalizeSettings({
  ha_url: 'https://ha.home.example',
  ha_token: 'SECRET_TOKEN',
  usuario: 'watch',
  vin: '123456',
  script_calentar: '',
  script_parar: ''
})

// With a charging script the watch asks how much to charge
const CHARGE = Object.assign({}, SETTINGS, {
  script_cargar: 'script.car_charge', script_cargar_parar: 'script.car_charge_stop', cargar_opciones: 'work,40,75,100', modelo: 'g9'
})

// fake fetch: records every request and answers through a function
function fakeFetch(responder) {
  const log = []
  const f = async (opts) => {
    log.push(opts)
    return responder(opts, log.length)
  }
  f.log = log
  return f
}

const haState = (state, attributes) => ({ status: 200, body: JSON.stringify({ entity_id: 'x', state, attributes: attributes || {} }) })

// ---- Validation -----------------------------------------------------------------

test('the URL is cleaned and validated (https:// and no trailing slash)', () => {
  const a = normalizeSettings({ ha_url: ' https://ha.home.example/ ', ha_token: 't', usuario: ' u ', vin: ' AB123 ' })
  assert.equal(a.ha_url, 'https://ha.home.example')
  assert.equal(a.usuario, 'u')
  assert.equal(a.vin, 'ab123')
  assert.equal(validateSettings(a).ok, true)
  // an empty user blocks EVERYTHING: nothing is sent without it
  const noUser = validateSettings(Object.assign({}, a, { usuario: '' }))
  assert.equal(noUser.ok, false)
  assert.equal(noUser.errors.usuario, 'err_user')
  const badHttps = validateSettings(normalizeSettings({ ha_url: 'http://insecure', ha_token: 't', usuario: 'u', vin: 'v' }))
  assert.equal(badHttps.errors.ha_url, 'err_url_https')
  const noToken = validateSettings(normalizeSettings({ ha_url: 'https://x', usuario: 'u', vin: 'v' }))
  assert.equal(noToken.errors.ha_token, 'err_token_missing')
})

test('fresh defaults: everything empty, nothing ready', () => {
  const a = normalizeSettings({})
  assert.deepEqual(a, { ha_url: '', ha_token: '', usuario: '', vin: '', script_calentar: '', script_parar: '', script_enfriar: '', script_enfriar_parar: '', script_cargar: '', script_cargar_parar: '', cargar_opciones: '', modelo: 'auto', botones: [] })
  assert.equal(readSettings({ getItem: () => null }).ha_url, '')
  // not ready -> the app reports 'sin_configurar' and sends nothing
  assert.equal(settingsReady(a), false)
  assert.equal(validateSettings(a).errors.ha_url, 'err_url_empty')
  assert.equal(validateSettings(a).errors.vin, 'err_vin_empty')
  assert.equal(validateSettings(a).errors.usuario, 'err_user')
})

test('empty car ID gets the entity-name explanation code', () => {
  const e = validateSettings(normalizeSettings({ ha_url: 'https://x', ha_token: 't', usuario: 'u', vin: '' })).errors
  assert.equal(e.vin, 'err_vin_empty')
  const bad = validateSettings(normalizeSettings({ ha_url: 'https://x', ha_token: 't', usuario: 'u', vin: 'AB-1' })).errors
  assert.equal(bad.vin, 'err_vin_form')
  assert.equal(bad.usuario, undefined)
})

test('scripts accept their exact form, or empty (both are optional)', () => {
  assert.equal(validateSettings(SETTINGS).ok, true)
  // no heat script: heating uses the car climate
  assert.equal(validateSettings(NO_SCRIPT).ok, true)
  // wrong domain
  const badScript = validateSettings(normalizeSettings({ ha_url: 'https://x', ha_token: 't', usuario: 'u', vin: 'v', script_calentar: 'light.kitchen' }))
  assert.equal(badScript.ok, false)
  assert.equal(badScript.errors.script_calentar, 'err_script')
  const badStop = validateSettings(normalizeSettings({ ha_url: 'https://x', ha_token: 't', usuario: 'u', vin: 'v', script_parar: 'switch.off' }))
  assert.equal(badStop.errors.script_parar, 'err_script')
  assert.equal(settingsReady(NO_STOP), true)
  assert.equal(settingsReady(normalizeSettings({})), false)
})

test('readSettings: absent keys stay empty, written empty values are kept', () => {
  const fresh = readSettings({ getItem: () => null })
  assert.equal(fresh.script_calentar, '')
  assert.equal(fresh.script_parar, '')
  assert.equal(fresh.usuario, '')
  const storage = {
    getItem: (k) =>
      k === 'ha_url'
        ? 'https://x'
        : k === 'ha_token'
          ? 't'
          : k === 'usuario'
            ? 'u'
            : k === 'vin'
              ? '123456'
              : k === 'script_calentar'
                ? 'script.car_heat'
                : k === 'script_parar'
                  ? ''
                  : null
  }
  const a = readSettings(storage)
  assert.equal(a.script_parar, '')
  assert.equal(settingsReady(a), true)
  // and then "Stop" turns the heat script off
  assert.deepEqual(translateAction('preparar_parar', { season: 'winter' }, a), [CALL('script', 'turn_off', { entity_id: 'script.car_heat' })])
})

// ---- Entities per group ----------------------------------------------------------

test('groupIds: VIN inside the entity_id, heat script in main and climate', () => {
  const ids = (g) => groupIds(g, SETTINGS).map((x) => x.id)
  assert.deepEqual(ids('principal'), [
    'sensor.xpeng_123456_battery',
    'sensor.xpeng_123456_range',
    'sensor.xpeng_123456_odometer',
    'sensor.xpeng_123456_last_data_update',
    'lock.xpeng_123456_door_lock',
    'switch.xpeng_123456_x_guard',
    'script.car_heat',
    'climate.xpeng_123456_climate',
    'binary_sensor.xpeng_123456_bonnet',
    'binary_sensor.xpeng_123456_trunk',
    'binary_sensor.xpeng_123456_doors',
    'binary_sensor.xpeng_123456_windows',
    'binary_sensor.xpeng_123456_charging',
    'binary_sensor.xpeng_123456_plugged_in',
    'sensor.xpeng_123456_charge_time_remaining',
    'number.xpeng_123456_charge_limit',
    'sensor.xpeng_123456_vehicle_identity' // model: automatic
  ])
  assert.equal(groupIds('principal', Object.assign({}, SETTINGS, { modelo: 'g9' })).length, 16)
  assert.deepEqual(ids('controles'), ['cover.xpeng_123456_windows', 'cover.xpeng_123456_trunk', 'cover.xpeng_123456_charge_port'])
  assert.ok(ids('clima').includes('script.car_heat'))
  assert.ok(ids('asientos').includes('select.xpeng_123456_steering_wheel_heating'))
  assert.ok(ids('carga').includes('number.xpeng_123456_charge_limit'))
})

test('groupIds without a heat script: heating reads the car climate', () => {
  const ids = (g) => groupIds(g, NO_SCRIPT).map((x) => x.id)
  assert.ok(ids('principal').includes('climate.xpeng_123456_climate'))
  assert.ok(!ids('principal').includes('script.car_heat'))
  assert.ok(ids('clima').includes('climate.xpeng_123456_climate'))
})

// ---- Exact POST bodies -----------------------------------------------------------

const CALL = (domain, service, body) => ({ domain, service, body })

const VALID = {
  programar: { start: '05:40' },
  asiento: { plaza: 'conductor', nivel: 'Off' },
  ventilar: { plaza: 'conductor', nivel: 'Off' },
  volante: { nivel: 'Off' },
  preparar: { season: 'winter', temp: 23 },
  preparar_parar: { season: 'winter' },
  limite: 80,
  boton: { n: 0, name: 'Gate' }
}

test('closed list: only known actions are translated', () => {
  for (const a of ACTIONS) assert.doesNotThrow(() => translateAction(a, a === 'cargar' ? '75' : VALID[a] || null, Object.assign({}, CHARGE, { botones: [{ name: 'Gate', call: 'script.gate', options: '', icon: 'home', ask: true }] }), { id: '7', hora: '05:40', activa: true }), a)
  for (const a of ['abrir_coche', 'calentar', 'buscar', 'max_calor_si', 'constructor']) {
    assert.throws(() => translateAction(a, null, SETTINGS), /accion_desconocida/)
  }
})

test('lock and unlock use lock.lock / lock.unlock of door_lock', () => {
  assert.deepEqual(translateAction('cerrar', null, SETTINGS), [CALL('lock', 'lock', { entity_id: 'lock.xpeng_123456_door_lock' })])
  assert.deepEqual(translateAction('abrir', null, SETTINGS), [CALL('lock', 'unlock', { entity_id: 'lock.xpeng_123456_door_lock' })])
})

test('windows: opening only vents (open_cover), closing uses close_cover', () => {
  assert.deepEqual(translateAction('ventanas_ventilar', null, SETTINGS), [CALL('cover', 'open_cover', { entity_id: 'cover.xpeng_123456_windows' })])
  assert.deepEqual(translateAction('ventanas_cerrar', null, SETTINGS), [CALL('cover', 'close_cover', { entity_id: 'cover.xpeng_123456_windows' })])
})

test('trunk and charge port: open/close_cover on their cover', () => {
  assert.deepEqual(translateAction('maletero_abrir', null, SETTINGS), [CALL('cover', 'open_cover', { entity_id: 'cover.xpeng_123456_trunk' })])
  assert.deepEqual(translateAction('maletero_cerrar', null, SETTINGS), [CALL('cover', 'close_cover', { entity_id: 'cover.xpeng_123456_trunk' })])
  assert.deepEqual(translateAction('puerto_abrir', null, SETTINGS), [CALL('cover', 'open_cover', { entity_id: 'cover.xpeng_123456_charge_port' })])
  assert.deepEqual(translateAction('puerto_cerrar', null, SETTINGS), [CALL('cover', 'close_cover', { entity_id: 'cover.xpeng_123456_charge_port' })])
})

test('lights and horn are separate orders', () => {
  assert.deepEqual(translateAction('luces', null, SETTINGS), [CALL('button', 'press', { entity_id: 'button.xpeng_123456_flash_lights' })])
  assert.deepEqual(translateAction('claxon', null, SETTINGS), [CALL('button', 'press', { entity_id: 'button.xpeng_123456_honk_horn' })])
})

const WITH_COOL = Object.assign({}, SETTINGS, { script_enfriar: 'script.car_cool', script_enfriar_parar: '' })

test('prepare with a script: the one of the season, with the temperature', () => {
  assert.deepEqual(translateAction('preparar', { season: 'winter', temp: 23 }, WITH_COOL), [
    CALL('script', 'turn_on', { entity_id: 'script.car_heat', variables: { temperature: 23 } })
  ])
  assert.deepEqual(translateAction('preparar', { season: 'summer', temp: 99 }, WITH_COOL), [
    CALL('script', 'turn_on', { entity_id: 'script.car_cool', variables: { temperature: 32.5 } })
  ])
  assert.deepEqual(translateAction('preparar_parar', { season: 'winter' }, WITH_COOL), [CALL('script', 'turn_on', { entity_id: 'script.car_heat_stop' })])
  // no stop script: script.turn_off of the one that runs
  assert.deepEqual(translateAction('preparar_parar', { season: 'summer' }, WITH_COOL), [CALL('script', 'turn_off', { entity_id: 'script.car_cool' })])
})

test('prepare without a script: climate, temperature and driver seat, in that order', () => {
  const climate = 'climate.xpeng_123456_climate'
  assert.deepEqual(translateAction('preparar', { season: 'winter', temp: 23 }, NO_SCRIPT), [
    CALL('climate', 'turn_on', { entity_id: climate }),
    CALL('climate', 'set_temperature', { entity_id: climate, temperature: 23 }),
    CALL('select', 'select_option', { entity_id: 'select.xpeng_123456_driver_seat_heating', option: 'Heat 3' })
  ])
  // a heating script says nothing about the summer
  assert.deepEqual(translateAction('preparar', { season: 'summer', temp: 20 }, SETTINGS)[2], CALL('select', 'select_option', {
    entity_id: 'select.xpeng_123456_driver_seat_ventilation', option: 'Ventilation 3'
  }))
  assert.deepEqual(translateAction('preparar_parar', { season: 'summer' }, NO_SCRIPT), [
    CALL('climate', 'turn_off', { entity_id: climate }),
    CALL('select', 'select_option', { entity_id: 'select.xpeng_123456_driver_seat_ventilation', option: 'Off' })
  ])
})

test('prepare repeats the seats of the last time, and only those', () => {
  const seats = { asiento_conductor: 'Off', asiento_pasajero: 'Heat 2', asiento_tras_izq: 'Off', asiento_tras_der: 'Off', volante: 'Low' }
  const value = { season: 'winter', temp: 23, seats }
  assert.deepEqual(translateAction('preparar', value, WITH_COOL)[0].body.variables, {
    temperature: 23, seats: { driver: 'Off', passenger: 'Heat 2', rear_left: 'Off', rear_right: 'Off', wheel: 'Low' }
  })
  const orders = (action, v) => translateAction(action, v, NO_SCRIPT).filter((c) => c.domain === 'select').map((c) => [c.body.entity_id, c.body.option])
  assert.deepEqual(orders('preparar', value), [['select.xpeng_123456_passenger_seat_heating', 'Heat 2'], ['select.xpeng_123456_steering_wheel_heating', 'Low']])
  assert.deepEqual(orders('preparar_parar', value), [['select.xpeng_123456_passenger_seat_heating', 'Off'], ['select.xpeng_123456_steering_wheel_heating', 'Off']])
  assert.deepEqual(orders('preparar', { season: 'summer', temp: 20, seats: { ventila_conductor: 'Off', ventila_pasajero: 'Off' } }), [], 'all off: only the climate')
  for (const bad of [{ claxon: 'Heat 1' }, { asiento_conductor: 'Heat 9' }, { ventila_conductor: 'Ventilation 1' }, { constructor: 'Off' }]) {
    assert.throws(() => translateAction('preparar', { season: 'winter', temp: 23, seats: bad }, WITH_COOL), /nivel/)
  }
})

test('prepare rejects odd seasons and temperatures', () => {
  for (const v of [null, {}, { season: 'spring', temp: 20 }]) assert.throws(() => translateAction('preparar', v, SETTINGS), /estacion/)
  for (const temp of [undefined, null, '20', NaN]) assert.throws(() => translateAction('preparar', { season: 'winter', temp }, SETTINGS), /valor/)
})

test('runAction stops at the first failed step of prepare', async () => {
  const f = fakeFetch((o, n) => ({ status: n === 2 ? 500 : 200, body: '[]' }))
  assert.deepEqual(await runAction({ fetchImpl: f, settings: NO_SCRIPT, action: 'preparar', value: VALID.preparar }), { ok: false, code: 'ha_error' })
  assert.equal(f.log.length, 2)
})

test('lock with guard: X-Guard only after a good lock, and its failure has its own code', async () => {
  const lock = (fail) => {
    const f = fakeFetch((o, n) => {
      if (n === fail) return { status: 500, body: '' }
      return { status: 200, body: '[]' }
    })
    return runAction({ fetchImpl: f, settings: SETTINGS, action: 'cerrar', value: { guard: true } }).then((r) => ({ r, urls: f.log.map((x) => x.url.split('/services/')[1]) }))
  }
  assert.deepEqual(await lock(0), { r: { ok: true }, urls: ['lock/lock', 'switch/turn_on'] })
  assert.deepEqual(await lock(1), { r: { ok: false, code: 'ha_error' }, urls: ['lock/lock'] })
  assert.deepEqual(await lock(2), { r: { ok: false, code: 'guard' }, urls: ['lock/lock', 'switch/turn_on'] })
  // timeout of the second one: same code, never retried
  const f = fakeFetch((o, n) => {
    if (n === 2) throw new Error('timeout')
    return { status: 200, body: '[]' }
  })
  assert.deepEqual(await runAction({ fetchImpl: f, settings: SETTINGS, action: 'cerrar', value: { guard: true } }), { ok: false, code: 'guard' })
  assert.equal(f.log.length, 2)
})

// ---- The hour: one climate schedule of the car, reused ----

const schedules = (list) => (o) => (o.method === 'GET' && /hvac_schedules$/.test(o.url) ? haState(String(list.length), { schedules: list }) : haState('ok'))
const ONCE = { appointment_id: 41, start_time: '06:10', cycle_type: 0, days: [], is_valid: false, action_type: 'AIR_CONDITION_OPEN' }
const WEEKLY = { appointment_id: 9, start_time: '07:00', cycle_type: 1, days: ['Mon'], is_valid: true, action_type: 'AIR_CONDITION_OPEN' }

test('schedule: creates its own, then changes only that one', async () => {
  const post = async (list, own, action, value, after = list) => {
    let made = false
    const f = fakeFetch((o) => {
      if (o.method === 'POST') made = true
      return schedules(made ? after : list)(o)
    })
    const r = await sendOrder({ fetchImpl: f, settings: Object.assign({ programa_id: own }, SETTINGS), action, value })
    return [r, f.log.filter((o) => o.method === 'POST').map((o) => [o.url.split('/services/')[1], JSON.parse(o.body)])]
  }
  const base = { vehicle_entity_id: 'sensor.xpeng_123456_battery', start_time: '05:40', days_of_week: [], enabled: true }
  const made = Object.assign({}, ONCE, { appointment_id: 50, start_time: '05:40', is_valid: true })
  const create = [['xpeng/create_hvac_schedule', base]]
  // ONCE was made by the user in the XPENG app: it stays as it is
  for (const list of [[], [WEEKLY], [WEEKLY, ONCE]]) {
    assert.deepEqual(await post(list, '', 'programar', { start: '05:40' }, [...list, made]), [{ ok: true, programa_id: '50' }, create])
  }
  assert.deepEqual(await post([ONCE], '', 'programar_no', null), [{ ok: true }, []], 'nothing of ours to take away')
  assert.deepEqual(await post([ONCE], '', 'programar', { start: '05:40' }), [{ ok: true }, create], 'the new one did not show up: no number is made up')
  // The car dropped ours: a new one
  assert.deepEqual((await post([ONCE], '39', 'programar', { start: '05:40' }, [ONCE, made]))[0], { ok: true, programa_id: '50' })
  assert.deepEqual(await post([WEEKLY, ONCE], '41', 'programar', { start: '05:40' }), [{ ok: true }, [['xpeng/update_hvac_schedule', Object.assign({ appointment_id: '41' }, base)]]])
  // Taking it away switches it off and keeps it for the next time
  const on = Object.assign({}, ONCE, { is_valid: true })
  assert.deepEqual(await post([on], '41', 'programar_no', null), [{ ok: true }, [['xpeng/update_hvac_schedule', { appointment_id: '41', vehicle_entity_id: 'sensor.xpeng_123456_battery', start_time: '06:10', days_of_week: [], enabled: false }]]])
  assert.deepEqual(await post([ONCE], '41', 'programar_no', null), [{ ok: true }, []], 'already off')
  for (const start of ['5:40', '25:00', '05:40; x', null]) assert.deepEqual((await post([], '', 'programar', { start }))[1], [])
})

test('schedule: if what the car has cannot be read, nothing is sent', async () => {
  const run = async (answer) => {
    const f = fakeFetch(answer)
    return [await runAction({ fetchImpl: f, settings: SETTINGS, action: 'programar', value: { start: '05:40' } }), f.log.length]
  }
  for (const [status, code] of [[404, 'schedule'], [500, 'ha_error'], [401, 'token']]) {
    assert.deepEqual(await run(() => ({ status, body: '{}' })), [{ ok: false, code }, 1])
  }
  assert.deepEqual(await run(() => { throw new Error('offline') }), [{ ok: false, code: 'red' }, 1])
})

test('schedule: the watch gets the hour and if it is on, only of its own', async () => {
  const read = async (list, own) => (await readGroup({ fetchImpl: fakeFetch(schedules(list)), settings: Object.assign({ programa_id: own }, SETTINGS), group: 'clima' })).data.programa
  assert.deepEqual(await read([WEEKLY], ''), { hora: null, activa: false })
  assert.deepEqual(await read([WEEKLY, ONCE], ''), { hora: null, activa: false })
  assert.deepEqual(await read([WEEKLY, ONCE], '41'), { hora: '06:10', activa: false })
  const kept = async (programa_lista) => (await readGroup({ fetchImpl: fakeFetch(schedules([ONCE])), settings: Object.assign({ programa_id: '41', programa_lista }, SETTINGS), group: 'clima' })).data.programa.lista
  assert.equal(await kept('06:10 06:30'), '06:30')
  assert.equal(await kept('05:00 05:20'), undefined, 'the start was changed somewhere else')
})

test('without a heating script the climate is asked once, not twice', async () => {
  const f = fakeFetch(() => haState('off'))
  await readGroup({ fetchImpl: f, settings: NO_SCRIPT, group: 'principal' })
  assert.equal(f.log.filter((o) => /climate\./.test(o.url)).length, 1)
})

test('max cold and defrost: switch turn_on / turn_off', () => {
  for (const [name, entity] of [['max_frio', 'maximum_cooling'], ['desempanar_del', 'front_defrost'], ['desempanar_tra', 'rear_window_defroster']]) {
    assert.deepEqual(translateAction(`${name}_si`, null, SETTINGS), [CALL('switch', 'turn_on', { entity_id: `switch.xpeng_123456_${entity}` })])
    assert.deepEqual(translateAction(`${name}_no`, null, SETTINGS), [CALL('switch', 'turn_off', { entity_id: `switch.xpeng_123456_${entity}` })])
  }
})

test('ventilation: front seats only, exact options', () => {
  assert.deepEqual(VENT_LEVELS, ['Off', 'Ventilation 1', 'Ventilation 2', 'Ventilation 3'])
  assert.deepEqual(translateAction('ventilar', { plaza: 'pasajero', nivel: 'Ventilation 2' }, SETTINGS), [
    CALL('select', 'select_option', { entity_id: 'select.xpeng_123456_passenger_seat_ventilation', option: 'Ventilation 2' })
  ])
  assert.throws(() => translateAction('ventilar', { plaza: 'trasero_izq', nivel: 'Off' }, SETTINGS), /plaza/)
  assert.throws(() => translateAction('ventilar', { plaza: 'constructor', nivel: 'Off' }, SETTINGS), /plaza/)
  assert.throws(() => translateAction('ventilar', { plaza: 'conductor', nivel: 'Heat 1' }, SETTINGS), /nivel/)
})

test('charge limit: only 80, 90 and 100', () => {
  for (const value of [80, 90, 100]) {
    assert.deepEqual(translateAction('limite', value, SETTINGS), [CALL('number', 'set_value', { entity_id: 'number.xpeng_123456_charge_limit', value })])
  }
  for (const v of [null, 50, 85, 101, '80', NaN]) assert.throws(() => translateAction('limite', v, SETTINGS), /valor/)
})

test('seats and wheel: EXACT options of the lists', () => {
  assert.deepEqual(SEAT_LEVELS, ['Off', 'Heat 1', 'Heat 2', 'Heat 3'])
  assert.deepEqual(WHEEL_LEVELS, ['Off', 'Low', 'Medium', 'High'])
  assert.deepEqual(translateAction('asiento', { plaza: 'conductor', nivel: 'Heat 2' }, SETTINGS), [
    CALL('select', 'select_option', { entity_id: 'select.xpeng_123456_driver_seat_heating', option: 'Heat 2' })
  ])
  assert.deepEqual(translateAction('asiento', { plaza: 'pasajero', nivel: 'Off' }, SETTINGS)[0].body.entity_id, 'select.xpeng_123456_passenger_seat_heating')
  assert.deepEqual(translateAction('asiento', { plaza: 'trasero_izq', nivel: 'Heat 1' }, SETTINGS)[0].body.entity_id, 'select.xpeng_123456_left_rear_seat_heating')
  assert.deepEqual(translateAction('asiento', { plaza: 'trasero_der', nivel: 'Heat 3' }, SETTINGS)[0].body.entity_id, 'select.xpeng_123456_right_rear_seat_heating')
  assert.deepEqual(translateAction('volante', { nivel: 'Medium' }, SETTINGS), [
    CALL('select', 'select_option', { entity_id: 'select.xpeng_123456_steering_wheel_heating', option: 'Medium' })
  ])
  // seat or level outside the list: error, no request
  assert.throws(() => translateAction('asiento', { plaza: 'copilot', nivel: 'Off' }, SETTINGS), /plaza/)
  assert.throws(() => translateAction('asiento', { plaza: 'conductor', nivel: 'Hot' }, SETTINGS), /nivel/)
  assert.throws(() => translateAction('volante', { nivel: 'Turbo' }, SETTINGS), /nivel/)
})

test('xguard_si / xguard_no use switch.turn_on / turn_off of x_guard', () => {
  assert.deepEqual(translateAction('xguard_si', null, SETTINGS), [CALL('switch', 'turn_on', { entity_id: 'switch.xpeng_123456_x_guard' })])
  assert.deepEqual(translateAction('xguard_no', null, SETTINGS), [CALL('switch', 'turn_off', { entity_id: 'switch.xpeng_123456_x_guard' })])
  assert.ok(ACTIONS.indexOf('xguard_si') >= 0 && ACTIONS.indexOf('xguard_no') >= 0)
})

test('start and stop charging, and refresh', () => {
  assert.deepEqual(translateAction('carga_empezar', null, SETTINGS), [CALL('switch', 'turn_on', { entity_id: 'switch.xpeng_123456_charging' })])
  assert.deepEqual(translateAction('carga_parar', null, SETTINGS), [CALL('switch', 'turn_off', { entity_id: 'switch.xpeng_123456_charging' })])
  assert.deepEqual(translateAction('actualizar', null, SETTINGS), [CALL('button', 'press', { entity_id: 'button.xpeng_123456_force_update' })])
})

test('runAction sends the exact POST with Authorization and JSON', async () => {
  const f = fakeFetch(() => ({ status: 200, body: '[]' }))
  const r = await runAction({ fetchImpl: f, settings: SETTINGS, action: 'cerrar', value: null })
  assert.equal(r.ok, true)
  assert.equal(f.log.length, 1)
  const request = f.log[0]
  assert.equal(request.method, 'POST')
  assert.equal(request.url, 'https://ha.home.example/api/services/lock/lock')
  assert.deepEqual(JSON.parse(request.body), { entity_id: 'lock.xpeng_123456_door_lock' })
  assert.equal(request.headers.Authorization, 'Bearer SECRET_TOKEN')
  assert.equal(request.timeout, 15000)
})

// ---- 401 / 404 / 500 / timeout ---------------------------------------------------

test('401 on a read aborts the group with error token', async () => {
  const f = fakeFetch(() => ({ status: 401, body: '' }))
  const r = await readGroup({ fetchImpl: f, settings: SETTINGS, group: 'principal' })
  assert.equal(r.ok, false)
  assert.equal(r.error, 'token')
})

test('404 and unavailable/unknown become null without breaking the group', async () => {
  const f = fakeFetch((o) => {
    if (o.url.endsWith('sensor.xpeng_123456_range')) return { status: 404, body: '' }
    if (o.url.endsWith('sensor.xpeng_123456_battery')) return haState('unavailable')
    if (o.url.endsWith('sensor.xpeng_123456_odometer')) return haState('13290.6', { unit_of_measurement: 'km' })
    return haState('on')
  })
  const r = await readGroup({ fetchImpl: f, settings: SETTINGS, group: 'principal' })
  assert.equal(r.ok, true)
  assert.equal(r.data.bateria, null)
  assert.equal(r.data.autonomia, null)
  assert.equal(r.data.odometro, 13290.6)
})

test('timeout on one read: that entity stays null and the rest continues', async () => {
  const f = fakeFetch((o) => {
    if (o.url.endsWith('lock.xpeng_123456_door_lock')) throw new Error('timeout')
    return haState('on')
  })
  const r = await readGroup({ fetchImpl: f, settings: SETTINGS, group: 'principal' })
  assert.equal(r.ok, true)
  assert.equal(r.data.cierre, null)
  assert.equal(r.data.calentando, 'on')
})

test('ACCION with timeout: code no_response and NEVER a retry', async () => {
  let calls = 0
  const f = fakeFetch(() => {
    calls++
    throw new Error('network timeout')
  })
  const r = await runAction({ fetchImpl: f, settings: SETTINGS, action: 'abrir' })
  assert.equal(calls, 1)
  assert.deepEqual(r, { ok: false, code: 'no_response' })
})

test('ACCION with 401: token code and no retry', async () => {
  let calls = 0
  const f = fakeFetch(() => {
    calls++
    return { status: 401, body: '' }
  })
  const r = await runAction({ fetchImpl: f, settings: SETTINGS, action: 'preparar', value: VALID.preparar })
  assert.equal(calls, 1)
  assert.deepEqual(r, { ok: false, code: 'token' })
})

test('HA rejects 400/500 on open actions: code ha_not_allowed', async () => {
  for (const action of ['abrir', 'maletero_abrir', 'ventanas_ventilar', 'puerto_abrir']) {
    const f = fakeFetch(() => ({ status: 400, body: '' }))
    const r = await runAction({ fetchImpl: f, settings: SETTINGS, action })
    assert.deepEqual(r, { ok: false, code: 'ha_not_allowed' })
  }
  // other actions with 500: generic server error
  const f = fakeFetch(() => ({ status: 500, body: '' }))
  const r = await runAction({ fetchImpl: f, settings: SETTINGS, action: 'cerrar' })
  assert.deepEqual(r, { ok: false, code: 'ha_error' })
})

test('action outside the closed list: code action, no request', async () => {
  const f = fakeFetch(() => ({ status: 200, body: '[]' }))
  const r = await runAction({ fetchImpl: f, settings: SETTINGS, action: 'encender_faro' })
  assert.deepEqual(r, { ok: false, code: 'action' })
  assert.equal(f.log.length, 0)
})

// ---- Parallelism and summary ------------------------------------------------------

test('readGroup: at most 4 requests at a time', async () => {
  let running = 0
  let peak = 0
  const f = fakeFetch(async () => {
    running++
    peak = Math.max(peak, running)
    await new Promise((ok) => setTimeout(ok, 5))
    running--
    return haState('on')
  })
  const r = await readGroup({ fetchImpl: f, settings: SETTINGS, group: 'carga' }) // 10 entities
  assert.equal(r.ok, true)
  assert.equal(f.log.length, 10)
  assert.equal(peak, 4)
})

test('mapLimit respects the given limit', async () => {
  let running = 0
  let peak = 0
  const out = await mapLimit([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 2, async (n) => {
    running++
    peak = Math.max(peak, running)
    await new Promise((ok) => setTimeout(ok, 3))
    running--
    return n * 2
  })
  assert.deepEqual(out, [2, 4, 6, 8, 10, 12, 14, 16, 18, 20])
  assert.equal(peak, 2)
})

test('summarize turns raw states into simple values (climate group)', () => {
  const d = summarize(
    'clima',
    {
      clima: { estado: 'heat_cool', atributos: { current_temperature: 19.2, temperature: 23 } },
      desempanar_del: { estado: 'off', atributos: {} },
      calentando: { estado: 'on', atributos: {} }
    },
    SETTINGS
  )
  assert.deepEqual(d, {
    clima: { estado: 'heat_cool', actual: 19.2, objetivo: 23 },
    desempanar_del: 'off',
    desempanar_tra: null,
    calentando: 'on',
    programa: null
  })
})

test('heating stays on/off in BOTH modes', () => {
  // with a script: the script state passes through
  const withScript = summarize('principal', { calentando: { estado: 'on', atributos: {} } }, SETTINGS)
  assert.equal(withScript.calentando, 'on')
  // without a script: the climate counts as heating unless it is 'off'
  const climateOn = summarize('principal', { calentando: { estado: 'heat_cool', atributos: {} } }, NO_SCRIPT)
  assert.equal(climateOn.calentando, 'on')
  const climateOff = summarize('principal', { calentando: { estado: 'off', atributos: {} } }, NO_SCRIPT)
  assert.equal(climateOff.calentando, 'off')
})

test('climate attributes without numbers -> actual/target null (no NaN)', () => {
  const d = summarize(
    'clima',
    {
      clima: { estado: 'off', atributos: {} },
      max_calor: { estado: 'off', atributos: {} },
      max_frio: null,
      calentando: { estado: 'off', atributos: {} }
    },
    SETTINGS
  )
  assert.deepEqual(d.clima, { estado: 'off', actual: null, objetivo: null })
  assert.equal(Number.isNaN(d.clima.actual), false)
  assert.equal(Number.isNaN(d.clima.objetivo), false)
})

test('the season chooses what is read', () => {
  const ids = (g, season, s = SETTINGS) => groupIds(g, s, season).map((x) => x.key)
  assert.deepEqual(ids('clima', 'winter'), ['clima', 'desempanar_del', 'desempanar_tra', 'calentando', 'programa'])
  assert.deepEqual(ids('clima', 'summer'), ['clima', 'max_frio', 'calentando', 'programa'])
  assert.deepEqual(ids('asientos', 'summer'), ['ventila_conductor', 'ventila_pasajero'])
  assert.equal(ids('asientos', 'nonsense').length, 5) // anything odd = winter
  assert.deepEqual(ids('constructor'), [])
  const cooling = (s, season) => groupIds('principal', s, season).find((x) => x.key === 'calentando').id
  assert.equal(cooling(WITH_COOL, 'summer'), 'script.car_cool')
  assert.equal(cooling(SETTINGS, 'summer'), 'climate.xpeng_123456_climate') // no cooling script
  assert.equal(summarize('principal', { calentando: { estado: 'heat_cool', atributos: {} } }, SETTINGS, 'summer').calentando, 'on')
})

test('position: numbers plus the time of the reading, nothing else', async () => {
  const f = fakeFetch((o) => ({
    status: 200,
    body: JSON.stringify({ state: o.url.endsWith('latitude') ? '40.5' : '-3.5', attributes: { x: 1 }, last_updated: '2027-01-01T10:20:00+00:00' })
  }))
  const r = await readGroup({ fetchImpl: f, settings: SETTINGS, group: 'posicion' })
  assert.deepEqual(r.data, { hora: '2027-01-01T10:20:00+00:00', lat: 40.5, lon: -3.5 })
  const none = summarize('posicion', {}, SETTINGS)
  assert.deepEqual(none, { hora: null, lat: null, lon: null })
})

// ---- Connection test --------------------------------------------------------------

test('testConnection: validates before requesting and tells codes apart', async () => {
  const fBad = fakeFetch(() => ({ status: 200, body: '' }))
  const rBad = await testConnection({ fetchImpl: fBad, settings: normalizeSettings({ ha_url: 'http://no-tls', ha_token: 'x', usuario: 'u', vin: 'v' }) })
  assert.equal(rBad.ok, false)
  assert.equal(rBad.code, 'err_url_https')
  assert.equal(fBad.log.length, 0) // invalid setting = clear error, no request

  const fEmpty = fakeFetch(() => ({ status: 200, body: '' }))
  const rEmpty = await testConnection({ fetchImpl: fEmpty, settings: normalizeSettings({}) })
  assert.deepEqual(rEmpty, { ok: false, code: 'err_url_empty' })
  assert.equal(fEmpty.log.length, 0)

  const f401 = fakeFetch(() => ({ status: 401, body: '' }))
  assert.equal((await testConnection({ fetchImpl: f401, settings: SETTINGS })).code, 'err_auth')

  const fOffline = fakeFetch(() => {
    throw new Error('timeout')
  })
  assert.equal((await testConnection({ fetchImpl: fOffline, settings: SETTINGS })).code, 'err_offline')

  const f500 = fakeFetch(() => ({ status: 500, body: '' }))
  assert.equal((await testConnection({ fetchImpl: f500, settings: SETTINGS })).code, 'err_http')

  const fOk = fakeFetch(() => ({ status: 200, body: JSON.stringify({ message: 'API running.' }) }))
  const rOk = await testConnection({ fetchImpl: fOk, settings: SETTINGS })
  assert.deepEqual(rOk, { ok: true, code: 'msg_connection_ok' })
  assert.equal(fOk.log[0].method, 'GET')
})

// ---- The token NEVER leaks into an error ------------------------------------------

test('no error message leaks the token', async () => {
  const failures = [
    fakeFetch(() => ({ status: 401, body: '' })),
    fakeFetch(() => ({ status: 404, body: '' })),
    fakeFetch(() => ({ status: 500, body: 'SECRET_TOKEN inside' })),
    fakeFetch(() => {
      throw new Error('timeout with SECRET_TOKEN')
    })
  ]
  for (const f of failures) {
    const action = await runAction({ fetchImpl: f, settings: SETTINGS, action: 'abrir' })
    const group = await readGroup({ fetchImpl: f, settings: SETTINGS, group: 'controles' }).catch((e) => ({ failure: String(e && e.message) }))
    const all = JSON.stringify({ action, group })
    assert.equal(all.includes('SECRET_TOKEN'), false)
  }
  // and the 500 answer body is not dragged along either
  const f500 = fakeFetch(() => ({ status: 500, body: 'SECRET_TOKEN' }))
  const r = await runAction({ fetchImpl: f500, settings: SETTINGS, action: 'ventanas_ventilar' })
  assert.equal(JSON.stringify(r).includes('SECRET_TOKEN'), false)
  assert.equal(r.code, 'ha_not_allowed')
})

// ---- Session: empty settings never send a request ----------------------------------

test('empty address or car ID: sin_configurar and zero requests', async () => {
  const f = fakeFetch(() => ({ status: 200, body: '' }))
  const storage = { getItem: () => null, setItem() {} }
  const s = createSession({ fetchImpl: f, storage })
  assert.deepEqual(await s.settings(), { error: 'sin_configurar' })
  // even with a password typed: validation fails first, nothing goes out
  const withPassword = { getItem: (k) => (k === 'clave_nueva' ? 'pw' : null), setItem() {} }
  const s2 = createSession({ fetchImpl: f, storage: withPassword })
  assert.deepEqual(await s2.settings(), { error: 'sin_configurar' })
  assert.equal(f.log.length, 0)
})

// ---- Network and server errors on reads ---------------------------------------------

test('readGroup with NO HTTP response at all: error red (cache is kept)', async () => {
  const f = fakeFetch(() => {
    throw new Error('network')
  })
  const r = await readGroup({ fetchImpl: f, settings: SETTINGS, group: 'controles' })
  assert.deepEqual(r, { ok: false, group: 'controles', error: 'red' })
})

test('readGroup with ALL 403/5xx: error ha', async () => {
  const f = fakeFetch(() => ({ status: 503, body: '' }))
  const r = await readGroup({ fetchImpl: f, settings: SETTINGS, group: 'controles' })
  assert.deepEqual(r, { ok: false, group: 'controles', error: 'ha' })
  const f403 = fakeFetch(() => ({ status: 403, body: '' }))
  assert.equal((await readGroup({ fetchImpl: f403, settings: SETTINGS, group: 'controles' })).error, 'ha')
})

test('readGroup mixed (200 + 500): ok and the failed ones null', async () => {
  const f = fakeFetch((o) => {
    if (o.url.endsWith('cover.xpeng_123456_trunk')) return { status: 500, body: '' }
    return haState('closed')
  })
  const r = await readGroup({ fetchImpl: f, settings: SETTINGS, group: 'controles' })
  assert.equal(r.ok, true)
  assert.equal(r.data.ventanas, 'closed')
  assert.equal(r.data.maletero, null)
  assert.equal(r.data.puerto, 'closed')
})

// ---- URL hardening -----------------------------------------------------------------

test('URL with user@, path or spaces: rejected and the key is not sent', () => {
  const accepts = (ha_url) => validateSettings(normalizeSettings({ ha_url, ha_token: 'x', usuario: 'u', vin: 'v' })).ok
  for (const u of ['https://ha.example.com@other.com', 'https://ha.example.com/path', 'https://ha example.com', 'http://ha.example.com']) assert.equal(accepts(u), false, u)
  for (const u of ['https://ha.example.com', 'https://ha.example.com/', 'https://192.0.2.5:8123']) assert.equal(accepts(u), true, u)
})

// ---- Charging script and car model ------------------------------------------------

test('charge: only an answer of the settings, passed on to the script', () => {
  assert.deepEqual(translateAction('cargar', 'work', CHARGE), [CALL('script', 'turn_on', { entity_id: 'script.car_charge', variables: { target: 'work', objetivo: 'work' } })])
  for (const v of [null, 75, '80', '', 'WORK', { target: '75' }]) assert.throws(() => translateAction('cargar', v, CHARGE), /valor/)
  assert.throws(() => translateAction('cargar', '75', SETTINGS), /valor/, 'no script, no order')
})

test('charge stop: the stop script, or cancel the script and the car, or just the car', () => {
  const car = CALL('switch', 'turn_off', { entity_id: 'switch.xpeng_123456_charging' })
  assert.deepEqual(translateAction('cargar_parar', null, CHARGE), [CALL('script', 'turn_on', { entity_id: 'script.car_charge_stop' })])
  assert.deepEqual(translateAction('cargar_parar', null, Object.assign({}, CHARGE, { script_cargar_parar: '' })), [CALL('script', 'turn_off', { entity_id: 'script.car_charge' }), car])
  assert.deepEqual(translateAction('cargar_parar', null, SETTINGS), [car])
})

test('charge answers: cleaned, up to 4, numbers 1-100 or short words; ignored without a script', () => {
  const check = (cargar_opciones, script_cargar = 'script.x') => validateSettings(normalizeSettings({ ha_url: 'https://x', ha_token: 't', usuario: 'u', vin: 'a', script_cargar, cargar_opciones })).errors.cargar_opciones
  for (const good of ['50, 75 %,100', 'Trabajo,40,75,100', '1']) assert.equal(check(good), undefined, good)
  for (const bad of ['', ',', '0', '101', '1,2,3,4,5', 'a;b', 'averylongword']) assert.equal(check(bad), 'err_options', bad)
  assert.equal(check('', ''), undefined)
  // a mistake there blocks neither the lock nor the climate
  const wrong = Object.assign({}, CHARGE, { cargar_opciones: '50;75' })
  assert.equal(settingsReady(wrong), true)
  assert.equal(translateAction('cargar', '75', wrong)[0].service, 'turn_on')
  assert.equal(normalizeSettings({ modelo: '../x' }).modelo, 'auto')
})

test('charging reads the script too; the main group says which car to draw', async () => {
  const f = fakeFetch((o) => haState(o.url.endsWith('script.car_charge') ? 'on' : 'off'))
  const r = await readGroup({ fetchImpl: f, settings: CHARGE, group: 'carga' })
  assert.deepEqual(r.data.opciones, ['work', '40', '75', '100'])
  assert.equal(r.data.preparando, 'on')
  const plain = await readGroup({ fetchImpl: f, settings: SETTINGS, group: 'carga' })
  assert.equal(plain.data.opciones, undefined)
  assert.equal((await readGroup({ fetchImpl: f, settings: CHARGE, group: 'principal' })).data.modelo, 'g9')
})

test('the model comes from the xpeng integration; an unknown one draws nothing new', async () => {
  const f = (state) => fakeFetch((o) => haState(o.url.endsWith('vehicle_identity') ? state : 'off'))
  const model = async (state) => (await readGroup({ fetchImpl: f(state), settings: normalizeSettings(SETTINGS), group: 'principal' })).data.modelo
  assert.equal(await model('XPENG G6'), 'g6')
  assert.equal(await model('P7i'), 'p7')
  assert.equal(await model('XPENG X9'), null)
})

test('my buttons: the watch gets names only, and the phone calls exactly what was defined', async () => {
  const botones = JSON.stringify([
    { name: 'Gate', call: 'script.gate', icon: 'home' },
    { name: 'Gate', call: 'script.other' }, // same name: never offered
    { name: 'Bad', call: 'lock.front_door' }, // not callable: never offered
    { name: 'Charge', call: 'script.charge', options: 'work, 50,75%' }
  ])
  const settings = normalizeSettings(Object.assign({}, SETTINGS, { botones }))
  const f = fakeFetch(() => haState('off'))
  const sent = (await readGroup({ fetchImpl: f, settings, group: 'principal' })).data.botones
  assert.deepEqual(sent, [
    { name: 'Gate', icon: 'home', ask: true, options: [] },
    { name: 'Charge', icon: 'star', ask: true, options: ['work', '50', '75'] }
  ])
  assert.deepEqual(normalizeSettings({ botones: [{ name: 'Night', call: 'scene.night' }] }).botones[0].ask, true)
  const call = (value) => translateAction('boton', value, settings)[0]
  assert.deepEqual(call({ n: 0, name: 'Gate' }), CALL('script', 'turn_on', { entity_id: 'script.gate' }))
  assert.deepEqual(call({ n: 1, name: 'Charge', option: '75' }), CALL('script', 'turn_on', { entity_id: 'script.charge', variables: { option: '75' } }))
  const night = normalizeSettings(Object.assign({}, SETTINGS, { botones: [{ name: 'Night', call: 'scene.night' }] }))
  assert.deepEqual(translateAction('boton', { n: 0, name: 'Night' }, night)[0], CALL('scene', 'turn_on', { entity_id: 'scene.night' }))
  for (const wrong of [null, {}, { n: 1, name: 'Gate' }, { n: 9, name: 'Gate' }, { n: '0', name: 'Gate' }, { n: 1, name: 'Charge', option: '99' }, { n: 1, name: 'Charge' }]) {
    assert.throws(() => call(wrong))
  }
  // The list changed on the phone meanwhile: nothing is called
  const quiet = fakeFetch(() => haState('off'))
  const r = await runAction({ fetchImpl: quiet, settings, action: 'boton', value: { n: 0, name: 'Old' } })
  assert.deepEqual(r, { ok: false, code: 'button' })
  assert.equal(quiet.calls ? quiet.calls.length : 0, 0)
  // Rubbish in the storage is no buttons, never a crash
  for (const text of ['', '{', '{}', 'null']) assert.deepEqual(normalizeSettings({ botones: text }).botones, [])
})

// ---- What the car answered ---------------------------------------------------------

// A fake car: `codes` are the answers it has given; each order adds `adds`
function fakeCar({ codes = [200, 200], adds = [200], status = 200, missing = false } = {}) {
  const log = []
  const f = async (o) => {
    log.push(o)
    if (o.method === 'POST') {
      codes = codes.concat(adds)
      return { status, body: '[]' }
    }
    if (missing) return { status: 404, body: '{}' }
    return { status: 200, body: JSON.stringify({ state: 'x', attributes: { count: codes.length, recent: codes.slice(-5).map((code) => ({ code })) } }) }
  }
  f.posts = () => log.filter((o) => o.method === 'POST').length
  f.log = log
  return f
}
const pause = async () => {}

test('an order is sent once and followed until the car answers', async () => {
  for (const [adds, expected] of [[[200], { ok: true, state: 'done' }], [[200, 200, 1], { ok: true, state: 'rejected', reply: 1 }], [[], { ok: true, state: 'silent' }], [[null], { ok: true, state: 'silent' }], [[null, 8], { ok: true, state: 'rejected', reply: 8 }]]) {
    const f = fakeCar({ codes: [1, 200, 1], adds })
    const r = await sendOrder({ fetchImpl: f, settings: SETTINGS, action: 'cerrar' })
    assert.deepEqual(r, { ok: true, since: 3 })
    assert.deepEqual(await waitAnswer({ fetchImpl: f, settings: SETTINGS, since: r.since, pause }), expected)
    assert.equal(f.posts(), 1)
  }
})

test('the reason of the car wins over a general error; without the sensor nothing is promised', async () => {
  const refusing = fakeCar({ adds: [1], status: 500 })
  assert.deepEqual(await sendOrder({ fetchImpl: refusing, settings: SETTINGS, action: 'abrir' }), { ok: false, code: 'car', reply: 1 })
  const quiet = fakeCar({ adds: [], status: 500 })
  assert.deepEqual(await sendOrder({ fetchImpl: quiet, settings: SETTINGS, action: 'abrir' }), { ok: false, code: 'ha_not_allowed' })
  const old = fakeCar({ missing: true })
  assert.deepEqual(await sendOrder({ fetchImpl: old, settings: SETTINGS, action: 'abrir' }), { ok: true })
  assert.deepEqual(await waitAnswer({ fetchImpl: old, settings: SETTINGS, since: '3; x', pause }), { ok: true, state: 'silent' })
  // Home Assistant restarted in between: the counter starts again
  assert.deepEqual(await waitAnswer({ fetchImpl: fakeCar({ codes: [200] }), settings: SETTINGS, since: 9, pause }), { ok: true, state: 'done' })
  const script = fakeCar()
  assert.deepEqual(await sendOrder({ fetchImpl: script, settings: CHARGE, action: 'cargar', value: '75' }), { ok: true })
  assert.equal(script.log.length, 1, 'scripts are not followed')
})

test('warnings: tires in bar, maintenance and the messages of the last days', async () => {
  const NOW = Date.parse('2027-01-02T10:00:00Z')
  const f = fakeFetch((o) => {
    if (o.url.includes('/api/history/')) {
      assert.ok(o.url.startsWith(`${SETTINGS.ha_url}/api/history/period/2026-12-19T10:00:00.000Z?filter_entity_id=sensor.xpeng_123456_last_notification&`))
      return { status: 200, body: JSON.stringify([[
        { state: 'unknown', last_changed: '2026-12-20T00:00:00Z' }, { state: 'One', last_changed: '2026-12-21T00:00:00Z' },
        { state: 'unavailable', last_changed: '2026-12-22T00:00:00Z' }, { state: 'One', last_changed: '2026-12-22T00:01:00Z' }, { state: 'Two', last_changed: '2026-12-30T00:00:00Z' }
      ]]) }
    }
    if (o.url.endsWith('front_left')) return { status: 200, body: JSON.stringify({ state: '35', attributes: { unit_of_measurement: 'psi' } }) }
    if (o.url.endsWith('front_right')) return haState('unavailable')
    return { status: 200, body: JSON.stringify({ state: o.url.endsWith('maintenance') ? '175 days' : o.url.endsWith('ota_update') ? 'Available: XOS 5.13' : '281', attributes: { unit_of_measurement: 'kPa', km_remaining: 9000 } }) }
  })
  const r = await readGroup({ fetchImpl: f, settings: SETTINGS, group: 'avisos', now: NOW })
  assert.deepEqual(r.data, {
    ruedas: [2.41, null, 2.81, 2.81], revision: 175, revision_km: 9000, actualizacion: 'XOS 5.13',
    mensajes: [{ texto: 'Two', hora: '2026-12-30T00:00:00Z' }, { texto: 'One', hora: '2026-12-21T00:00:00Z' }]
  })
})

test('which door is open is only asked when one is', async () => {
  for (const open of [false, true]) {
    const f = fakeFetch((o) => haState(/_doors$|passenger_door$|rear_left_door$/.test(o.url) && open ? 'on' : 'off'))
    const r = await readGroup({ fetchImpl: f, settings: SETTINGS, group: 'principal' })
    assert.deepEqual(r.data.abiertas, open ? ['pasajero', 'tras_izq'] : [])
    assert.equal(f.log.filter((o) => /_door$/.test(o.url)).length, open ? 4 : 0)
  }
})
