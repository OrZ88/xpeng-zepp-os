// Module-resolution hook: @zos/* and zml modules load from the test mocks.
const MOCKS = {
  '@zos/ui': 'ui.mjs',
  '@zos/router': 'router.mjs',
  '@zos/page': 'page.mjs',
  '@zos/interaction': 'interaction.mjs',
  '@zos/device': 'device.mjs',
  '@zos/storage': 'storage.mjs',
  '@zos/utils': 'utils.mjs',
  '@zos/display': 'display.mjs',
  '@zos/sensor': 'sensor.mjs',
  '@zos/settings': 'settings.mjs',
  '@zos/i18n': 'i18n.mjs',
  '@zeppos/zml/base-page': 'zml.mjs',
  '@zeppos/zml/base-app': 'zml.mjs',
  '@zeppos/zml/base-side': 'zml.mjs'
}

export async function resolve(specifier, context, next) {
  const target = MOCKS[specifier]
  if (target) {
    return { url: new URL('./' + target, import.meta.url).href, shortCircuit: true }
  }
  return next(specifier, context)
}
