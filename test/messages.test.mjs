import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanMessage, readMessage, messageTime } from '../lib/messages.js'

const COMFORT = '13:18, „Komfort nach dem Verlassen des Fahrzeugs“ deaktiviert13:18, Fahrzeug ABC***123: Getriebe nicht in P. „Komfort nach dem Verlassen des Fahrzeugs“ automatisch deaktiviert'
const SENTRY = '10:26: Der Sentry-Modus hat ungewöhnliche Schwingungen an diesem Fahrzeug entdeckt: ABC***123. Das Video kann wiedergegeben werden.'

test('known messages are told in the language of the watch; notes are left out', () => {
  assert.equal(readMessage(COMFORT, 'es'), null)
  assert.equal(readMessage(SENTRY, 'es').text, 'Centinela: golpe o movimiento')
  assert.match(readMessage(SENTRY, 'en').more, /^Sentry mode noticed/)
})

test('an unknown message in German says what it is about and keeps the original', () => {
  const r = readMessage('08:10: Der Reifendruck ist zu niedrig. Fahrzeug: ABC***123', 'es')
  assert.equal(r.text, 'Sobre las ruedas')
  assert.equal(r.more, 'Texto original, en alemán: Der Reifendruck ist zu niedrig.')
  assert.equal(readMessage('Bitte Kamera kalibrieren', 'es').text, 'Mensaje del coche')
  assert.equal(readMessage('Hello there', 'es').text, 'Hello there')
})

test('neither the repeated times nor the chassis number stay', () => {
  assert.doesNotMatch(cleanMessage(SENTRY) + cleanMessage(COMFORT), /123|13:18|10:26/)
})

test('the time is the one of the text, the day before if it was collected later', () => {
  const at = new Date(2026, 11, 10, 13, 11).toISOString()
  assert.equal(messageTime('19:53: Der', at), new Date(2026, 11, 9, 19, 53).getTime())
  assert.equal(messageTime('13:05: Der', at), new Date(2026, 11, 10, 13, 5).getTime())
  assert.equal(messageTime('Hello', at), Date.parse(at))
  assert.ok(isNaN(messageTime('10:26: x', null)))
})
