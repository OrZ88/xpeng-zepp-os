// Watch preferences (pure). They only live on the watch and never send an
// order to the car. Anything odd in the storage becomes the default.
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
