// Initial settings of a fresh install: everything empty, no demo address and
// no demo car. A private build only needs to change THIS file (never put a
// password or a token here: they would travel inside the app package).
export const DEFAULT_SETTINGS = {
  ha_url: '',
  ha_token: '',
  usuario: '',
  vin: '',
  script_calentar: '',
  script_parar: '',
  script_enfriar: '',
  script_enfriar_parar: '',
  script_cargar: '',
  script_cargar_parar: '',
  cargar_opciones: '50,75,100',
  modelo: 'auto',
  botones: ''
}

// Language of the phone settings page until another one is chosen there
export const PHONE_LANGUAGE = 'en'
