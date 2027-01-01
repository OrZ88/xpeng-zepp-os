// Preferences: season, its temperatures and X-Guard on lock (pure). They are
// chosen on the phone; the watch keeps a copy to start at once. Anything odd in
// the storage becomes the default.
import { clampTemp } from './format.js'

export const DEFAULT_PREFS = { season: 'winter', tWinter: 23, tSummer: 20, guardOnLock: false }

export function readPrefs(raw) {
  let p = raw
  if (typeof raw === 'string') {
    try {
      p = JSON.parse(raw)
    } catch (e) {
      p = null
    }
  }
  p = p && typeof p === 'object' ? p : {}
  const temp = (v, fallback) => (typeof v === 'number' && isFinite(v) ? clampTemp(v) : fallback)
  return {
    season: p.season === 'summer' ? 'summer' : 'winter',
    tWinter: temp(p.tWinter, DEFAULT_PREFS.tWinter),
    tSummer: temp(p.tSummer, DEFAULT_PREFS.tSummer),
    guardOnLock: p.guardOnLock === true
  }
}

export const seasonTemp = (p) => (p.season === 'summer' ? p.tSummer : p.tWinter)

export function withTemp(p, delta) {
  const key = p.season === 'summer' ? 'tSummer' : 'tWinter'
  return Object.assign({}, p, { [key]: clampTemp(p[key] + delta) })
}

// ---- On the phone: one setting each, as text ----

const KEYS = { season: 'temporada', tWinter: 'temp_invierno', tSummer: 'temp_verano', guardOnLock: 'guard_al_cerrar' }
const written = (storage, key) => {
  const v = storage.getItem(KEYS[key])
  return v === null || v === undefined || v === '' ? null : String(v)
}

export function phonePrefs(storage) {
  return readPrefs({
    season: written(storage, 'season'),
    tWinter: Number(written(storage, 'tWinter') || NaN),
    tSummer: Number(written(storage, 'tSummer') || NaN),
    guardOnLock: written(storage, 'guardOnLock') === '1'
  })
}

// Writes only the keys it is given, so that what was never chosen stays missing
export function savePhonePrefs(storage, prefs, onlyMissing) {
  for (const key of Object.keys(KEYS)) {
    if (prefs[key] === undefined) continue
    if (onlyMissing && written(storage, key) !== null) continue
    storage.setItem(KEYS[key], typeof prefs[key] === 'boolean' ? (prefs[key] ? '1' : '0') : String(prefs[key]))
  }
}
