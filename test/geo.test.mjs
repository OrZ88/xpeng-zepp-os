// Tests for the pure geometry (lib/geo.js) and the watch preferences
import test from 'node:test'
import assert from 'node:assert/strict'
import { distance, bearing, arrowAngle, walkingMinutes, distanceText, validPoint } from '../lib/geo.js'
import { readPrefs, seasonTemp, withTemp, DEFAULT_PREFS } from '../lib/prefs.js'

const A = { lat: 40, lon: -3 }
const near = (a, b, tolerance) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not ${b}`)

test('distance: one degree of latitude, one of longitude, and zero', () => {
  near(distance(A, { lat: 41, lon: -3 }), 111195, 20)
  near(distance(A, { lat: 40, lon: -2 }), 85180, 50)
  assert.equal(distance(A, A), 0)
  near(distance({ lat: 0, lon: 179.9 }, { lat: 0, lon: -179.9 }), 22239, 20) // across the date line
})

test('bearing and arrow: always 0..360, clockwise', () => {
  near(bearing(A, { lat: 41, lon: -3 }), 0, 0.01)
  near(bearing(A, { lat: 40, lon: -2.99 }), 90, 0.1)
  near(bearing(A, { lat: 39, lon: -3 }), 180, 0.01)
  near(bearing(A, { lat: 40, lon: -3.01 }), 270, 0.1)
  assert.equal(arrowAngle(10, 350), 20)
  assert.equal(arrowAngle(0, 90), 270)
  assert.equal(arrowAngle(90, 90), 0)
})

test('walking minutes and distance texts', () => {
  assert.equal(walkingMinutes(650), 12)
  assert.equal(walkingMinutes(30), 1)
  assert.equal(distanceText(648, 'en'), '650 m')
  assert.equal(distanceText(996, 'en'), '1.0 km')
  assert.equal(distanceText(1234, 'en'), '1.2 km')
  assert.equal(distanceText(1234, 'es'), '1,2 km')
  assert.equal(distanceText(123456, 'es'), '123 km')
})

test('validPoint: nothing odd gets through', () => {
  assert.equal(validPoint(A), true)
  for (const p of [null, {}, { lat: null, lon: null }, { lat: NaN, lon: 1 }, { lat: 91, lon: 0 }, { lat: 1, lon: 181 }, { lat: 0, lon: 0 }, { lat: '40', lon: '-3' }]) {
    assert.equal(validPoint(p), false)
  }
})

test('preferences: defaults for anything odd, temperatures in range', () => {
  for (const raw of [null, '', 'not json', '[]', 'null', '5', {}]) assert.deepEqual(readPrefs(raw), DEFAULT_PREFS)
  assert.deepEqual(readPrefs('{"season":"autumn","tWinter":"hot","tSummer":50,"guardOnLock":"yes"}'), { season: 'winter', tWinter: 23, tSummer: 32.5, guardOnLock: false })
  const p = readPrefs({ season: 'summer' })
  assert.equal(seasonTemp(p), 20)
  assert.deepEqual(withTemp(p, 1), Object.assign({}, p, { tSummer: 21 }))
  assert.equal(p.tSummer, 20, 'the original is not touched')
  assert.equal(withTemp(readPrefs({ tWinter: 32.5 }), 1).tWinter, 32.5)
})
