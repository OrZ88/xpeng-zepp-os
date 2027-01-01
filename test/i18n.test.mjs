// Tests for the pure i18n module (lib/i18n.js)
import test from 'node:test'
import assert from 'node:assert/strict'
import { DICTS, t, createT, deviceLang } from '../lib/i18n.js'

test('en and es dictionaries have exactly the same keys', () => {
  const en = Object.keys(DICTS.en).sort()
  const es = Object.keys(DICTS.es).sort()
  assert.deepEqual(en, es)
  assert.ok(en.length > 50, 'the dictionaries are not empty')
})

test('t translates both ways and fills {params}', () => {
  assert.equal(t('en', 'heating'), 'Heat')
  assert.equal(t('es', 'heating'), 'Calentar')
  assert.equal(t('es', 'level', { n: 2 }), 'Nivel 2')
  assert.equal(t('en', 'data_ago', { n: 3 }), 'Data from 3 h ago')
  assert.equal(t('es', 'ready_at', { time: '06:40', left: '1 h 20 min' }), 'Lista a las 06:40 · 1 h 20 min')
  // every placeholder is replaced, also when it appears twice
  assert.equal(t('en', 'km', { n: '12' }), '12 km')
  assert.equal(t('es', 'charge_to_now', { n: 85 }), 'Límite del coche (ahora 85 %)')
})

test('t falls back to English, then to the key itself (never a crash)', () => {
  assert.equal(t('de', 'heating'), 'Heat') // unknown language -> en
  assert.equal(t('es', 'no_such_key'), 'no_such_key') // unknown key -> the key
})

test('deviceLang: es codes map to es, everything else to en', () => {
  assert.equal(deviceLang('es-ES'), 'es')
  assert.equal(deviceLang('es'), 'es')
  assert.equal(deviceLang('en-US'), 'en')
  assert.equal(deviceLang('de-DE'), 'en') // languages we do not ship -> en
  assert.equal(deviceLang(''), 'en')
  assert.equal(deviceLang(undefined), 'en')
  // numeric codes of the official Zepp multilingual mapping:
  // 0 zh-CN, 1 zh-TW, 2 en-US, 3 es-ES, 4 ru-RU, 5 ko-KR
  assert.equal(deviceLang(3), 'es')
  assert.equal(deviceLang(2), 'en')
  assert.equal(deviceLang(5), 'en') // Korean: not shipped -> English
  assert.equal(deviceLang(999), 'en')
})

test('createT returns a bound translator', () => {
  const es = createT('es')
  assert.equal(es('locked'), 'Cerrado')
  assert.equal(es('level', { n: 3 }), 'Nivel 3')
  assert.equal(createT('en')('locked'), 'Locked')
})
