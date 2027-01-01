// @zos/interaction mock
export const GESTURE_UP = 1
export const GESTURE_DOWN = 2
export const GESTURE_LEFT = 3
export const GESTURE_RIGHT = 4
export function onGesture(cb) {
  globalThis.__FALSOS.gesture = cb
}
export function offGesture() {}
