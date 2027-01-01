// @zos/device mock: configurable width (480 or 466)
export const SCREEN_SHAPE_ROUND = 1
export function getDeviceInfo() {
  const r = globalThis.__FALSOS
  return { width: r.width, height: r.width, screenShape: SCREEN_SHAPE_ROUND }
}
