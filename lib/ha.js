// Side-service logic, PURE: it receives `fetchImpl` (the Zepp fetch) and the
// settings as parameters. Nothing from @zos or zml is imported, so it can be
// tested with node. The user-visible text of every error lives in lib/i18n.js:
// this module only produces CODES ('err_offline', 'msg_connected', ...) and
// the phone settings page or the watch translate them.
import { IGNORED } from './messages.js'
import { readButtons, buttonsForWatch, buttonCall } from './buttons.js'
import { addMinutes, clampTemp, MODEL_CHOICES, modelFrom } from './format.js'
import { DEFAULT_SETTINGS } from './defaults.js'

export { DEFAULT_SETTINGS }

export const GROUPS = ['principal', 'controles', 'clima', 'asientos', 'carga', 'posicion', 'avisos']

const SCRIPT_KEYS = ['script_calentar', 'script_parar', 'script_enfriar', 'script_enfriar_parar', 'script_cargar', 'script_cargar_parar']
// Up to four answers: a percentage (1-100) or a word your script understands
const MAX_OPTIONS = 4
const validOption = (o) => (/^\d+$/.test(o) ? Number(o) >= 1 && Number(o) <= 100 : /^[a-z][a-z0-9_]{0,8}$/.test(o))

// ---- Settings ----------------------------------------------------------------

// Clean-up: trims values, drops the trailing slash of the URL, lowercases the
// car ID. Empty stays empty (the heating script is optional: with no script
// the car climate is driven directly).
export function normalizeSettings(raw) {
  const b = raw || {}
  return {
    ha_url: String(b.ha_url || '').trim().replace(/\/+$/, ''),
    ha_token: String(b.ha_token || '').trim(),
    usuario: String(b.usuario || '').trim(),
    vin: String(b.vin || '').trim().toLowerCase(),
    script_calentar: String(b.script_calentar || '').trim(),
    script_parar: String(b.script_parar || '').trim(),
    script_enfriar: String(b.script_enfriar || '').trim(),
    script_enfriar_parar: String(b.script_enfriar_parar || '').trim(),
    script_cargar: String(b.script_cargar || '').trim(),
    script_cargar_parar: String(b.script_cargar_parar || '').trim(),
    cargar_opciones: String(b.cargar_opciones || '').toLowerCase().replace(/[\s%]/g, ''),
    modelo: MODEL_CHOICES.indexOf(b.modelo) < 0 ? 'auto' : b.modelo,
    botones: readButtons(b.botones)
  }
}

const writtenOptions = (a) => a.cargar_opciones.split(',').filter(Boolean)
// What the watch offers: a mistake in this field never leaves it without answers
export function chargeOptions(a) {
  const good = writtenOptions(a).filter(validOption).slice(0, MAX_OPTIONS)
  return good.length ? good : ['50', '75', '100']
}

// Validation returns CODES (translated elsewhere); an invalid setting means a
// clear error, never a request.
export function validateSettings(a) {
  const e = {}
  if (!a.ha_url) e.ha_url = 'err_url_empty'
  else if (!a.ha_url.startsWith('https://')) e.ha_url = 'err_url_https'
  else if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(a.ha_url)) e.ha_url = 'err_url_form'
  if (!a.ha_token) e.ha_token = 'err_token_missing'
  if (!a.usuario) e.usuario = 'err_user'
  // The car ID is the <ID> inside the entity names (sensor.xpeng_<ID>_battery)
  if (!a.vin) e.vin = 'err_vin_empty'
  else if (!/^[a-z0-9]+$/.test(a.vin)) e.vin = 'err_vin_form'
  // Scripts are optional: empty = use the car climate directly
  for (const key of SCRIPT_KEYS) {
    if (a[key] && !/^script\.[a-z0-9_]+$/.test(a[key])) e[key] = 'err_script'
  }
  const options = a.script_cargar ? writtenOptions(a) : []
  if (a.script_cargar && (!options.length || options.length > MAX_OPTIONS || !options.every(validOption))) e.cargar_opciones = 'err_options'
  return { ok: Object.keys(e).length === 0, errors: e }
}

export function settingsReady(a) {
  // Wrong charging answers are shown on the phone but block nothing else
  return Object.keys(validateSettings(a).errors).every((key) => key === 'cargar_opciones')
}

// Reads the settings from the side-service storage (settingsStorage). A key
// never written takes its default (lib/defaults.js); one left empty stays so.
export function readSettings(storage) {
  const read = (key) => {
    let v
    try {
      v = storage.getItem(key)
    } catch (e) {
      v = null
    }
    return v === null || v === undefined ? DEFAULT_SETTINGS[key] : String(v)
  }
  return normalizeSettings({
    ha_url: read('ha_url'),
    ha_token: read('ha_token'),
    usuario: read('usuario'),
    vin: read('vin'),
    script_calentar: read('script_calentar'),
    script_parar: read('script_parar'),
    script_enfriar: read('script_enfriar'),
    script_enfriar_parar: read('script_enfriar_parar'),
    script_cargar: read('script_cargar'),
    script_cargar_parar: read('script_cargar_parar'),
    cargar_opciones: read('cargar_opciones'),
    modelo: read('modelo'),
    botones: read('botones')
  })
}

// ---- Entities per group ------------------------------------------------------
// The HA user is not an administrator: only GET /api/states/<id>, one by one.

// key -> entity suffix (prefix xpeng_<vin>_ + domain)
const SUFFIXES = {
  bateria: 'sensor.xpeng_V_battery',
  autonomia: 'sensor.xpeng_V_range',
  odometro: 'sensor.xpeng_V_odometer',
  ultimo_dato: 'sensor.xpeng_V_last_data_update',
  identidad: 'sensor.xpeng_V_vehicle_identity',
  cierre: 'lock.xpeng_V_door_lock',
  xguard: 'switch.xpeng_V_x_guard',
  ventanas: 'cover.xpeng_V_windows',
  maletero: 'cover.xpeng_V_trunk',
  puerto: 'cover.xpeng_V_charge_port',
  clima: 'climate.xpeng_V_climate',
  puertas: 'binary_sensor.xpeng_V_doors',
  capo: 'binary_sensor.xpeng_V_bonnet',
  maletero_abierto: 'binary_sensor.xpeng_V_trunk',
  ventanas_abiertas: 'binary_sensor.xpeng_V_windows',
  desempanar_del: 'switch.xpeng_V_front_defrost',
  desempanar_tra: 'switch.xpeng_V_rear_window_defroster',
  ventila_conductor: 'select.xpeng_V_driver_seat_ventilation',
  ventila_pasajero: 'select.xpeng_V_passenger_seat_ventilation',
  lat: 'sensor.xpeng_V_latitude',
  lon: 'sensor.xpeng_V_longitude',
  max_frio: 'switch.xpeng_V_maximum_cooling',
  asiento_conductor: 'select.xpeng_V_driver_seat_heating',
  asiento_pasajero: 'select.xpeng_V_passenger_seat_heating',
  asiento_tras_izq: 'select.xpeng_V_left_rear_seat_heating',
  asiento_tras_der: 'select.xpeng_V_right_rear_seat_heating',
  volante: 'select.xpeng_V_steering_wheel_heating',
  cargando: 'binary_sensor.xpeng_V_charging',
  enchufado: 'binary_sensor.xpeng_V_plugged_in',
  programa: 'sensor.xpeng_V_hvac_schedules',
  potencia: 'sensor.xpeng_V_charge_power',
  corriente: 'sensor.xpeng_V_charge_current',
  restante: 'sensor.xpeng_V_charge_time_remaining',
  limite: 'number.xpeng_V_charge_limit',
  ultima_energia: 'sensor.xpeng_V_last_charge_energy',
  ultima_autonomia: 'sensor.xpeng_V_last_charge_range_added',
  rueda_di: 'sensor.xpeng_V_tyre_pressure_front_left',
  rueda_dd: 'sensor.xpeng_V_tyre_pressure_front_right',
  rueda_ti: 'sensor.xpeng_V_tyre_pressure_rear_left',
  rueda_td: 'sensor.xpeng_V_tyre_pressure_rear_right',
  revision: 'sensor.xpeng_V_next_maintenance',
  actualizacion: 'sensor.xpeng_V_ota_update'
}

// Scripts of a season: 'winter' heats, 'summer' cools
const seasonScripts = (s, season) =>
  season === 'summer' ? { start: s.script_enfriar, stop: s.script_enfriar_parar } : { start: s.script_calentar, stop: s.script_parar }

const GROUP_KEYS = {
  principal: ['bateria', 'autonomia', 'odometro', 'ultimo_dato', 'cierre', 'xguard', 'calentando', 'clima', 'capo', 'maletero_abierto', 'puertas', 'ventanas_abiertas', 'cargando', 'enchufado', 'restante', 'limite'],
  controles: ['ventanas', 'maletero', 'puerto'],
  clima: { winter: ['clima', 'desempanar_del', 'desempanar_tra', 'calentando', 'programa'], summer: ['clima', 'max_frio', 'calentando', 'programa'] },
  asientos: {
    winter: ['asiento_conductor', 'asiento_pasajero', 'asiento_tras_izq', 'asiento_tras_der', 'volante'],
    summer: ['ventila_conductor', 'ventila_pasajero']
  },
  carga: ['bateria', 'cargando', 'enchufado', 'potencia', 'corriente', 'restante', 'limite', 'puerto', 'ultima_energia', 'ultima_autonomia'],
  avisos: ['rueda_di', 'rueda_dd', 'rueda_ti', 'rueda_td', 'revision', 'actualizacion'],
  posicion: ['lat', 'lon']
}

function groupKeys(group, season) {
  const keys = Object.prototype.hasOwnProperty.call(GROUP_KEYS, group) ? GROUP_KEYS[group] : []
  return Array.isArray(keys) ? keys : keys[season === 'summer' ? 'summer' : 'winter']
}

// Which door: only asked when one is open, so the usual read stays as short
const DOORS = [['conductor', 'driver'], ['pasajero', 'passenger'], ['tras_izq', 'rear_left'], ['tras_der', 'rear_right']]

// 'calentando' (the car is being prepared) reads the script of the season;
// without one it reads the car climate (on = not 'off').
export function groupIds(group, settings, season) {
  const v = settings.vin
  const extra = group === 'carga' && settings.script_cargar ? [{ key: 'preparando', id: settings.script_cargar }] : []
  const model = group === 'principal' && settings.modelo === 'auto' ? [{ key: 'identidad', id: SUFFIXES.identidad.replace('V', v) }] : []
  return groupKeys(group, season).map((key) => ({
    key,
    id: (key === 'calentando' && seasonScripts(settings, season).start) || SUFFIXES[key === 'calentando' ? 'clima' : key].replace('V', v)
  })).concat(extra, model)
}

// ---- HTTP ---------------------------------------------------------------------

const TIMEOUT_MS = 15000

function headers(settings) {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${settings.ha_token}`
  }
}

// res.body can be text or an already parsed object
export function parseBody(body) {
  if (typeof body === 'string') {
    try {
      return JSON.parse(body)
    } catch (e) {
      return null
    }
  }
  return body || null
}

// GET one entity -> {estado, atributos} | null (404 / unavailable / network fail)
// 401 -> throws {kind:'token'} to abort the whole group.
// `stats` counts HTTP responses received and server errors (403/5xx).
export async function readState(fetchImpl, settings, id, stats) {
  let res
  try {
    res = await fetchImpl({
      url: `${settings.ha_url}/api/states/${id}`,
      method: 'GET',
      headers: headers(settings),
      timeout: TIMEOUT_MS
    })
  } catch (e) {
    return null // no HTTP response: this entity stays null, the rest continues
  }
  stats.http += 1
  if (res.status === 401) throw { kind: 'token' }
  if (res.status === 403 || res.status >= 500) stats.server += 1
  if (res.status !== 200) return null // 404, 403, 5xx... -> null
  const body = parseBody(res.body)
  if (!body || typeof body.state === 'undefined') return null
  if (body.state === 'unavailable' || body.state === 'unknown') return null
  return { estado: body.state, atributos: body.attributes || {}, hora: body.last_updated || null }
}

// At most `limit` requests at the same time
export async function mapLimit(items, limit, fn) {
  const out = new Array(items.length)
  let next = 0
  async function worker() {
    while (next < items.length) {
      const i = next++
      out[i] = await fn(items[i], i)
    }
  }
  const workers = []
  for (let i = 0; i < Math.min(limit, items.length); i++) workers.push(worker())
  await Promise.all(workers)
  return out
}

// Reads a whole group; at most 4 requests in parallel.
// If NO request gets an HTTP response -> error 'red' (the watch keeps what it
// had); if ALL are 403/5xx -> error 'ha'.
export async function readGroup({ fetchImpl, settings, group, season, now }) {
  const ids = groupIds(group, settings, season)
  const raw = {}
  const stats = { http: 0, server: 0 }
  let doors = []
  try {
    // Two keys may look at the same entity: it is asked once
    const once = {}
    await mapLimit(ids, 4, async ({ key, id }) => {
      if (!once[id]) once[id] = readState(fetchImpl, settings, id, stats)
      raw[key] = await once[id]
    })
    if (group === 'principal' && raw.puertas && raw.puertas.estado === 'on') {
      const states = await mapLimit(DOORS, 4, ([, name]) => readState(fetchImpl, settings, `binary_sensor.xpeng_${settings.vin}_${name}_door`, stats))
      doors = DOORS.filter((_, n) => states[n] && states[n].estado === 'on').map(([key]) => key)
    }
  } catch (e) {
    if (e && e.kind === 'token') return { ok: false, group, error: 'token' }
    throw e
  }
  if (stats.http === 0) return { ok: false, group, error: 'red' }
  if (stats.server > 0 && stats.server === stats.http) return { ok: false, group, error: 'ha' }
  const data = summarize(group, raw, settings, season)
  if (group === 'principal') data.abiertas = doors
  if (group === 'avisos') data.mensajes = await readMessages(fetchImpl, settings, now === undefined ? Date.now() : now)
  return { ok: true, group, data }
}

// What the XPENG app announced in the last 14 days, newest first. The sensor only
// keeps the last one and forgets it when Home Assistant restarts, so this asks
// the history. If that fails there are simply no messages.
const MESSAGES_DAYS = 14
const MAX_MESSAGES = 5
async function readMessages(fetchImpl, settings, now) {
  const from = new Date(now - MESSAGES_DAYS * 86400000).toISOString()
  let list = []
  try {
    const res = await fetchImpl({
      url: `${settings.ha_url}/api/history/period/${from}?filter_entity_id=sensor.xpeng_${settings.vin}_last_notification&end_time=${new Date(now).toISOString()}&minimal_response&no_attributes`,
      method: 'GET',
      headers: headers(settings),
      timeout: TIMEOUT_MS
    })
    const body = res.status === 200 ? parseBody(res.body) : null
    if (body && Array.isArray(body[0])) list = body[0]
  } catch (e) {
    return []
  }
  const out = []
  for (const s of list) {
    const text = s && typeof s.state === 'string' ? s.state.trim() : ''
    if (!text || text === 'unknown' || text === 'unavailable' || IGNORED.test(text)) continue
    if (out.length && out[out.length - 1].texto === text) continue
    out.push({ texto: text, hora: s.last_changed || s.last_updated || null })
  }
  return out.reverse().slice(0, MAX_MESSAGES)
}

// Tire pressure in bar, whatever unit Home Assistant shows
function toBar(x) {
  const n = x ? Number(x.estado) : NaN
  if (isNaN(n) || n <= 0) return null
  const unit = String(x.atributos.unit_of_measurement || 'kPa').toLowerCase()
  const bar = unit === 'bar' ? n : unit === 'psi' ? n * 0.0689476 : n / 100
  return Math.round(bar * 100) / 100
}

// Reduces the raw states to simple values for the watch (no entity_id, no token)
export function summarize(group, raw, settings, season) {
  const d = {}
  if (group === 'avisos') {
    const days = raw.revision ? parseFloat(raw.revision.estado) : NaN // "175 days"
    const km = raw.revision ? parseFloat(raw.revision.atributos.km_remaining) : NaN
    const update = raw.actualizacion && /^Available: *(.+)$/.exec(raw.actualizacion.estado)
    return {
      ruedas: [raw.rueda_di, raw.rueda_dd, raw.rueda_ti, raw.rueda_td].map(toBar),
      revision: isNaN(days) ? null : days,
      revision_km: isNaN(km) ? null : km,
      actualizacion: update ? update[1] : null
    }
  }
  if (group === 'posicion') d.hora = (raw.lat && raw.lat.hora) || null
  if (group === 'principal') {
    d.modelo = settings.modelo === 'auto' ? modelFrom(raw.identidad && raw.identidad.estado) : settings.modelo
    d.botones = buttonsForWatch(settings.botones)
  }
  if (group === 'carga' && settings.script_cargar) {
    // With a charging script the watch asks "how much?" instead of just starting
    d.opciones = chargeOptions(settings)
    d.preparando = raw.preparando ? raw.preparando.estado : null
  }
  for (const key of groupKeys(group, season)) {
    const x = raw[key]
    if (!x) {
      d[key] = null
      continue
    }
    switch (key) {
      case 'bateria':
      case 'autonomia':
      case 'odometro':
      case 'potencia':
      case 'corriente':
      case 'restante':
      case 'limite':
      case 'ultima_energia':
      case 'ultima_autonomia':
      case 'lat':
      case 'lon': {
        const n = Number(x.estado)
        d[key] = isNaN(n) ? null : n
        break
      }
      case 'ultimo_dato':
        d[key] = String(x.estado)
        break
      case 'calentando':
        // With a script the state is already on/off; without one the car
        // climate counts as running while it is not 'off'.
        d[key] = seasonScripts(settings, season).start ? x.estado : x.estado === 'off' ? 'off' : 'on'
        break
      case 'clima': {
        // NaN -> null
        const actual = Number(x.atributos.current_temperature)
        const target = Number(x.atributos.temperature)
        d[key] = {
          estado: x.estado,
          actual: isNaN(actual) ? null : actual,
          objetivo: isNaN(target) ? null : target
        }
        break
      }
      case 'programa': {
        const s = ownSchedule(x, settings.programa_id)
        // "start ready", kept by the phone; only good while the car still has that start
        const kept = String(settings.programa_lista || '').split(' ')
        d[key] = { hora: s ? s.hora : null, activa: !!s && s.activa }
        if (s && kept[0] === s.hora && kept[1]) d[key].lista = kept[1]
        break
      }
      default:
        d[key] = x.estado // on/off, open/closed, locked/unlocked, "Heat 2"...
    }
  }
  return d
}

// The climate schedule this app made, by the number kept on the phone. All the
// others, weekly or not, belong to the user and are never touched.
const schedulesOf = (sensor) =>
  (Array.isArray(sensor.atributos.schedules) ? sensor.atributos.schedules : []).filter((s) => s && s.appointment_id !== null && s.appointment_id !== undefined)
function ownSchedule(sensor, own) {
  const s = own ? schedulesOf(sensor).find((x) => String(x.appointment_id) === String(own)) : null
  const hora = s && !(s.days || []).length && addMinutes(s.start_time, 0)
  return hora ? { id: String(s.appointment_id), hora, activa: s.is_valid === true } : null
}

// ---- Actions (closed list) -----------------------------------------------------

export const SEAT_LEVELS = ['Off', 'Heat 1', 'Heat 2', 'Heat 3']
export const VENT_LEVELS = ['Off', 'Ventilation 1', 'Ventilation 2', 'Ventilation 3']
export const CHARGE_LIMITS = [80, 90, 100]
export const WHEEL_LEVELS = ['Off', 'Low', 'Medium', 'High']

export const ACTIONS = [
  'cerrar', 'abrir',
  'ventanas_ventilar', 'ventanas_cerrar',
  'maletero_abrir', 'maletero_cerrar',
  'puerto_abrir', 'puerto_cerrar',
  'luces', 'claxon', 'preparar', 'preparar_parar',
  'programar', 'programar_no',
  'desempanar_del_si', 'desempanar_del_no', 'desempanar_tra_si', 'desempanar_tra_no',
  'max_frio_si', 'max_frio_no',
  'asiento', 'ventilar', 'volante', 'carga_empezar', 'carga_parar', 'cargar', 'cargar_parar', 'limite', 'actualizar',
  'xguard_si', 'xguard_no', 'boton'
]

// The seats (and the wheel) that go with preparing the car, and their names for
// the scripts of the user
const PREPARED = {
  winter: {
    asiento_conductor: ['driver', SEAT_LEVELS], asiento_pasajero: ['passenger', SEAT_LEVELS],
    asiento_tras_izq: ['rear_left', SEAT_LEVELS], asiento_tras_der: ['rear_right', SEAT_LEVELS], volante: ['wheel', WHEEL_LEVELS]
  },
  summer: { ventila_conductor: ['driver', VENT_LEVELS], ventila_pasajero: ['passenger', VENT_LEVELS] }
}
// What was left set the last time -> [[key, level]...]; null if never touched
function chosenSeats(val) {
  if (!val.seats) return null
  const known = PREPARED[val.season]
  return Object.keys(val.seats).map((key) => {
    if (!Object.prototype.hasOwnProperty.call(known, key) || known[key][1].indexOf(val.seats[key]) < 0) throw new Error('nivel')
    return [key, val.seats[key]]
  })
}

// Translates one action of the closed list into Home Assistant service calls.
// Preparing the car without a script drives the climate directly (turn_on, the
// target and the seats of the last time); stop switches them off.
// A call may carry `code`: the failure code to report if THAT step fails.
// `schedule` is the one-time climate schedule the car already has, if any.
// Throws Error('accion_desconocida'|'plaza'|'nivel'|'valor'|'estacion') if anything does not fit.
export function translateAction(action, value, settings, schedule) {
  const v = settings.vin
  const id = (suffix) => suffix.replace('V', v)
  const one = (domain, service, entity, data) => [
    { domain, service, body: Object.assign({ entity_id: entity }, data || {}) }
  ]

  switch (action) {
    case 'cerrar': {
      const lock = one('lock', 'lock', id('lock.xpeng_V_door_lock'))
      if (!value || value.guard !== true) return lock
      // X-Guard only after the lock went well, and its failure says so
      return [...lock, Object.assign(one('switch', 'turn_on', id('switch.xpeng_V_x_guard'))[0], { code: 'guard' })]
    }
    case 'abrir':
      return one('lock', 'unlock', id('lock.xpeng_V_door_lock'))
    case 'ventanas_ventilar':
      return one('cover', 'open_cover', id('cover.xpeng_V_windows'))
    case 'ventanas_cerrar':
      return one('cover', 'close_cover', id('cover.xpeng_V_windows'))
    case 'maletero_abrir':
      return one('cover', 'open_cover', id('cover.xpeng_V_trunk'))
    case 'maletero_cerrar':
      return one('cover', 'close_cover', id('cover.xpeng_V_trunk'))
    case 'puerto_abrir':
      return one('cover', 'open_cover', id('cover.xpeng_V_charge_port'))
    case 'puerto_cerrar':
      return one('cover', 'close_cover', id('cover.xpeng_V_charge_port'))
    case 'luces':
      return one('button', 'press', id('button.xpeng_V_flash_lights'))
    case 'claxon':
      return one('button', 'press', id('button.xpeng_V_honk_horn'))
    case 'preparar':
    case 'preparar_parar': {
      const val = value || {}
      if (val.season !== 'winter' && val.season !== 'summer') throw new Error('estacion')
      const script = seasonScripts(settings, val.season)
      const climate = id('climate.xpeng_V_climate')
      const summer = val.season === 'summer'
      const chosen = chosenSeats(val)
      const on = chosen ? chosen.filter((s) => s[1] !== 'Off') : [summer ? ['ventila_conductor', 'Ventilation 3'] : ['asiento_conductor', 'Heat 3']]
      const seats = (level) => on.reduce((out, [key, last]) => out.concat(one('select', 'select_option', id(SUFFIXES[key]), { option: level || last })), [])
      if (action === 'preparar_parar') {
        if (script.stop) return one('script', 'turn_on', script.stop)
        if (script.start) return one('script', 'turn_off', script.start)
        return [...one('climate', 'turn_off', climate), ...seats('Off')]
      }
      if (typeof val.temp !== 'number' || !isFinite(val.temp)) throw new Error('valor')
      const temperature = clampTemp(val.temp)
      // script.turn_on returns at once (it never waits for the script)
      if (script.start) {
        const variables = { temperature }
        if (chosen) variables.seats = chosen.reduce((out, [key, level]) => Object.assign(out, { [PREPARED[val.season][key][0]]: level }), {})
        return one('script', 'turn_on', script.start, { variables })
      }
      return [
        ...one('climate', 'turn_on', climate),
        ...one('climate', 'set_temperature', climate, { temperature }),
        ...seats()
      ]
    }
    case 'programar':
    case 'programar_no': {
      // Once, at the next time the clock shows that hour
      const start = action === 'programar' ? value && /^([01]\d|2[0-3]):[0-5]\d$/.test(value.start) && value.start : schedule && schedule.hora
      if (!start) throw new Error('valor')
      const body = { vehicle_entity_id: id(SUFFIXES.bateria), start_time: start, days_of_week: [], enabled: action === 'programar' }
      return schedule
        ? [{ domain: 'xpeng', service: 'update_hvac_schedule', body: Object.assign({ appointment_id: schedule.id }, body) }]
        : [{ domain: 'xpeng', service: 'create_hvac_schedule', body }]
    }
    case 'desempanar_del_si':
      return one('switch', 'turn_on', id('switch.xpeng_V_front_defrost'))
    case 'desempanar_del_no':
      return one('switch', 'turn_off', id('switch.xpeng_V_front_defrost'))
    case 'desempanar_tra_si':
      return one('switch', 'turn_on', id('switch.xpeng_V_rear_window_defroster'))
    case 'desempanar_tra_no':
      return one('switch', 'turn_off', id('switch.xpeng_V_rear_window_defroster'))
    case 'max_frio_si':
      return one('switch', 'turn_on', id('switch.xpeng_V_maximum_cooling'))
    case 'max_frio_no':
      return one('switch', 'turn_off', id('switch.xpeng_V_maximum_cooling'))
    case 'asiento': {
      const val = value || {}
      const seat = { conductor: 'driver', pasajero: 'passenger', trasero_izq: 'left_rear', trasero_der: 'right_rear' }
      if (!Object.prototype.hasOwnProperty.call(seat, val.plaza)) throw new Error('plaza')
      if (SEAT_LEVELS.indexOf(val.nivel) < 0) throw new Error('nivel')
      return one('select', 'select_option', id(`select.xpeng_V_${seat[val.plaza]}_seat_heating`), {
        option: val.nivel
      })
    }
    case 'ventilar': {
      // Only the two front seats are ventilated
      const val = value || {}
      const seat = { conductor: 'driver', pasajero: 'passenger' }
      if (!Object.prototype.hasOwnProperty.call(seat, val.plaza)) throw new Error('plaza')
      if (VENT_LEVELS.indexOf(val.nivel) < 0) throw new Error('nivel')
      return one('select', 'select_option', id(`select.xpeng_V_${seat[val.plaza]}_seat_ventilation`), { option: val.nivel })
    }
    case 'volante': {
      const val = value || {}
      if (WHEEL_LEVELS.indexOf(val.nivel) < 0) throw new Error('nivel')
      return one('select', 'select_option', id('select.xpeng_V_steering_wheel_heating'), {
        option: val.nivel
      })
    }
    case 'xguard_si':
      return one('switch', 'turn_on', id('switch.xpeng_V_x_guard'))
    case 'xguard_no':
      return one('switch', 'turn_off', id('switch.xpeng_V_x_guard'))
    case 'limite':
      if (CHARGE_LIMITS.indexOf(value) < 0) throw new Error('valor')
      return one('number', 'set_value', id('number.xpeng_V_charge_limit'), { value })
    case 'carga_empezar':
      return one('switch', 'turn_on', id('switch.xpeng_V_charging'))
    case 'carga_parar':
      return one('switch', 'turn_off', id('switch.xpeng_V_charging'))
    case 'cargar':
      // Only one of the answers written in the settings; the script does the rest.
      // `objetivo` is the same value under its Spanish name.
      if (!settings.script_cargar || typeof value !== 'string' || chargeOptions(settings).indexOf(value) < 0) throw new Error('valor')
      return one('script', 'turn_on', settings.script_cargar, { variables: { target: value, objetivo: value } })
    case 'cargar_parar':
      if (!settings.script_cargar) return translateAction('carga_parar', null, settings)
      if (settings.script_cargar_parar) return one('script', 'turn_on', settings.script_cargar_parar)
      // No stop script: cancel the steps still waiting and stop the car itself
      return [...one('script', 'turn_off', settings.script_cargar), ...one('switch', 'turn_off', id('switch.xpeng_V_charging'))]
    case 'boton':
      return [buttonCall(settings.botones, value)]
    case 'actualizar':
      return one('button', 'press', id('button.xpeng_V_force_update'))
    default:
      throw new Error('accion_desconocida')
  }
}

const PROGRAM = ['programar', 'programar_no']

// HA can reject these because of permissions (400/500)
const DENIED_BY_HA = ['abrir', 'maletero_abrir', 'ventanas_ventilar', 'puerto_abrir']

// Runs one action and returns CODES on failure (translated on the watch).
// NEVER retries: a retry could send the order to the car twice.
export async function runAction({ fetchImpl, settings, action, value }) {
  let cases
  let schedule = null
  let others = [] // the schedules there were before creating one
  const readSchedules = (stats) => readState(fetchImpl, settings, SUFFIXES.programa.replace('V', settings.vin), stats)
  if (PROGRAM.indexOf(action) >= 0) {
    // Read now: a schedule that exists is changed, never added to. If it cannot
    // be read nothing is sent.
    try {
      const stats = { http: 0, server: 0 }
      const sensor = await readSchedules(stats)
      if (!sensor) return { ok: false, code: !stats.http ? 'red' : stats.server ? 'ha_error' : 'schedule' }
      schedule = ownSchedule(sensor, settings.programa_id)
      others = schedulesOf(sensor).map((s) => String(s.appointment_id))
    } catch (e) {
      return { ok: false, code: 'token' }
    }
    if (action === 'programar_no' && !(schedule && schedule.activa)) return { ok: true }
  }
  try {
    cases = translateAction(action, value, settings, schedule)
  } catch (e) {
    return { ok: false, code: e.message === 'boton' ? 'button' : 'action' }
  }
  for (const c of cases) {
    let res
    try {
      res = await fetchImpl({
        url: `${settings.ha_url}/api/services/${c.domain}/${c.service}`,
        method: 'POST',
        headers: headers(settings),
        body: JSON.stringify(c.body),
        timeout: TIMEOUT_MS
      })
    } catch (e) {
      return { ok: false, code: c.code || 'no_response' }
    }
    if (res.status === 200) continue
    if (c.code) return { ok: false, code: c.code }
    if (res.status === 401) return { ok: false, code: 'token' }
    const denied = (res.status === 400 || res.status === 500) && DENIED_BY_HA.indexOf(action) >= 0
    return { ok: false, code: denied ? 'ha_not_allowed' : 'ha_error' }
  }
  if (action === 'programar' && !schedule) {
    // The integration has already read the list again: the new one is ours
    const after = await readSchedules({ http: 0, server: 0 }).catch(() => null)
    const made = after && schedulesOf(after).filter((s) => others.indexOf(String(s.appointment_id)) < 0 && addMinutes(s.start_time, 0) === value.start)
    if (made && made.length === 1) return { ok: true, programa_id: String(made[0].appointment_id) }
  }
  return { ok: true }
}

// ---- What the car itself answered ------------------------------------------------
// Home Assistant accepting an order is not the car doing it. The integration
// keeps a counter and the last five answers of the car: an order is followed by
// looking at what was added after it.

// Scripts (and "ask for fresh data") have no single answer of the car
const notFollowed = (action, settings) =>
  PROGRAM.indexOf(action) >= 0 ||
  action === 'boton' || action === 'actualizar' || action === 'cargar' || (action === 'cargar_parar' && !!settings.script_cargar)

const ANSWER_TIMEOUT_MS = 4000
// -> { count, codes } | null (not available: then nothing is promised)
async function readAnswers(fetchImpl, settings) {
  try {
    const res = await fetchImpl({
      url: `${settings.ha_url}/api/states/sensor.xpeng_${settings.vin}_command_feedback`,
      method: 'GET',
      headers: headers(settings),
      timeout: ANSWER_TIMEOUT_MS
    })
    const body = res.status === 200 ? parseBody(res.body) : null
    const a = body && body.attributes
    if (!a || !Number.isInteger(a.count) || body.state === 'unavailable') return null
    return { count: a.count, codes: (Array.isArray(a.recent) ? a.recent : []).map((x) => (x && typeof x.code !== 'object' ? Number(x.code) : NaN)) }
  } catch (e) {
    return null
  }
}

// A counter lower than before: Home Assistant restarted and counts from zero
const addedAfter = (now, since) => {
  const added = now ? (now.count < since ? now.count : now.count - since) : 0
  return added > 0 ? now.codes.slice(-added) : []
}
// An answer without a code says nothing: neither done nor refused
const refused = (codes) => codes.find((c) => !isNaN(c) && c !== 200)

// One order, once. `since` tells the watch that it can ask what the car answered.
export async function sendOrder({ fetchImpl, settings, action, value }) {
  const before = ACTIONS.indexOf(action) < 0 || notFollowed(action, settings) ? null : await readAnswers(fetchImpl, settings)
  const r = await runAction({ fetchImpl, settings, action, value })
  if (!before) return r
  if (r.ok) return { ok: true, since: before.count }
  if (r.code === 'ha_error' || r.code === 'ha_not_allowed') {
    // The integration also fails when the car refuses: then the car's reason wins
    const code = refused(addedAfter(await readAnswers(fetchImpl, settings), before.count))
    if (code !== undefined) return { ok: false, code: 'car', reply: code }
  }
  return r
}

// Waits about 10 s (15 at most, with a slow network) for the answer of the car. Only reads: never sends again.
const WAITS = [400, 800, 1500, 1500, 2000, 2000, 2000]
const MAX_WAIT_MS = 15000
export async function waitAnswer({ fetchImpl, settings, since, pause }) {
  if (!Number.isInteger(since)) return { ok: true, state: 'silent' }
  const wait = pause || ((ms) => new Promise((done) => setTimeout(done, ms)))
  const start = Date.now()
  let seen = 0
  for (const ms of WAITS) {
    if (Date.now() - start > MAX_WAIT_MS) break
    await wait(ms)
    const codes = addedAfter(await readAnswers(fetchImpl, settings), since).filter((c) => !isNaN(c))
    const bad = refused(codes)
    if (bad !== undefined) return { ok: true, state: 'rejected', reply: bad }
    // Orders of several steps: done when a second look adds nothing new
    if (codes.length && codes.length === seen) return { ok: true, state: 'done' }
    seen = codes.length
  }
  return { ok: true, state: seen ? 'done' : 'silent' }
}

// Connection test for the phone settings: GET /api/ (allowed to non-admins).
// Returns codes, translated by the settings page.
export async function testConnection({ fetchImpl, settings }) {
  const val = validateSettings(settings)
  if (!val.ok) return { ok: false, code: Object.values(val.errors)[0] }
  let res
  try {
    res = await fetchImpl({
      url: `${settings.ha_url}/api/`,
      method: 'GET',
      headers: headers(settings),
      timeout: TIMEOUT_MS
    })
  } catch (e) {
    return { ok: false, code: 'err_offline' }
  }
  if (res.status === 401 || res.status === 403) return { ok: false, code: 'err_auth' }
  if (res.status !== 200) return { ok: false, code: 'err_http' }
  return { ok: true, code: 'msg_connection_ok' }
}

// ---- Session: Home Assistant user and password --------------------------------
// The password is used once and then wiped. Only the refresh grant is stored
// (revoked by deleting the user in HA) and the 30-minute access token lives
// in memory only.

const HA_CLIENT = (url) => `${url}/`

function encodeForm(fields) {
  return Object.keys(fields).map((k) => `${k}=${encodeURIComponent(fields[k])}`).join('&')
}

async function requestToken(fetchImpl, url, fields) {
  return fetchImpl({
    url: `${url}/auth/token`,
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: encodeForm(Object.assign({ client_id: HA_CLIENT(url) }, fields)),
    timeout: TIMEOUT_MS
  })
}

// -> {ok, refresh, access, seconds} | {ok:false, code, definitive}
async function loginHA({ fetchImpl, url, user, password }) {
  const json = (path, body) =>
    fetchImpl({
      url: `${url}${path}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      timeout: TIMEOUT_MS
    })
  const rejected = { ok: false, definitive: true, code: 'err_ha_rejected' }
  try {
    let r = await json('/auth/login_flow', { client_id: HA_CLIENT(url), handler: ['homeassistant', null], redirect_uri: HA_CLIENT(url) })
    let c = parseBody(r.body)
    if (r.status !== 200 || !c || !/^[A-Za-z0-9_-]+$/.test(c.flow_id || '')) return rejected
    r = await json(`/auth/login_flow/${c.flow_id}`, { client_id: HA_CLIENT(url), username: user, password })
    c = parseBody(r.body)
    if (r.status !== 200 || !c) return rejected
    if (c.type !== 'create_entry') {
      return {
        ok: false,
        definitive: true,
        code: c.step_id === 'mfa' ? 'err_mfa' : 'err_bad_credentials'
      }
    }
    r = await requestToken(fetchImpl, url, { grant_type: 'authorization_code', code: c.result })
    c = parseBody(r.body)
    if (r.status !== 200 || !c || !c.refresh_token || !c.access_token) return rejected
    return { ok: true, refresh: c.refresh_token, access: c.access_token, seconds: Number(c.expires_in) || 1800 }
  } catch (e) {
    return { ok: false, definitive: false, code: 'err_no_response' }
  }
}

export function createSession({ fetchImpl, storage, now = () => Date.now() }) {
  let access = null // {token, until, refresh, url}
  let inFlight = null // never two logins or renewals at once

  const read = (k) => String(storage.getItem(k) || '')
  const saveAccess = (r, refresh, url) => {
    access = { token: r.access, until: now() + (r.seconds - 60) * 1000, refresh, url }
  }

  async function logIn(a) {
    const password = read('clave_nueva')
    const user = a.usuario // includes the default of a field never touched
    storage.setItem('resultado_prueba', 'msg_connecting')
    const r = await loginHA({ fetchImpl, url: a.ha_url, user, password })
    // A rejected password is never retried on its own (HA could lock the
    // account). If another one was typed meanwhile, that one is kept.
    if ((r.ok || r.definitive) && read('clave_nueva') === password) storage.setItem('clave_nueva', '')
    storage.setItem('resultado_prueba', r.ok ? 'msg_connected' : r.code)
    if (!r.ok) return { error: r.definitive ? 'token' : 'red' }
    // The stored grant stays tied to the address that issued it
    storage.setItem('sesion', JSON.stringify({ url: a.ha_url, refresh: r.refresh }))
    saveAccess(r, r.refresh, a.ha_url)
    return { token: r.access }
  }

  async function renew(s) {
    let r
    try {
      r = await requestToken(fetchImpl, s.url, { grant_type: 'refresh_token', refresh_token: s.refresh })
    } catch (e) {
      return { error: 'red' }
    }
    const c = parseBody(r.body)
    if (r.status === 400 || r.status === 401 || r.status === 403) return { error: 'token' }
    if (r.status !== 200 || !c || !c.access_token) return { error: 'ha' }
    saveAccess({ access: c.access_token, seconds: Number(c.expires_in) || 1800 }, s.refresh, s.url)
    return { token: c.access_token }
  }

  async function resolve(a) {
    if (read('clave_nueva')) return logIn(a)
    const s = parseBody(read('sesion'))
    if (!s || !s.refresh || s.url !== a.ha_url) return { error: 'sin_configurar' }
    if (access && access.refresh === s.refresh && access.url === a.ha_url && now() < access.until) return { token: access.token }
    return renew(s)
  }

  return {
    // -> {settings} ready to use | {error}
    async settings() {
      const a = readSettings(storage)
      // Everything else is validated before any request goes out; an empty
      // address or car ID means 'sin_configurar' with no request at all.
      if (!settingsReady(Object.assign({}, a, { ha_token: 'x' }))) return { error: 'sin_configurar' }
      if (!inFlight) inFlight = resolve(a).then((r) => { inFlight = null; return r }, (e) => { inFlight = null; throw e })
      const r = await inFlight
      return r.error ? { error: r.error } : { settings: Object.assign({}, a, { ha_token: r.token }) }
    },
    forgetAccess() {
      access = null
    },
    // Revokes the grant in HA and wipes it from the phone
    async logout() {
      // First let whatever is running finish, so that grant is revoked too
      if (inFlight) await inFlight.catch(() => null)
      const s = parseBody(read('sesion'))
      access = null
      storage.setItem('sesion', '')
      storage.setItem('clave_nueva', '')
      let revoked = false
      if (s && s.refresh) {
        try {
          const r = await fetchImpl({
            url: `${s.url}/auth/revoke`,
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: encodeForm({ token: s.refresh }),
            timeout: TIMEOUT_MS
          })
          revoked = r.status === 200
        } catch (e) {
          revoked = false
        }
      }
      storage.setItem('resultado_prueba', revoked ? 'msg_disconnected' : 'msg_disconnected_partial')
    }
  }
}
