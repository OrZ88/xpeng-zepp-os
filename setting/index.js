// Phone settings page. The settings runtime exposes no phone-language API
// (documented in the README), so this page is English only; every string
// still comes from lib/i18n.js.
import { validateSettings, readSettings } from '../lib/ha.js'
import { t } from '../lib/i18n.js'

const EN = 'en'

const button = (label, color, onClick) =>
  Button({
    label,
    style: { fontSize: '13px', borderRadius: '30px', background: color, color: 'white', marginTop: '12px', padding: '0 20px', width: '60%' },
    onClick
  })

const heading = (text) => View({ style: { fontSize: '16px', fontWeight: 'bold', marginTop: '18px', marginBottom: '8px' } }, [text])

// Normally you only type the password; the rest comes from Home Assistant.
// The car ID is the <ID> inside the entity names (sensor.xpeng_<ID>_battery).
AppSettingsPage({
  build(props) {
    const s = props.settingsStorage
    const a = readSettings(s)
    const errors = validateSettings(Object.assign({}, a, { ha_token: 'x' })).errors
    const connected = !!s.getItem('sesion')

    const field = (key, label, value) => [
      TextInput({
        label,
        subStyle: { color: '#333', fontSize: '14px' },
        value,
        onChange: (v) => s.setItem(key, v)
      }),
      errors[key] ? View({ style: { color: '#D85E33', fontSize: '12px', marginBottom: '4px' } }, [t(EN, errors[key])]) : null
    ]

    const stored = s.getItem('resultado_prueba')

    return View({ style: { padding: '12px 20px' } }, [
      heading(t(EN, 'settings_title')),
      View({ style: { fontSize: '14px', marginBottom: '8px', color: '#1f7ae0' } }, [
        stored ? t(EN, stored) : connected ? t(EN, 'msg_connected_short') : t(EN, 'hint_password')
      ]),
      ...field('usuario', t(EN, 'label_user'), a.usuario),
      // Used once to log in and then wiped; never shown again
      TextInput({
        label: connected ? t(EN, 'label_password_again') : t(EN, 'label_password'),
        type: 'password',
        subStyle: { color: '#333', fontSize: '14px' },
        value: '',
        onChange: (v) => {
          if (v) s.setItem('clave_nueva', v)
        }
      }),
      button(t(EN, 'btn_test'), '#409EFF', () => s.setItem('probar', String(Date.now()))),
      connected ? button(t(EN, 'btn_disconnect'), '#D85E33', () => s.setItem('salir', String(Date.now()))) : null,

      heading(t(EN, 'advanced')),
      ...field('ha_url', t(EN, 'label_url'), a.ha_url),
      ...field('vin', t(EN, 'label_vin'), a.vin),
      View({ style: { color: '#888', fontSize: '12px', marginBottom: '6px' } }, [t(EN, 'hint_vin')]),
      ...field('script_calentar', t(EN, 'label_script_heat'), a.script_calentar),
      ...field('script_parar', t(EN, 'label_script_stop'), a.script_parar),
      ...field('script_enfriar', t(EN, 'label_script_cool'), a.script_enfriar),
      ...field('script_enfriar_parar', t(EN, 'label_script_cool_stop'), a.script_enfriar_parar)
    ])
  }
})
