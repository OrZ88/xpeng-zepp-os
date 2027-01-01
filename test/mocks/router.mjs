export function push(o) { globalThis.__FALSOS.push = o }
export function replace(o) { globalThis.__FALSOS.replaced = (globalThis.__FALSOS.replaced || 0) + 1 }
