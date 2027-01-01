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
    return { text: t(lang, 'data_ago', { n: Math.max(1, Math.floor(hours)) }), stale: true }
  }
  return { text: t(lang, 'data_at', { time: `${hh}:${mm}` }), stale: false }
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

// EXACT options of the Home Assistant selects
export const SEAT_OPTIONS = ['Off', 'Heat 1', 'Heat 2', 'Heat 3']
export const WHEEL_OPTIONS = ['Off', 'Low', 'Medium', 'High']

// "Heat 2" -> "Level 2" / "Nivel 2"; anything unknown reads as Off
export function seatLevelText(option, lang) {
  if (option === 'Heat 1' || option === 'Heat 2' || option === 'Heat 3') {
    return t(lang, 'level', { n: option.slice(5) })
  }
  return t(lang, 'off')
}

export function wheelLevelText(option, lang) {
  const key = { Low: 'wheel_low', Medium: 'wheel_med', High: 'wheel_high' }[option]
  return key ? t(lang, key) : t(lang, 'off')
}

export const VENT_OPTIONS = ['Off', 'Ventilation 1', 'Ventilation 2', 'Ventilation 3']

// "Ventilation 2" -> "Level 2" / "Nivel 2"
export function ventLevelText(option, lang) {
  return VENT_OPTIONS.indexOf(option) > 0 ? t(lang, 'level', { n: option.slice(12) }) : t(lang, 'off')
}

export function nextVent(option) {
  return VENT_OPTIONS[(VENT_OPTIONS.indexOf(option) + 1) % VENT_OPTIONS.length]
}

// What is open, most serious first: "Trunk open +1"; null = nothing known to be open
export function openText(d, lang) {
  if (!d) return null
  const doors = d.puertas === 'on' ? (d.abiertas && d.abiertas.length ? d.abiertas.map((p) => `door_${p}`) : ['doors_open']) : []
  const is = (key, text) => (d[key] === 'on' ? [text] : [])
  const open = [...is('capo', 'bonnet_open'), ...is('maletero_abierto', 'trunk_open'), ...doors, ...is('ventanas_abiertas', 'windows_are_open')]
  if (!open.length) return null
  return t(lang, open[0]) + (open.length > 1 ? ` +${open.length - 1}` : '')
}

// Parts to light up on the car picture, which shows the front and the driver side
export function openParts(d) {
  const doors = (d.puertas === 'on' && d.abiertas) || []
  return {
    hood: d.capo === 'on',
    fl: doors.indexOf('conductor') >= 0,
    rl: doors.indexOf('tras_izq') >= 0,
    trunk: d.maletero_abierto === 'on',
    windows: d.ventanas_abiertas === 'on'
  }
}
export const openImage = (model, part) => carImage(model).replace('car-', 'open-').replace('.png', `-${part}.png`)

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

const number = (v) => (v === null || v === undefined || isNaN(v) ? null : Number(v))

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
  const end = new Date((nowMs === undefined ? Date.now() : nowMs) + m * 60000)
  const time = `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`
  return t(lang, 'ready_at', { time, left: minutesText(m, lang) })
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
    const two = (n) => String(n).padStart(2, '0')
    const when = isNaN(w.getTime()) ? '' : `${two(w.getDate())}/${two(w.getMonth() + 1)} ${two(w.getHours())}:${two(w.getMinutes())} · `
    out.push({ serious: false, text: when + said.text, more: when + said.more })
  }
  return out
}
