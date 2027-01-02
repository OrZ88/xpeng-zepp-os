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
  levelOf,
  nextSeat,
  nextWheel,
  SEAT_OPTIONS,
  WHEEL_OPTIONS,
  COLORS,
  carState, openText, stateBits, plugState, preparing, followRise, riseLevel, riseEnd, addMinutes, hourText, readyHour, minutesTo, minutesBefore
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

test('levels as bars', () => {
  assert.deepEqual(SEAT_OPTIONS.map((o) => levelOf(SEAT_OPTIONS, o)), [0, 1, 2, 3])
  assert.equal(levelOf(WHEEL_OPTIONS, 'High'), 3)
  assert.equal(levelOf(WHEEL_OPTIONS, 'anything'), 0)
})

test('the car shows everything at once; only heat and cool exclude each other', () => {
  const d = { calentando: 'on', xguard: 'on', cargando: 'on', enchufado: 'on', puertas: 'on', abiertas: ['conductor', 'tras_izq'], maletero_abierto: 'on' }
  const s = carState(d, 'winter')
  assert.ok(s.heat && !s.cool && s.guard && s.open.lf && s.open.trunk && !s.open.rf && !s.open.rr && !s.open.hood)
  assert.equal(s.plug, 'on')
  assert.ok(carState(d, 'summer').cool)
  assert.deepEqual(carState({}, 'winter'), { heat: false, cool: false, guard: false, open: { hood: false, lf: false, rf: false, rr: false, trunk: false, windows: false }, plug: null })
  assert.equal(openText(d, 'es'), '3 abiertos')
})

test('plugged in is not charging; not known is not unplugged nor plugged', () => {
  assert.equal(plugState({ cargando: 'off', enchufado: 'on', bateria: 60, limite: 80 }), 'in')
  assert.equal(plugState({ cargando: 'off', enchufado: 'on', bateria: 80, limite: 80 }), 'end')
  assert.equal(plugState({ cargando: 'off', enchufado: null }), null)
})

test('the climate of the car counts as preparing, whoever started it', () => {
  assert.equal(preparing({ calentando: 'off', clima: { estado: 'heat_cool' } }), 'on')
  assert.equal(preparing({ calentando: 'off', clima: { estado: 'off' } }), 'off')
  assert.equal(preparing({ calentando: null, clima: null }), null)
  assert.equal(preparing({}), null)
})

test('the line says up to two things', () => {
  const now = new Date(2027, 0, 2, 11, 0).getTime()
  const d = { calentando: 'on', clima: { estado: 'heat_cool', actual: 14.2, objetivo: 23 }, cargando: 'on', restante: 59 }
  assert.deepEqual(stateBits(d, 'winter', 20, now, 'es').map((b) => b.text), ['14° → 23°', 'lista 11:59'])
  assert.deepEqual(stateBits(Object.assign({ capo: 'on', maletero_abierto: 'on' }, d), 'winter', 20, now, 'es').map((b) => b.text), ['2 abiertos', '14° → 23°'])
  assert.deepEqual(stateBits(Object.assign({ capo: 'on' }, d), 'winter', 20, now, 'es').map((b) => b.text), ['Capó abierto'])
  assert.deepEqual(stateBits({ calentando: 'off', cargando: 'off' }, 'winter', 20, now, 'es'), [])
})

test('the temperature is followed: the usual time first, then the real one, one notice', () => {
  const at = (actual) => ({ calentando: 'on', clima: { estado: 'heat_cool', actual, objetivo: 23 } })
  const M = 60000
  const T0 = new Date(2027, 0, 2, 10, 24).getTime()
  let r = followRise(null, at(6), 'winter', 20, T0)
  assert.equal(riseEnd(r, 6, 23, T0 + M, 'es'), '23° a las 10:49') // the usual time for 17 degrees
  r = followRise(r, at(11), 'winter', 20, T0 + 4 * M)
  assert.equal(r.from, 6)
  assert.equal(riseEnd(r, 11, 23, T0 + 4 * M, 'es'), '23° a las 10:46') // 5 degrees in 4 min; the 12 to go are slower
  assert.equal(Math.round(riseLevel(r, 11, 23)), 29)
  assert.ok(!r.tell)
  r = followRise(r, at(22.6), 'winter', 20, T0 + 14 * M)
  assert.ok(r.tell && r.done)
  assert.ok(!followRise(r, at(23), 'winter', 20, T0 + 15 * M).tell, 'only once')
  assert.equal(followRise(r, { calentando: 'off', clima: { estado: 'off', actual: 23 } }, 'winter', 20, T0 + 16 * M), null)
  assert.ok(!followRise(null, at(23), 'winter', 20, T0).tell, 'already warm when first seen: nothing to tell')
  // cooling goes down
  const c = followRise(null, { calentando: 'on', clima: { estado: 'heat_cool', actual: 34, objetivo: 20 } }, 'summer', 20, T0)
  assert.equal(riseLevel(c, 27, 20), 50)
  assert.ok(riseEnd(c, 27, 20, T0 + 5 * M, 'es'))
  assert.equal(riseEnd(c, 36, 20, T0 + 5 * M, 'es'), null, 'going the wrong way')
})

test('how long it takes: by the degrees to go, never a fixed time', () => {
  assert.deepEqual([[22, 20], [22, 14], [22, 8], [22, 22], [20, 34], [22, null]].map(([goal, inside]) => minutesTo(goal, inside)), [7, 16, 25, 5, 25, 20])
  const now = new Date(2027, 0, 2, 23, 0).getTime()
  const before = (hour, inside, season = 'winter') => minutesBefore(hour, 22, inside, season, now)
  assert.equal(before('23:10', 20), 7, 'in a while: as it is now')
  assert.equal(before('07:00', 20), 14, 'tomorrow: it will have cooled down')
  assert.equal(before('07:00', 8), 25, 'already colder than the garage: as it is')
  assert.equal(before('23:10', 23), 5, 'warmer than wanted')
  assert.equal(before('07:00', 30, 'summer'), 16)
  assert.equal(before('07:00', null), 20)
  assert.equal(readyHour({ hora: '07:46', activa: true, lista: '08:00' }), '08:00')
  assert.equal(readyHour({ hora: '07:40', activa: true }), '08:00')
  assert.equal(readyHour({ hora: '07:46', activa: false, lista: '08:00' }), null)
})

test('hours around midnight', () => {
  assert.equal(addMinutes('00:10', -20), '23:50')
  assert.equal(addMinutes('23:50', 20), '00:10')
  assert.equal(addMinutes('nonsense', 5), null)
  assert.equal(hourText('06:00'), '6:00')
  assert.equal(hourText('00:10'), '0:10')
  assert.equal(readyHour({ hora: '05:40', activa: true }), '06:00')
  assert.equal(readyHour({ hora: '05:40', activa: false }), null)
})

test('level cycles with one tap', () => {
  assert.equal(nextSeat('Off'), 'Heat 1')
  assert.equal(nextSeat('Heat 1'), 'Heat 2')
  assert.equal(nextSeat('Heat 3'), 'Off')
  assert.equal(nextWheel('Off'), 'Low')
  assert.equal(nextWheel('Medium'), 'High')
  assert.equal(nextWheel('High'), 'Off')
})
