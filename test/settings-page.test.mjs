// The REAL phone settings page (setting/index.js), drawn with plain objects
import test from 'node:test'
import assert from 'node:assert/strict'

for (const kind of ['View', 'TextInput', 'Button']) globalThis[kind] = (props, children) => ({ kind, props, children: children || [] })
let page = null
globalThis.AppSettingsPage = (c) => { page = c }
await import('../setting/index.js')

function draw(map) {
  const settingsStorage = { getItem: (k) => (k in map ? map[k] : null), setItem: (k, v) => { map[k] = v } }
  const all = []
  const walk = (n) => {
    if (!n) return
    all.push(n)
    if (n.children) for (const c of [].concat(n.children)) walk(c)
  }
  walk(page.build({ settingsStorage }))
  return { inputs: all.filter((n) => n.kind === 'TextInput'), button: (label) => all.find((n) => n.kind === 'Button' && n.props.label === label), chip: (name) => all.findLast((n) => n.kind === 'View' && n.children.length === 1 && n.children[0] === name), chips: (name) => all.filter((n) => n.kind === 'View' && n.children.length === 1 && n.children[0] === name), texts: all.filter((n) => typeof n === 'string') }
}
const READY = { ha_url: 'https://ha.example.com', vin: 'abc123', usuario: 'watch' }

test('with everything filled in, only user and password are in sight', () => {
  const map = Object.assign({}, READY)
  assert.equal(draw(map).inputs.length, 2)
  draw(map).button('Show settings').props.onClick()
  assert.equal(draw(map).inputs.length, 11)
  draw(map).button('Hide settings').props.onClick()
  assert.equal(draw(map).inputs.length, 2)
})

test('missing address or car: the section opens by itself and says so', () => {
  const d = draw({})
  assert.equal(d.inputs.length, 11)
  assert.ok(d.texts.includes('Enter the Home Assistant address'))
  assert.equal(d.button('Hide settings'), undefined)
})

test('testing the connection answers at once; a typed password is never shown', () => {
  const map = Object.assign({}, READY)
  draw(map).button('Test connection').props.onClick()
  assert.equal(map.resultado_prueba, 'msg_checking')
  assert.ok(map.probar)
  draw(map).inputs[1].props.onChange('secret')
  assert.equal(map.clave_nueva, 'secret')
  const d = draw(map)
  assert.ok(!d.texts.includes('secret') && d.inputs.every((i) => i.props.value !== 'secret'))
})

test('Spanish can be chosen and is used for every text', () => {
  assert.ok(draw(Object.assign({ idioma: 'es' }, READY)).button('Probar conexión'))
})

test('the car model is chosen with a tap; the vibrations are explained', () => {
  const map = Object.assign({}, READY)
  assert.ok(draw(map).texts.includes('One tap and green text: the car did it (or your script was called).'))
  draw(map).chip('XPENG G9').props.onClick()
  assert.equal(map.modelo, 'g9')
})

test('my buttons: add, fill in, correct, choose and delete', () => {
  const map = Object.assign({}, READY)
  const saved = () => JSON.parse(map.botones)
  draw(map).button('Add a button').props.onClick()
  let d = draw(map)
  assert.equal(d.inputs.length, 5)
  assert.ok(d.texts.includes('Give it a name') && d.texts.includes('It must look like script.name'))
  d.inputs[2].props.onChange('Gate')
  draw(map).inputs[3].props.onChange('script.gate ')
  draw(map).chip('⌂').props.onClick()
  draw(map).chip('No').props.onClick()
  assert.deepEqual(saved(), [{ name: 'Gate', call: 'script.gate', options: '', icon: 'home', ask: false }])
  assert.ok(!draw(map).texts.includes('Give it a name'))
  for (let k = 0; k < 3; k++) draw(map).button('Add a button').props.onClick()
  assert.equal(draw(map).button('Add a button'), undefined, 'four at most')
  map.boton_abierto = '1'
  draw(map).button('Delete this button').props.onClick()
  assert.equal(saved().length, 3)
  assert.equal(saved()[0].name, 'Gate')
})

test('winter or summer, temperature and X-Guard on lock are chosen here', () => {
  const map = Object.assign({}, READY)
  assert.ok(draw(map).texts.includes('23°'))
  draw(map).chip('☀ Summer').props.onClick()
  assert.ok(draw(map).texts.includes('20°'))
  draw(map).chip('+').props.onClick()
  draw(map).chips('Yes')[0].props.onClick()
  assert.deepEqual([map.temporada, map.temp_invierno, map.temp_verano, map.guard_al_cerrar], ['summer', undefined, '21', '1'], 'what was never chosen stays missing')
})
