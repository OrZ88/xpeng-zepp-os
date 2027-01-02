// ACCION failure codes -> i18n keys (the side service sends codes only)
export const ACTION_ERRORS = {
  action: 'err_action',
  no_response: 'err_action_no_response',
  token: 'err_token',
  guard: 'err_guard',
  red: 'err_red',
  schedule: 'err_schedule',
  button: 'err_button_gone',
  ha_not_allowed: 'err_ha_not_allowed',
  ha_error: 'err_ha_error'
}

// ESTADO failure codes (and orders that could not even start)
export const READ_ERRORS = {
  sin_configurar: 'settings_layer',
  token: 'err_session_token',
  red: 'err_red',
  ha: 'err_ha_error'
}
