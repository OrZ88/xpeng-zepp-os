// Pure i18n: English and Spanish dictionaries plus t(key, params).
// Nothing from @zos is imported here, so this module runs identically in
// node (tests), the watch page, the widget and the side service.

export const DICTS = {
  en: {
    // App name
    app_name: 'My XPENG',

    // Generic
    no_data: 'No data',
    no_data_yet: 'No data yet',
    open: 'Open',

    // Main screen
    battery: 'battery',
    range: 'range',
    locked: 'Locked',
    unlocked: 'Unlocked',
    guarding: 'Guarding',
    xguard: 'X-Guard',
    heating: 'Heat',
    cooling: 'Cool',
    bonnet_open: 'Hood open',
    trunk_open: 'Trunk open',
    doors_open: 'Door open',
    windows_are_open: 'Windows open',
    stop: 'Stop',
    confirm_unlock: 'Unlock the car?',
    confirm_xguard: 'Remove X-Guard?',

    // Controls screen
    windows: 'Windows',
    windows_open: 'Open',
    trunk: 'Trunk',
    port: 'Port',
    find: 'Find',
    confirm_ventilate: 'Ventilate the windows?',
    confirm_trunk: 'Open the trunk?',
    confirm_port: 'Open the charge port?',

    // Climate screen
    inside: 'Inside',
    front: 'Front',
    rear: 'Rear',
    max_cold: 'Max cold',
    vent: 'Vent',
    climate_on: 'Climate on',
    climate_off: 'Climate off',

    // Seats screen
    off: 'Off',
    level: 'Level {n}',
    wheel_low: 'Low',
    wheel_med: 'Med',
    wheel_high: 'High',

    // Charging screen
    charging: 'Charging',
    charge_to: 'Car limit',
    charge_to_now: 'Car limit (now {n} %)',
    charge: 'Charge',
    how_much: 'How much to charge?',
    plug_in: 'Plug the car in',
    preparing: 'Getting ready…',
    start: 'Start',
    plugged: 'Plugged in',
    unplugged: 'Not plugged in',
    confirm_stop_charge: 'Stop charging?',

    // Settings screen
    ready_at: 'Ready at {time} · {left}',
    last_charge: 'Last: {n}',
    customize: 'Customize',
    back: 'Back',
    door_conductor: 'Driver door open',
    door_pasajero: 'Passenger door open',
    door_tras_izq: 'Rear left door open',
    door_tras_der: 'Rear right door open',
    msg_sentry: 'Sentry: a knock or shaking',
    msg_sentry_more: 'Sentry mode noticed unusual shaking of the car. There is a video of it: on the car screen, Dashcam › Sentry mode.',
    msg_tires: 'About the tires',
    msg_charging: 'About charging',
    msg_doors: 'About doors or windows',
    msg_battery: 'About the battery',
    msg_update: 'About an update',
    msg_other: 'Message from the car',
    msg_original: 'Original text, in German:',
    warnings: 'Warnings',
    no_warnings: 'All good',
    more_warnings: '+{n} more',
    tires: 'Tires, in bar: front | rear',
    tire_low: '{which} tire low: {n} bar',
    tire_fl: 'Front left',
    tire_fr: 'Front right',
    tire_rl: 'Rear left',
    tire_rr: 'Rear right',
    maintenance_in: 'Maintenance in {n} days',
    maintenance_km: 'Maintenance in {n} km',
    maintenance_far: 'Maintenance: in {n} days',
    update_ready: 'Car update ready: {v}',
    buttons_where: 'Add up to 4 of your own on the phone: Zepp app → My XPENG → settings → My buttons',
    demo_start: 'See a demo',
    demo_no: 'Not in the demo',
    car_waiting: 'Waiting for the car…',
    car_done: 'Done by the car',
    car_offline: 'The car has no connection (a garage?). Nothing was done',
    car_unsupported: 'This car does not support it',
    car_no_charge: 'The car could not start charging',
    car_rejected: 'The car refused it (code {n})',
    car_silent: 'Sent, but the car did not answer',
    prefs_title: 'Winter or summer',
    hint_winter: 'The watch shows Heat, defrost and heated seats.',
    hint_summer: 'The watch shows Cool, maximum cold and ventilated seats.',
    hint_prefs: 'The watch takes it the next time you open the app.',
    winter: 'Winter',
    summer: 'Summer',
    prepare_temp: 'Temperature to prepare the car',
    guard_on_lock: 'X-Guard on lock',

    // Find the car page
    lights: 'Lights',
    horn: 'Horn',
    walk: 'about {n} min on foot',
    straight: 'straight line',
    parked_at: 'Position from {time}',
    parked_old: 'Position from {n} h ago',
    gps_search: 'Searching GPS…',
    gps_off: 'Allow location for this app',
    compass_cal: 'Move the watch in a figure 8',
    here: 'You are here',
    no_position: 'The car gives no position',

    // Full-screen layers
    tap_again: 'Tap again',
    cancel: 'Cancel',
    sent: 'Sent',
    auto_cancel: 'Auto-cancels in 4 s',
    settings_layer: 'Set your password in My XPENG settings (Zepp app)',

    // Quick card
    tap_to_open: 'Tap to open the app',

    // Data time and units
    data_at: 'Data at {time}',
    data_ago: 'Data from {n} h ago',
    km: '{n} km',
    no_value_km: '-- km',
    hour_short: 'h',
    min_short: 'min',
    temp_unit: '°C',
    no_value_deg: '--°',
    no_value_temp: '-- °C',

    // Watch errors (translated from side-service codes)
    err_red: 'No connection with Home Assistant',
    err_session_token: 'Enter the password again in the Zepp app',
    err_ha_error: 'Home Assistant gave an error',
    err_read: 'Could not read the car',
    err_phone: 'No phone connection',
    err_action: 'Action not allowed',
    err_action_no_response: 'No response: check the car',
    err_token: 'The access key was rejected (401)',
    err_guard: 'Locked, but X-Guard did not turn on',
    err_ha_not_allowed: 'Home Assistant does not allow it',
    err_action_generic: 'Could not do it',

    // Settings validation (codes shown in the settings page)
    err_url_empty: 'Enter the Home Assistant address',
    err_url_https: 'The address must start with https://',
    err_url_form: 'Only the address, like https://ha.example.com',
    err_token_missing: 'Missing the long-lived access key',
    err_user: 'Enter the Home Assistant user name',
    err_vin_empty: 'Set the car ID shown in your entity names, e.g. sensor.xpeng_<ID>_battery',
    err_vin_form: 'Car ID: only lowercase letters and numbers',
    err_script: 'Must look like script.name (or leave it empty)',
    err_options: 'Up to 4, separated by commas: numbers from 1 to 100 or short words',

    // Connection test and login (codes shown in the settings page)
    err_offline: 'No response from the server',
    err_auth: 'The key is not valid (401)',
    err_http: 'The address replied with an error',
    msg_connection_ok: 'Connection OK',
    msg_connecting: 'Connecting…',
    msg_checking: 'Checking… If this does not change, open the app on the watch and try again.',
    msg_connected: 'Connected. You can now use the watch.',
    msg_disconnected: 'Disconnected',
    msg_disconnected_partial: 'Disconnected here. Also sign out in Home Assistant.',
    err_ha_rejected: 'Home Assistant did not accept the connection',
    err_mfa: 'That user needs a second code: use another one',
    err_bad_credentials: 'Wrong user or password',
    err_no_response: 'No response from Home Assistant',

    // Settings page (its language is chosen on the page itself)
    connection_title: 'Connection',
    tap_change: 'Tap to change',
    tap_write: 'Tap to write',
    btn_show: 'Show settings',
    btn_hide: 'Hide settings',
    hint_password_use: 'The password of that Home Assistant user, not the XPENG one. It is used to sign in and then deleted.',
    hint_password: 'Enter your password and you are done.',
    msg_connected_short: 'Connected',
    label_user: 'Home Assistant user',
    label_password: 'Password',
    label_password_again: 'Password (only to log in again)',
    btn_test: 'Test connection',
    btn_disconnect: 'Disconnect',
    advanced: 'Address, car and scripts',
    label_url: 'Home Assistant address',
    label_vin: 'Car ID',
    hint_vin: 'The ID inside your entity names, e.g. sensor.xpeng_<ID>_battery',
    label_script_heat: 'Heating script (optional)',
    label_script_stop: 'Heating stop script (empty = turn off the heating script)',
    label_script_cool: 'Cooling script (optional)',
    label_script_cool_stop: 'Cooling stop script (empty = turn off the cooling script)',
    label_script_charge: 'Charging script (optional)',
    hint_script_charge: 'With it, the watch asks how much you want to charge.',
    label_script_charge_stop: 'Charging stop script (empty = turn off the script and stop the car)',
    label_charge_options: 'How much to charge: answers to choose from',
    hint_charge_options: 'Up to 4, separated by commas, e.g. 50,75,100',
    model_auto: 'Automatic',
    buttons_title: 'My buttons',
    hint_buttons: 'Up to 4 buttons of your own for the watch. Each one calls a script, scene or automation of your Home Assistant.',
    btn_add: 'Add a button',
    btn_delete: 'Delete this button',
    button_new: 'New button',
    label_button_name: 'Name (up to 12 letters)',
    label_button_call: 'What it calls',
    hint_button_call: 'For example script.going_home. Also scene, automation, button and input_button.',
    label_button_options: 'Answers to choose from (optional)',
    hint_button_options: 'Only for scripts. Up to 4, separated by commas, e.g. 50,75,100. The script gets the chosen one in the variable "option".',
    label_button_ask: 'Ask before sending',
    yes: 'Yes',
    no: 'No',
    err_button_name: 'Give it a name',
    err_button_twin: 'Another button already has that name',
    err_button_call: 'It must look like script.name',
    err_button_options: 'Up to 4, separated by commas: numbers or short words',
    err_button_only_script: 'Only a script can receive an answer',
    err_button_gone: 'That button changed. Open the app again',
    model_title: 'Your car',
    hint_model: 'The picture changes the next time you open the app on the watch.',
    buzz_title: 'What the vibrations mean',
    buzz_ok: 'One tap and green text: the car did it (or your script was called).',
    buzz_fail: 'Two taps and orange text: it failed or nobody confirmed it. Read the text.'
  },

  es: {
    // Nombre de la app
    app_name: 'Mi XPENG',

    // Genérico
    no_data: 'Sin datos',
    no_data_yet: 'Sin datos todavía',
    open: 'Abierto',

    // Pantalla principal
    battery: 'batería',
    range: 'autonomía',
    locked: 'Cerrado',
    unlocked: 'Abierto',
    guarding: 'Vigilando',
    xguard: 'X-Guard',
    heating: 'Calentar',
    cooling: 'Enfriar',
    bonnet_open: 'Capó abierto',
    trunk_open: 'Maletero abierto',
    doors_open: 'Puerta abierta',
    windows_are_open: 'Ventanas abiertas',
    stop: 'Parar',
    confirm_unlock: '¿Abrir el coche?',
    confirm_xguard: '¿Quitar la vigilancia?',

    // Pantalla de controles
    windows: 'Ventanas',
    windows_open: 'Abiertas',
    trunk: 'Maletero',
    port: 'Puerto',
    find: 'Buscar',
    confirm_ventilate: '¿Ventilar las ventanas?',
    confirm_trunk: '¿Abrir el maletero?',
    confirm_port: '¿Abrir el puerto de carga?',

    // Pantalla de clima
    inside: 'Interior',
    front: 'Delante',
    rear: 'Detrás',
    max_cold: 'Máx. frío',
    vent: 'Ventilar',
    climate_on: 'Encendido',
    climate_off: 'Apagado',

    // Pantalla de asientos
    off: 'Apagado',
    level: 'Nivel {n}',
    wheel_low: 'Bajo',
    wheel_med: 'Medio',
    wheel_high: 'Alto',

    // Pantalla de carga
    charging: 'Cargando',
    charge_to: 'Límite del coche',
    charge_to_now: 'Límite del coche (ahora {n} %)',
    charge: 'Cargar',
    how_much: '¿Cuánto quieres cargar?',
    plug_in: 'Enchufa el coche',
    preparing: 'Preparando…',
    start: 'Empezar',
    plugged: 'Enchufado',
    unplugged: 'Sin enchufar',
    confirm_stop_charge: '¿Parar la carga?',

    // Pantalla de ajustes
    ready_at: 'Lista a las {time} · {left}',
    last_charge: 'Última: {n}',
    customize: 'Personalizar',
    back: 'Volver',
    door_conductor: 'Puerta del conductor abierta',
    door_pasajero: 'Puerta del pasajero abierta',
    door_tras_izq: 'Puerta trasera izq. abierta',
    door_tras_der: 'Puerta trasera der. abierta',
    msg_sentry: 'Centinela: golpe o movimiento',
    msg_sentry_more: 'El modo centinela notó un movimiento raro en el coche. Hay un vídeo: en la pantalla del coche, Grabadora › Modo centinela.',
    msg_tires: 'Sobre las ruedas',
    msg_charging: 'Sobre la carga',
    msg_doors: 'Sobre puertas o ventanas',
    msg_battery: 'Sobre la batería',
    msg_update: 'Sobre una actualización',
    msg_other: 'Mensaje del coche',
    msg_original: 'Texto original, en alemán:',
    warnings: 'Avisos',
    no_warnings: 'Todo bien',
    more_warnings: 'y {n} más',
    tires: 'Ruedas, en bar: delante | detrás',
    tire_low: 'Rueda {which} baja: {n} bar',
    tire_fl: 'delantera izquierda',
    tire_fr: 'delantera derecha',
    tire_rl: 'trasera izquierda',
    tire_rr: 'trasera derecha',
    maintenance_in: 'Revisión en {n} días',
    maintenance_km: 'Revisión en {n} km',
    maintenance_far: 'Revisión: en {n} días',
    update_ready: 'Actualización del coche: {v}',
    buttons_where: 'Añade hasta 4 tuyos en el móvil: app Zepp → Mi XPENG → ajustes → Mis botones',
    demo_start: 'Ver demostración',
    demo_no: 'No está en la demostración',
    car_waiting: 'Esperando al coche…',
    car_done: 'Hecho por el coche',
    car_offline: 'El coche no tiene conexión (¿garaje?). No ha hecho nada',
    car_unsupported: 'Este coche no lo admite',
    car_no_charge: 'El coche no ha podido empezar a cargar',
    car_rejected: 'El coche lo ha rechazado (código {n})',
    car_silent: 'Enviado, pero el coche no ha contestado',
    prefs_title: 'Invierno o verano',
    hint_winter: 'El reloj muestra Calentar, desempañar y asientos calefactados.',
    hint_summer: 'El reloj muestra Enfriar, máximo frío y asientos ventilados.',
    hint_prefs: 'El reloj lo coge la próxima vez que abras la app.',
    winter: 'Invierno',
    summer: 'Verano',
    prepare_temp: 'Temperatura al preparar',
    guard_on_lock: 'X-Guard al cerrar',

    // Página "Dónde está el coche"
    lights: 'Luces',
    horn: 'Claxon',
    walk: 'unos {n} min andando',
    straight: 'en línea recta',
    parked_at: 'Posición de las {time}',
    parked_old: 'Posición de hace {n} h',
    gps_search: 'Buscando GPS…',
    gps_off: 'Permite la ubicación a esta app',
    compass_cal: 'Mueve el reloj haciendo un 8',
    here: 'Estás aquí',
    no_position: 'El coche no da su posición',

    // Capas a pantalla completa
    tap_again: 'Toca otra vez',
    cancel: 'Cancelar',
    sent: 'Enviado',
    auto_cancel: 'Se cancela solo en 4 segundos',
    settings_layer: 'Pon la contraseña en los ajustes de Mi XPENG (app Zepp)',

    // Tarjeta rápida
    tap_to_open: 'Toca para abrir la app',

    // Hora del dato y unidades
    data_at: 'Dato de las {time}',
    data_ago: 'Dato de hace {n} h',
    km: '{n} km',
    no_value_km: '-- km',
    hour_short: 'h',
    min_short: 'min',
    temp_unit: '°C',
    no_value_deg: '--°',
    no_value_temp: '-- °C',

    // Errores en el reloj (traducidos desde los códigos del side service)
    err_red: 'Sin conexión con Home Assistant',
    err_session_token: 'Vuelve a poner la contraseña en la app Zepp',
    err_ha_error: 'Home Assistant dio un error',
    err_read: 'No se pudo leer el coche',
    err_phone: 'Sin conexión con el móvil',
    err_action: 'Acción no permitida',
    err_action_no_response: 'Sin respuesta: comprueba el coche',
    err_token: 'Clave incorrecta (401)',
    err_guard: 'Cerrado, pero X-Guard no se activó',
    err_ha_not_allowed: 'Home Assistant no lo permite',
    err_action_generic: 'No se pudo hacer',

    // Validación de ajustes (códigos que se muestran en la página de ajustes)
    err_url_empty: 'Escribe la dirección de Home Assistant',
    err_url_https: 'La URL debe empezar por https://',
    err_url_form: 'Solo la dirección, como https://ha.ejemplo.eu',
    err_token_missing: 'Falta la clave de acceso de larga duración',
    err_user: 'Escribe el usuario de Home Assistant',
    err_vin_empty: 'Escribe el identificador del coche que aparece en las entidades, p. ej. sensor.xpeng_<ID>_battery',
    err_vin_form: 'El identificador solo admite letras minúsculas y números',
    err_script: 'Debe tener la forma script.nombre (o dejarlo vacío)',
    err_options: 'Hasta 4, separadas por comas: números de 1 a 100 o palabras cortas',

    // Prueba de conexión y entrada (códigos que se muestran en ajustes)
    err_offline: 'Sin respuesta del servidor',
    err_auth: 'La clave no es válida (401)',
    err_http: 'La dirección respondió con un error',
    msg_connection_ok: 'Conexión correcta',
    msg_connecting: 'Conectando…',
    msg_checking: 'Comprobando… Si no cambia, abre la app en el reloj y prueba otra vez.',
    msg_connected: 'Conectado. Ya puedes usar el reloj.',
    msg_disconnected: 'Desconectado',
    msg_disconnected_partial: 'Desconectado aquí. Cierra también la sesión en Home Assistant.',
    err_ha_rejected: 'Home Assistant no aceptó la conexión',
    err_mfa: 'Ese usuario pide un segundo código: usa otro',
    err_bad_credentials: 'Usuario o contraseña incorrectos',
    err_no_response: 'Sin respuesta de Home Assistant',

    // Página de ajustes (el idioma se elige en la propia página)
    connection_title: 'Conexión',
    tap_change: 'Toca para cambiar',
    tap_write: 'Toca para escribir',
    btn_show: 'Ver ajustes',
    btn_hide: 'Ocultar ajustes',
    hint_password_use: 'La de ese usuario de Home Assistant, no la de XPENG. Se usa para entrar y luego se borra.',
    hint_password: 'Escribe la contraseña y listo.',
    msg_connected_short: 'Conectado',
    label_user: 'Usuario de Home Assistant',
    label_password: 'Contraseña',
    label_password_again: 'Contraseña (solo para volver a entrar)',
    btn_test: 'Probar conexión',
    btn_disconnect: 'Desconectar',
    advanced: 'Dirección, coche y scripts',
    label_url: 'Dirección de Home Assistant',
    label_vin: 'Identificador del coche',
    hint_vin: 'El identificador dentro de los nombres de las entidades, p. ej. sensor.xpeng_<ID>_battery',
    label_script_heat: 'Script de calentar (opcional)',
    label_script_stop: 'Script de parar de calentar (vacío = apagar el de calentar)',
    label_script_cool: 'Script de enfriar (opcional)',
    label_script_cool_stop: 'Script de parar de enfriar (vacío = apagar el de enfriar)',
    label_script_charge: 'Script de cargar (opcional)',
    hint_script_charge: 'Con él, el reloj pregunta cuánto quieres cargar.',
    label_script_charge_stop: 'Script de parar la carga (vacío = apagar el script y parar el coche)',
    label_charge_options: 'Cuánto cargar: respuestas para elegir',
    hint_charge_options: 'Hasta 4, separadas por comas, p. ej. 50,75,100',
    model_auto: 'Automático',
    buttons_title: 'Mis botones',
    hint_buttons: 'Hasta 4 botones tuyos para el reloj. Cada uno llama a un script, una escena o una automatización de tu Home Assistant.',
    btn_add: 'Añadir un botón',
    btn_delete: 'Borrar este botón',
    button_new: 'Botón nuevo',
    label_button_name: 'Nombre (hasta 12 letras)',
    label_button_call: 'Qué llama',
    hint_button_call: 'Por ejemplo script.vuelvo_a_casa. También scene, automation, button e input_button.',
    label_button_options: 'Respuestas para elegir (opcional)',
    hint_button_options: 'Solo para scripts. Hasta 4, separadas por comas, p. ej. 50,75,100. El script recibe la elegida en la variable "option".',
    label_button_ask: 'Preguntar antes de enviar',
    yes: 'Sí',
    no: 'No',
    err_button_name: 'Ponle un nombre',
    err_button_twin: 'Ya hay otro botón con ese nombre',
    err_button_call: 'Tiene que ser como script.nombre',
    err_button_options: 'Hasta 4, separadas por comas: números o palabras cortas',
    err_button_only_script: 'Solo un script puede recibir una respuesta',
    err_button_gone: 'Ese botón ha cambiado. Abre la app otra vez',
    model_title: 'Tu coche',
    hint_model: 'La foto cambia la próxima vez que abras la app en el reloj.',
    buzz_title: 'Qué significan las vibraciones',
    buzz_ok: 'Un toque y texto verde: el coche lo ha hecho (o se ha llamado a tu script).',
    buzz_fail: 'Dos toques y texto naranja: ha fallado o nadie lo ha confirmado. Lee el texto.'
  }
}

// Translate one key with optional {params}. Unknown language falls back to
// English; an unknown key returns the key itself (never a crash).
export function t(lang, key, params) {
  const table = DICTS[lang] || DICTS.en
  let text = table[key] !== undefined ? table[key] : DICTS.en[key]
  if (text === undefined) return key
  if (params) {
    for (const name of Object.keys(params)) {
      text = text.split('{' + name + '}').join(String(params[name]))
    }
  }
  return text
}

// Bound translator: t('battery') -> 'batería' when lang is 'es'
export function createT(lang) {
  return (key, params) => t(lang, key, params)
}

// Zepp OS getLanguage() returns the numeric code of the "Multilingual
// Mapping" table from the Zepp OS documentation; the @zos/i18n po-probe is
// the primary detection, so this mapping is only a last-resort fallback.
// Official table: 0 zh-CN, 1 zh-TW, 2 en-US, 3 es-ES, 4 ru-RU, 5 ko-KR.
const DEVICE_LANG_ES = 3 // Spanish (es-ES) in the Zepp multilingual mapping

// Maps a device language value (string like 'es-ES' or the numeric code)
// to one of the two languages this app ships. Unknown -> English.
export function deviceLang(value) {
  if (typeof value === 'string') return value.trim().toLowerCase().startsWith('es') ? 'es' : 'en'
  if (typeof value === 'number' && value === DEVICE_LANG_ES) return 'es'
  return 'en'
}
