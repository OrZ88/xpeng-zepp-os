// @zos/page mock: captures setScrollMode (with its on_page)
export const SCROLL_MODE_FREE = 0
export const SCROLL_MODE_SWIPER = 1
export const SCROLL_MODE_SWIPER_HORIZONTAL = 2
export function setScrollMode(o) {
  globalThis.__FALSOS.scroll = o
}
export function setScrollLock() {}
export function scrollTo() {}
