// Tests for the pure formatting module (lib/format.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  kmText,
  groupDigits,
  batteryColor,
  dataTime,
  minutesText,
  decimalNumber,
  clampTemp,
  targetTempText,
  insideTempText,
  seatLevelText,
  wheelLevelText,
  nextSeat,
  nextWheel,
  SEAT_OPTIONS,
  WHEEL_OPTIONS,
  COLORS
} from '../lib/format.js'

test('odometer with thousands grouping per language', () => {
  assert.equal(kmText(13290.4, 'es'), '13.290 km')
  assert.equal(kmText(13290.4, 'en'), '13,290 km')
  assert.equal(kmText(999, 'es'), '999 km')
  assert.equal(kmText(1234567, 'en'), '1,234,567 km')
  assert.equal(kmText(null, 'en'), '-- km')
  assert.equal(kmText(null, 'es'), '-- km')
  assert.equal(groupDigits(0, 'es'), '0')
})

test('battery color: green >20, orange 11-20, red <=10', () => {
  assert.equal(batteryColor(92), COLORS.GREEN)
  assert.equal(batteryColor(21), COLORS.GREEN)
  assert.equal(batteryColor(20), COLORS.ORANGE)
  assert.equal(batteryColor(11), COLORS.ORANGE)
  assert.equal(batteryColor(10), COLORS.RED)
  assert.equal(batteryColor(3), COLORS.RED)
  assert.equal(batteryColor(null), COLORS.GRAY)
})

test('data time: "Data at HH:MM" locally, "N h ago" past 2 h, per language', () => {
  const now = new Date('2027-01-01T13:02:00').getTime()
  const iso = new Date('2027-01-01T12:58:00Z').toISOString()
  const freshEn = dataTime(iso, now, 'en')
  assert.equal(freshEn.stale, false)
  assert.match(freshEn.text, /^Data at \d{2}:\d{2}$/)
  assert.match(dataTime(iso, now, 'es').text, /^Dato de las \d{2}:\d{2}$/)

  const oldIso = new Date('2027-01-01T08:00:00Z').toISOString()
  const oldEn = dataTime(oldIso, now, 'en')
  assert.equal(oldEn.stale, true)
  assert.match(oldEn.text, /^Data from \d+ h ago$/)
  assert.match(dataTime(oldIso, now, 'es').text, /^Dato de hace \d+ h$/)
  assert.equal(dataTime(null, now, 'en').text, 'No data')
  assert.equal(dataTime('garbage', now, 'es').text, 'Sin datos')
})

test('remaining charge time in readable form', () => {
  assert.equal(minutesText(80, 'en'), '1 h 20 min')
  assert.equal(minutesText(80, 'es'), '1 h 20 min')
  assert.equal(minutesText(60, 'en'), '1 h')
  assert.equal(minutesText(45, 'es'), '45 min')
  assert.equal(minutesText(0, 'en'), '0 min')
  assert.equal(minutesText(null, 'en'), '—')
  assert.equal(minutesText(-5, 'en'), '—')
})

test('decimal separator follows the language', () => {
  assert.equal(decimalNumber(7.44, 1, 'es'), '7,4')
  assert.equal(decimalNumber(7.44, 1, 'en'), '7.4')
  assert.equal(decimalNumber(12, 0, 'es'), '12')
  assert.equal(decimalNumber(null, 'es'), null)
})

test('target temperature: 15.5..32.5 in 0.5 steps', () => {
  assert.equal(clampTemp(19.4), 19.5)
  assert.equal(clampTemp(19.2), 19.0)
  assert.equal(clampTemp(14), 15.5)
  assert.equal(clampTemp(33), 32.5)
  assert.equal(clampTemp(23), 23)
  assert.equal(targetTempText(23, 'en'), '23°')
  assert.equal(targetTempText(19.5, 'es'), '19,5°')
  assert.equal(targetTempText(19.5, 'en'), '19.5°')
  assert.equal(targetTempText(null, 'es'), '--°')
})

test('interior temperature per language', () => {
  assert.equal(insideTempText(19.26, 'es'), '19,3 °C')
  assert.equal(insideTempText(19.26, 'en'), '19.3 °C')
  assert.equal(insideTempText(19, 'en'), '19 °C')
  assert.equal(insideTempText(null, 'es'), '-- °C')
})

test('seat and wheel levels in both languages', () => {
  assert.equal(seatLevelText('Off', 'en'), 'Off')
  assert.equal(seatLevelText('Off', 'es'), 'Apagado')
  assert.equal(seatLevelText('Heat 1', 'en'), 'Level 1')
  assert.equal(seatLevelText('Heat 2', 'es'), 'Nivel 2')
  assert.equal(seatLevelText('Heat 3', 'es'), 'Nivel 3')
  assert.equal(seatLevelText('anything', 'en'), 'Off')
  assert.equal(wheelLevelText('Low', 'es'), 'Bajo')
  assert.equal(wheelLevelText('Low', 'en'), 'Low')
  assert.equal(wheelLevelText('Medium', 'es'), 'Medio')
  assert.equal(wheelLevelText('Medium', 'en'), 'Med')
  assert.equal(wheelLevelText('High', 'es'), 'Alto')
  assert.equal(wheelLevelText('High', 'en'), 'High')
  assert.equal(wheelLevelText('Off', 'es'), 'Apagado')
  assert.deepEqual(SEAT_OPTIONS, ['Off', 'Heat 1', 'Heat 2', 'Heat 3'])
  assert.deepEqual(WHEEL_OPTIONS, ['Off', 'Low', 'Medium', 'High'])
})

test('level cycles with one tap', () => {
  assert.equal(nextSeat('Off'), 'Heat 1')
  assert.equal(nextSeat('Heat 1'), 'Heat 2')
  assert.equal(nextSeat('Heat 3'), 'Off')
  assert.equal(nextWheel('Off'), 'Low')
  assert.equal(nextWheel('Medium'), 'High')
  assert.equal(nextWheel('High'), 'Off')
})
