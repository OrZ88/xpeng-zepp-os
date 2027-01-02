// @zos/page mock: captures setScrollMode (with its on_page)
export const SCROLL_MODE_FREE = 0
export const SCROLL_MODE_SWIPER = 1
export const SCROLL_MODE_SWIPER_HORIZONTAL = 2
export function setScrollMode(o) {
  globalThis.__FALSOS.scroll = o
}
export function setScrollLock() {}
export function scrollTo() {}
export const SCROLL_ANIMATION_NONE = 0
export function swipeToIndex({ index }) {
  globalThis.__FALSOS.swiped = index
  globalThis.__FALSOS.scroll.options.modeParams.on_page(index)
}
export const getSwiperIndex = () => (globalThis.__FALSOS.swiped || 0) + 1
