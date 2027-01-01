// Phone settings page. The settings runtime exposes no phone-language API, so
// the language is chosen here (stored as 'idioma'); every string comes from
// lib/i18n.js.
import { validateSettings, readSettings } from '../lib/ha.js'
import { PHONE_LANGUAGE } from '../lib/defaults.js'
import { MODELS } from '../lib/format.js'
import { t } from '../lib/i18n.js'

const BLUE = '#1f6fd6'
const RED = '#c8452c'
const GREEN = '#1b8a4b'
const GREY = '#5d6673'
const LANGUAGES = [['en', 'English'], ['es', 'Español']]
// Anything that is neither a success nor a wait is an error, shown in red
const GOOD = ['msg_connected', 'msg_connection_ok', 'msg_disconnected']
const WAITING = ['msg_checking', 'msg_connecting']

const line = (text, style) => View({ style: Object.assign({ fontSize: '14px', lineHeight: '1.4' }, style) }, [text])

const button = (label, onClick, style) =>
  Button({
    label,
    style: Object.assign({ display: 'block', width: '100%', height: '46px', fontSize: '16px', borderRadius: '23px', marginTop: '14px', background: BLUE, color: 'white' }, style),
    onClick
  })
const outline = (color) => ({ background: 'white', color, border: `1px solid ${color}` })

const card = (children) =>
  View({ style: { background: 'white', borderRadius: '14px', padding: '16px', marginBottom: '14px' } }, children)
const heading = (text) => line(text, { fontSize: '18px', fontWeight: 'bold', color: '#111' })

// Normally you only type the password; the rest comes from Home Assistant.
// The car ID is the <ID> inside the entity names (sensor.xpeng_<ID>_battery).
AppSettingsPage({
  build(props) {
    const s = props.settingsStorage
    const lang = s.getItem('idioma') || PHONE_LANGUAGE
    const tr = (key) => t(lang, key)
    const a = readSettings(s)
    const errors = validateSettings(Object.assign({}, a, { ha_token: 'x' })).errors
    const connected = !!s.getItem('sesion')
    const stored = s.getItem('resultado_prueba')
    const status = stored || (connected ? 'msg_connected_short' : 'hint_password')
    const statusColor = GOOD.indexOf(status) >= 0 || status === 'msg_connected_short' ? GREEN : WAITING.indexOf(status) >= 0 || status === 'hint_password' ? BLUE : RED

    // A box that looks like what it is: something you can tap and change.
    // Zepp opens its own dialog with the keyboard when it is tapped.
    const field = (label, value, onChange, { error, hint, password } = {}) =>
      View({ style: { marginTop: '14px' } }, [
        line(label, { fontWeight: 'bold', color: '#222', marginBottom: '6px' }),
        View({ style: { border: `1.5px solid ${error ? RED : '#9aa3b0'}`, borderRadius: '10px', background: '#f6f8fb', padding: '4px 12px' } }, [
          TextInput({
            label: `✎ ${tr(value ? 'tap_change' : 'tap_write')}`,
            labelStyle: { color: BLUE, fontSize: '13px' },
            subStyle: { color: '#111', fontSize: '16px' },
            type: password ? 'password' : 'text',
            placeholder: label,
            value,
            onChange
          })
        ]),
        error ? line(tr(error), { color: RED, fontSize: '13px', marginTop: '4px' }) : null,
        hint ? line(hint, { color: GREY, fontSize: '13px', marginTop: '4px' }) : null
      ])
    const setting = (key, label, hint) =>
      field(tr(label), a[key], (v) => s.setItem(key, String(v).trim()), { error: errors[key], hint: hint && tr(hint) })

    // Whatever is missing must be in sight: then the section cannot be folded
    const missing = Object.keys(errors).some((key) => key !== 'usuario')
    const open = missing || s.getItem('avanzado') === '1'

    const chip = (name, on, onClick) =>
      View({
        style: { padding: '8px 14px', marginLeft: '8px', borderRadius: '18px', fontSize: '14px', background: on ? '#222' : 'white', color: on ? 'white' : '#222', border: '1px solid #222' },
        onClick
      }, [name])

    return View({ style: { padding: '14px', background: '#eceff3', minHeight: '100vh' } }, [
      View({ style: { display: 'flex', justifyContent: 'flex-end', marginBottom: '10px' } },
        LANGUAGES.map(([code, name]) =>
          chip(name, code === lang, () => s.setItem('idioma', code)))),

      card([
        heading(tr('connection_title')),
        line(tr(status), { color: statusColor, fontSize: '15px', fontWeight: 'bold', marginTop: '8px' }),
        setting('usuario', 'label_user'),
        // Used once to log in and then wiped; never shown again
        field(tr(connected ? 'label_password_again' : 'label_password'), '', (v) => {
          if (!v) return
          s.setItem('resultado_prueba', 'msg_checking')
          s.setItem('clave_nueva', v)
        }, { password: true, hint: tr('hint_password_use') }),
        button(tr('btn_test'), () => {
          // Immediate feedback: the phone service only answers while it runs
          s.setItem('resultado_prueba', 'msg_checking')
          s.setItem('probar', String(Date.now()))
        }),
        connected ? button(tr('btn_disconnect'), () => s.setItem('salir', String(Date.now())), outline(RED)) : null
      ]),

      card([
        heading(tr('model_title')),
        View({ style: { display: 'flex', marginTop: '12px', marginLeft: '-8px' } },
          MODELS.map((m) => chip(`XPENG ${m.toUpperCase()}`, m === a.modelo, () => s.setItem('modelo', m)))),
        line(tr('hint_model'), { color: GREY, fontSize: '13px', marginTop: '8px' })
      ]),

      card([
        heading(tr('advanced')),
        missing ? null : button(tr(open ? 'btn_hide' : 'btn_show'), () => s.setItem('avanzado', open ? '0' : '1'), outline(BLUE)),
        ...(open
          ? [
              setting('ha_url', 'label_url'),
              setting('vin', 'label_vin', 'hint_vin'),
              setting('script_calentar', 'label_script_heat'),
              setting('script_parar', 'label_script_stop'),
              setting('script_enfriar', 'label_script_cool'),
              setting('script_enfriar_parar', 'label_script_cool_stop'),
              setting('script_cargar', 'label_script_charge', 'hint_script_charge'),
              setting('script_cargar_parar', 'label_script_charge_stop'),
              setting('cargar_opciones', 'label_charge_options', 'hint_charge_options')
            ]
          : [])
      ]),

      card([
        heading(tr('buzz_title')),
        line(tr('buzz_ok'), { marginTop: '8px' }),
        line(tr('buzz_fail'), { marginTop: '4px' })
      ])
    ])
  }
})
