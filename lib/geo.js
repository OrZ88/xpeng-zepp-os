// Pure geometry for "Find the car": straight line, never a route.
const RAD = Math.PI / 180
const EARTH_M = 6371000

export const validPoint = (p) =>
  !!p && typeof p.lat === 'number' && typeof p.lon === 'number' &&
  isFinite(p.lat) && isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 &&
  !(p.lat === 0 && p.lon === 0)

// Meters between two {lat, lon} (haversine)
export function distance(a, b) {
  const dLat = (b.lat - a.lat) * RAD
  const dLon = (b.lon - a.lon) * RAD
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_M * Math.asin(Math.min(1, Math.sqrt(h)))
}

// Direction from a to b: 0 = north, clockwise, 0..360
export function bearing(a, b) {
  const dLon = (b.lon - a.lon) * RAD
  const y = Math.sin(dLon) * Math.cos(b.lat * RAD)
  const x = Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) - Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos(dLon)
  return (Math.atan2(y, x) / RAD + 360) % 360
}

// Where the arrow points on the watch when its 12 o'clock looks at `heading`
export const arrowAngle = (toCar, heading) => (((toCar - heading) % 360) + 360) % 360

// Streets are longer than the straight line (x1.3) at 75 m per minute
export const walkingMinutes = (meters) => Math.ceil((meters * 1.3) / 75)

// 648 -> "650 m"; 1234 -> "1.2 km" ("1,2 km" in Spanish)
export function distanceText(meters, lang) {
  const m = Math.round(meters / 10) * 10
  if (m < 1000) return `${m} m`
  const km = meters < 99500 ? (meters / 1000).toFixed(1) : String(Math.round(meters / 1000))
  return `${lang === 'es' ? km.replace('.', ',') : km} km`
}
