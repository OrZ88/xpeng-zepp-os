// Pure formatting: no network, no watch APIs. Runs in node (tests) and on Zepp OS.
import { t } from './i18n.js'
import { readMessage, messageTime } from './messages.js'

// Picture of the car chosen in the phone settings
export const MODELS = ['g6', 'g9', 'p7']
// Setting: 'auto' follows the "XPENG G6" that Home Assistant publishes
export const MODEL_CHOICES = ['auto'].concat(MODELS)
export function modelFrom(text) {
  const m = /\b(g6|g9|p7)/i.exec(String(text || ''))
  return m ? m[1].toLowerCase() : null
}
export const carImage = (model) => `car-${MODELS.indexOf(model) < 0 ? MODELS[0] : model}.png`

// Answers to "How much do you want to charge?": '75' -> '75%', 'work' -> 'Work'
export const chargeOptionText = (o) => (/^\d+$/.test(o) ? `${o}%` : o.charAt(0).toUpperCase() + o.slice(1))

const number = (v) => (v === null || v === undefined || isNaN(v) ? null : Number(v))

// Palette of the approved design (480x480 mock-up)
export const COLORS = {
  BACKGROUND: 0x000000,
  CIRCLE: 0x1c1c1e,
  TEXT: 0xffffff,
  GRAY: 0x9ca3af,
  CLOCK: 0xdddddd,
  GREEN: 0x4ade80,
  ORANGE: 0xfb923c,
  RED: 0xef4444,
  ALERT: 0xf87171,
  BLUE: 0x60a5fa,
  DARK: 0x111111
}

// Thousands grouping: 'es' uses dots (13.290), 'en' uses commas (13,290)
export function groupDigits(n, lang) {
  const sep = lang === 'es' ? '.' : ','
  const neg = n < 0
  let s = String(Math.abs(Math.round(n)))
  let out = ''
  while (s.length > 3) {
    out = sep + s.slice(-3) + out
    s = s.slice(0, -3)
  }
  return (neg ? '-' : '') + s + out
}

// 13290.4 -> "13.290 km"  (null -> "-- km")
export function kmText(km, lang) {
  if (km === null || km === undefined || isNaN(km)) return t(lang, 'no_value_km')
  return t(lang, 'km', { n: groupDigits(Math.round(Number(km)), lang) })
}

// Battery color: green >20, orange 11-20, red <=10
export function batteryColor(pct) {
  if (pct === null || pct === undefined || isNaN(pct)) return COLORS.GRAY
  if (pct <= 10) return COLORS.RED
  if (pct <= 20) return COLORS.ORANGE
  return COLORS.GREEN
}

// "Data at 12:58" in local time; older than 2 h -> "Data from N h ago" and
// stale=true (shown in orange)
export function dataTime(isoUtc, nowMs, lang) {
  const now = nowMs === undefined ? Date.now() : nowMs
  const time = Date.parse(isoUtc)
  if (!isoUtc || isNaN(time)) return { text: t(lang, 'no_data'), stale: false }
  const d = new Date(time)
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const hours = (now - time) / 3600000
  if (hours > 2) {
    const n = Math.max(1, Math.floor(hours))
    return { text: t(lang, 'data_ago', { n }), stale: true, hours: n }
  }
  return { text: t(lang, 'data_at', { time: `${hh}:${mm}` }), stale: false, clock: `${hh}:${mm}` }
}

// "Position from 11:20" / "Position from 3 h ago"; '' without a valid time
export function positionTime(iso, nowMs, lang) {
  const time = Date.parse(iso)
  if (!iso || isNaN(time)) return ''
  const hours = ((nowMs === undefined ? Date.now() : nowMs) - time) / 3600000
  if (hours >= 12) return t(lang, 'parked_old', { n: Math.floor(hours) })
  const d = new Date(time)
  return t(lang, 'parked_at', { time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` })
}

// 80 -> "1 h 20 min"; 45 -> "45 min"; 60 -> "1 h"; null -> "—"
export function minutesText(min, lang) {
  if (min === null || min === undefined || isNaN(min) || min < 0) return '—'
  const m = Math.round(Number(min))
  const h = Math.floor(m / 60)
  const r = m % 60
  if (h === 0) return `${r} ${t(lang, 'min_short')}`
  if (r === 0) return `${h} ${t(lang, 'hour_short')}`
  return `${h} ${t(lang, 'hour_short')} ${r} ${t(lang, 'min_short')}`
}

// 7.4 -> "7,4" (es) / "7.4" (en); null without a valid number
export function decimalNumber(v, decimals, lang) {
  if (v === null || v === undefined || isNaN(v)) return null
  const n = Number(v)
  const s = n.toFixed(decimals === undefined ? 1 : decimals)
  return lang === 'es' ? s.replace('.', ',') : s
}

// Clamp to 15.5..32.5 in 0.5 steps
export function clampTemp(v) {
  let temp = Number(v)
  if (isNaN(temp)) temp = 20
  temp = Math.round(temp * 2) / 2
  if (temp < 15.5) temp = 15.5
  if (temp > 32.5) temp = 32.5
  return temp
}

// 23 -> "23°"; 19.5 -> "19,5°" (es) / "19.5°" (en)
export function targetTempText(v, lang) {
  if (v === null || v === undefined || isNaN(v)) return t(lang, 'no_value_deg')
  const n = clampTemp(v)
  const s = n % 1 === 0 ? String(n) : n.toFixed(1)
  return `${lang === 'es' ? s.replace('.', ',') : s}°`
}

// 19 -> "19 °C" (interior temperature)
export function insideTempText(v, lang) {
  if (v === null || v === undefined || isNaN(v)) return t(lang, 'no_value_temp')
  const n = Math.round(Number(v) * 10) / 10
  const s = n % 1 === 0 ? String(n) : n.toFixed(1)
  return `${lang === 'es' ? s.replace('.', ',') : s} ${t(lang, 'temp_unit')}`
}

// EXACT options of the Home Assistant selects, from off to the strongest
export const SEAT_OPTIONS = ['Off', 'Heat 1', 'Heat 2', 'Heat 3']
export const WHEEL_OPTIONS = ['Off', 'Low', 'Medium', 'High']
export const VENT_OPTIONS = ['Off', 'Ventilation 1', 'Ventilation 2', 'Ventilation 3']

// 0..3, the number of bars lit
export const levelOf = (options, option) => Math.max(0, options.indexOf(option))

export function nextVent(option) {
  return VENT_OPTIONS[(VENT_OPTIONS.indexOf(option) + 1) % VENT_OPTIONS.length]
}

// What is open, most serious first, as i18n keys
export function openKeys(d) {
  if (!d) return []
  const doors = d.puertas === 'on' ? (d.abiertas && d.abiertas.length ? d.abiertas.map((p) => `door_${p}`) : ['doors_open']) : []
  const is = (key, text) => (d[key] === 'on' ? [text] : [])
  return [...is('capo', 'bonnet_open'), ...is('maletero_abierto', 'trunk_open'), ...doors, ...is('ventanas_abiertas', 'windows_are_open')]
}

// "Trunk open", "2 open"; null = nothing known to be open
export function openText(d, lang) {
  const open = openKeys(d)
  return !open.length ? null : open.length === 1 ? t(lang, open[0]) : t(lang, 'n_open', { n: open.length })
}

// Parts to light up on the car picture: it shows the front and the passenger
// side; the driver door peeks out behind the windshield. The rear left one is
// hidden: only the text tells it.
export function openParts(d) {
  const doors = ((d || {}).puertas === 'on' && d.abiertas) || []
  return {
    hood: !!d && d.capo === 'on',
    lf: doors.indexOf('conductor') >= 0,
    rf: doors.indexOf('pasajero') >= 0,
    rr: doors.indexOf('tras_der') >= 0,
    trunk: !!d && d.maletero_abierto === 'on',
    windows: !!d && d.ventanas_abiertas === 'on'
  }
}

// Is the car being heated or cooled? Its own climate counts too: it may have
// been started at the programmed time, or from the phone.
export function preparing(d) {
  if (!d) return null
  if (d.calentando === 'on' || (d.clima && d.clima.estado && d.clima.estado !== 'off')) return 'on'
  return d.calentando === undefined ? null : d.calentando
}

// The cable: 'on' charging, 'end' finished, 'in' plugged in and waiting, null
// not plugged in or not known
export function plugState(d) {
  if (!d) return null
  if (d.cargando === 'on') return 'on'
  if (d.enchufado !== 'on') return null
  return number(d.limite) !== null && number(d.bateria) !== null && d.bateria >= d.limite ? 'end' : 'in'
}

// Everything the picture shows, all at once
export function carState(d, season) {
  const on = preparing(d) === 'on'
  return { heat: on && season !== 'summer', cool: on && season === 'summer', guard: !!d && d.xguard === 'on', open: openParts(d), plug: plugState(d) }
}

const two = (n) => String(n).padStart(2, '0')
const clock = (ms) => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}` }

// The one or two things that matter now, with their color; [] when all is quiet
export function stateBits(d, season, target, nowMs, lang) {
  const now = nowMs === undefined ? Date.now() : nowMs
  const out = []
  const open = openKeys(d).length
  if (open) out.push({ text: openText(d, lang), color: COLORS.ALERT })
  if (open === 1) return out
  if (preparing(d) === 'on') {
    const c = d.clima || {}
    const goal = number(c.objetivo) === null ? target : c.objetivo
    const inside = number(c.actual)
    const text = inside === null ? t(lang, season === 'summer' ? 'cooling_to' : 'heating_to', { temp: targetTempText(goal, lang) })
      : reached(inside, goal, season) ? t(lang, 'ready_go') : `${Math.round(inside)}° → ${targetTempText(goal, lang)}`
    out.push({ text, color: season === 'summer' ? COLORS.BLUE : COLORS.ORANGE })
  }
  if (d && d.cargando === 'on') {
    const m = number(d.restante)
    out.push({ text: m > 0 ? t(lang, 'ready_short', { time: clock(now + m * 60000) }) : t(lang, 'charging'), color: COLORS.GREEN })
  }
  return out.slice(0, 2)
}

// ---- Preparing the car ----

export const reached = (inside, goal, season) =>
  number(inside) !== null && number(goal) !== null && (season === 'summer' ? inside <= goal + 0.5 : inside >= goal - 0.5)

// Follows the temperature from the first time it is seen on: { at, from, done }
// (done: the notice was already given). null when the car is not being prepared.
const RISE_MAX_MS = 3 * 3600000
export function followRise(rise, d, season, target, now) {
  const inside = d && d.clima ? number(d.clima.actual) : null
  if (preparing(d) !== 'on') return null
  const old = rise && rise.season === season && now - rise.at < RISE_MAX_MS && now >= rise.at ? rise : null
  if (inside === null) return old
  const goal = number(d.clima.objetivo) === null ? target : d.clima.objetivo
  const there = reached(inside, goal, season)
  if (!old) return { at: now, from: inside, season, done: there }
  return there && !old.done ? Object.assign({}, old, { done: true, tell: true }) : Object.assign({}, old, { tell: false })
}

// How much of the way is done, 0..100
export function riseLevel(rise, inside, goal) {
  if (!rise || number(inside) === null || number(goal) === null) return 0
  const way = goal - rise.from
  return Math.abs(way) < 0.5 ? 100 : Math.max(2, Math.min(100, (100 * (inside - rise.from)) / way))
}

// When it will be there: the usual time at first, then how fast it is going. The
// first degrees are the quick ones, so the rest never counts as faster than usual.
export function riseEnd(rise, inside, goal, now, lang) {
  if (!rise || number(inside) === null || number(goal) === null) return null
  const gone = now - rise.at
  const moved = (inside - rise.from) * Math.sign(goal - rise.from)
  if (moved < 0) return null
  const rest = Math.abs(goal - inside)
  const left = gone < 120000 || moved < 1 ? minutesTo(goal, rise.from) * 60000 - gone : Math.max((rest * gone) / moved, rest * 90000)
  if (left < 60000) return null
  return left > 2 * 3600000 ? null : t(lang, 'temp_at', { temp: targetTempText(goal, lang), time: clock(now + left) })
}

// ---- How long it takes ----
// From a month of a real G6 in winter, outside at 2 to 14 degrees: 2 degrees in 7
// minutes, 4 in 7, 8 in 9 to 12, three out of four times. This is a bit longer.
export const MIN_AHEAD = 5
export const MAX_AHEAD = 25
export function minutesTo(goal, inside) {
  if (number(goal) === null || number(inside) === null) return 20
  return Math.max(MIN_AHEAD, Math.min(MAX_AHEAD, Math.round(4 + 1.5 * Math.abs(goal - inside))))
}
// The car is told when to START, maybe the night before: in winter the cabin will
// have cooled down by then, towards some 13 degrees and a third of the way in 3 hours.
export function minutesBefore(hhmm, goal, inside, season, now) {
  const at = /^(\d{1,2}):(\d{2})/.exec(hhmm)
  if (!at || number(inside) === null) return minutesTo(goal, null)
  const d = new Date(now)
  const wait = (((Number(at[1]) - d.getHours()) * 60 + Number(at[2]) - d.getMinutes() + 1440) % 1440) / 60
  const then = season === 'summer' || inside < 13 ? inside : 13 + (inside - 13) * Math.exp(-wait / 8)
  // Already there: the shortest time
  if (reached(then, goal, season)) return MIN_AHEAD
  return minutesTo(goal, then)
}

// ---- The hour the car has to be ready at ----
export function addMinutes(hhmm, min) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ''))
  if (!m) return null
  const all = (((Number(m[1]) * 60 + Number(m[2]) + min) % 1440) + 1440) % 1440
  return `${two(Math.floor(all / 60))}:${two(all % 60)}`
}
// 06:00 -> 6:00
export const hourText = (hhmm) => String(hhmm || '').replace(/^0(\d)/, '$1')
// The hour it will be ready, or null when nothing is programmed
export const readyHour = (programa) => (programa && programa.activa ? programa.lista || addMinutes(programa.hora, 20) : null)

// Off -> 1 -> 2 -> 3 -> Off (in the HA options)
export function nextSeat(option) {
  const i = SEAT_OPTIONS.indexOf(option)
  return SEAT_OPTIONS[(i + 1) % SEAT_OPTIONS.length]
}

// Off -> Low -> Medium -> High -> Off
export function nextWheel(option) {
  const i = WHEEL_OPTIONS.indexOf(option)
  return WHEEL_OPTIONS[(i + 1) % WHEEL_OPTIONS.length]
}

// Charging now: "7,2 kW · 32 A"
export function chargeNowText(d, lang) {
  const kw = decimalNumber(d.potencia, 1, lang)
  const amps = number(d.corriente)
  return [kw === null ? null : `${kw} kW`, amps === null ? null : `${Math.round(amps)} A`].filter(Boolean).join(' · ')
}

// "Ready at 06:40 · 1 h 35 min"; without a time yet, just "Charging"
export function chargeEndText(minutes, nowMs, lang) {
  const m = number(minutes)
  if (!m || m < 0) return t(lang, 'charging')
  return t(lang, 'ready_at', { time: clock((nowMs === undefined ? Date.now() : nowMs) + m * 60000), left: minutesText(m, lang) })
}

// "Last: 7,7 kWh · +51 km"
export function lastChargeText(d, lang) {
  const kwh = decimalNumber(d.ultima_energia, 1, lang)
  if (kwh === null) return ''
  const km = number(d.ultima_autonomia)
  return t(lang, 'last_charge', { n: `${kwh} kWh${km === null ? '' : ` · +${Math.round(km)} km`}` })
}

// Warnings in the order they matter. Tires: front left, front right, rear left,
// rear right, in bar; low = under 2.1 or 0.3 less than its pair.
const TIRES = ['tire_fl', 'tire_fr', 'tire_rl', 'tire_rr']
export function warningTexts(d, lang) {
  const out = []
  const tires = d.ruedas || []
  tires.forEach((v, n) => {
    const pair = tires[n ^ 1]
    if (number(v) === null) return
    if (v < 2.1 || (number(pair) !== null && pair - v >= 0.3)) {
      out.push({ serious: true, text: t(lang, 'tire_low', { which: t(lang, TIRES[n]), n: decimalNumber(v, 1, lang) }) })
    }
  })
  const km = number(d.revision_km)
  if (number(d.revision) !== null && d.revision <= 30) out.push({ serious: true, text: t(lang, 'maintenance_in', { n: Math.max(0, Math.round(d.revision)) }) })
  else if (km !== null && km <= 1000) out.push({ serious: true, text: t(lang, 'maintenance_km', { n: Math.max(0, Math.round(km)) }) })
  if (d.actualizacion) out.push({ serious: false, text: t(lang, 'update_ready', { v: d.actualizacion }) })
  for (const m of d.mensajes || []) {
    const w = new Date(messageTime(m.texto, m.hora))
    const said = readMessage(m.texto, lang)
    if (!said) continue // nothing to do about it
    const when = isNaN(w.getTime()) ? '' : `${two(w.getDate())}/${two(w.getMonth() + 1)} ${two(w.getHours())}:${two(w.getMinutes())} · `
    out.push({ serious: false, text: when + said.text, more: when + said.more })
  }
  return out
}
