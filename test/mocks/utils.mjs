// @zos/utils mock: px() scales design units (480) to the real device width
export function px(v) {
  const r = globalThis.__FALSOS
  return Math.round((v * r.width) / 480)
}
export const log = {
  getLogger() {
    return { debug() {}, info() {}, warn() {}, error() {} }
  }
}
