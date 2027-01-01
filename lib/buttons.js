// "My buttons": up to four buttons the user defines on the phone. Each one calls
// ONE thing of their own Home Assistant (a script, a scene...). The watch only
// gets names and icons; the phone keeps what each one calls.
// Stored as JSON in the setting 'botones': [{ name, call, options, icon, ask }]

export const MAX_BUTTONS = 4
export const MAX_NAME = 12
export const BUTTON_ICONS = ['star', 'play', 'home', 'bolt', 'bell', 'car']

// What can be called, and how. Nothing that opens or switches things directly:
// whoever wants that writes a script, on purpose.
const SERVICES = { script: 'turn_on', scene: 'turn_on', automation: 'trigger', button: 'press', input_button: 'press' }
const CALL = /^(script|scene|automation|button|input_button)\.[a-z0-9_]+$/
const OPTION = /^[a-z0-9][a-z0-9_]{0,8}$/

const splitOptions = (text) => String(text || '').toLowerCase().replace(/[\s%]/g, '').split(',').filter(Boolean)

// Everything stored, tidy but not filtered (the phone page edits this list)
export function readButtons(text) {
  let list = null
  try {
    list = Array.isArray(text) ? text : JSON.parse(text || '[]')
  } catch (e) {
    list = null
  }
  if (!Array.isArray(list)) return []
  return list.slice(0, MAX_BUTTONS).map((raw) => {
    const b = raw || {}
    return {
      name: String(b.name || '').trim().slice(0, MAX_NAME),
      call: String(b.call || '').trim().toLowerCase(),
      options: String(b.options || '').trim(),
      icon: BUTTON_ICONS.indexOf(b.icon) < 0 ? BUTTON_ICONS[0] : b.icon,
      ask: b.ask !== false // asking first is the default
    }
  })
}

// field -> error code; empty = the button works. Two buttons never share a name:
// the name is what tells the phone that the watch means the same button.
export function buttonErrors(b, list) {
  const e = {}
  if (!b.name) e.name = 'err_button_name'
  else if (list.find((x) => x.name === b.name) !== b) e.name = 'err_button_twin'
  if (!CALL.test(b.call)) e.call = 'err_button_call'
  const options = splitOptions(b.options)
  if (options.length > 4 || options.some((o) => !OPTION.test(o))) e.options = 'err_button_options'
  else if (options.length && b.call.indexOf('script.') !== 0) e.options = 'err_button_only_script'
  return e
}

const working = (list) => (list || []).filter((b) => !Object.keys(buttonErrors(b, list)).length)

// For the watch: never what the button calls
export const buttonsForWatch = (list) =>
  working(list).map((b) => ({ name: b.name, icon: b.icon, ask: b.ask, options: splitOptions(b.options) }))

// { n, name, option } -> one service call. The name must still match: if the list
// changed on the phone meanwhile, nothing is called.
export function buttonCall(list, value) {
  const val = value || {}
  const b = Number.isInteger(val.n) ? working(list)[val.n] : undefined
  if (!b || b.name !== val.name) throw new Error('boton')
  const options = splitOptions(b.options)
  const body = { entity_id: b.call }
  if (options.length) {
    if (options.indexOf(val.option) < 0) throw new Error('valor')
    body.variables = { option: val.option }
  }
  const domain = b.call.split('.')[0]
  return { domain, service: SERVICES[domain], body }
}
