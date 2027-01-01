// @zos/settings mock: getLanguage returns the fake numeric code
// (__FALSOS.langCode), mirroring the real numeric result
export function getLanguage() {
  return globalThis.__FALSOS.langCode === undefined ? 2 : globalThis.__FALSOS.langCode
}
