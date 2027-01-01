// @zos/storage mock, in memory
export const localStorage = {
  getItem(k, d) {
    const r = globalThis.__FALSOS
    return k in r.map ? r.map[k] : d !== undefined ? d : null
  },
  setItem(k, v) {
    globalThis.__FALSOS.map[k] = String(v)
  },
  removeItem(k) {
    delete globalThis.__FALSOS.map[k]
  },
  clear() {
    globalThis.__FALSOS.map = {}
  }
}
export class LocalStorage {}
