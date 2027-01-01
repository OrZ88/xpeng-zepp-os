// @zos/i18n mock: getText reads the fake system language (__FALSOS.lang),
// like the real po-based probe does with page/i18n/<locale>.po
export function getText(key) {
  if (key === 'lang') return globalThis.__FALSOS.lang || 'en'
  return ''
}
