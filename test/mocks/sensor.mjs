// @zos/sensor mock: counts vibrations
export const VIBRATOR_SCENE_SHORT_STRONG = 'one'
export const VIBRATOR_SCENE_NOTIFICATION = 'two'
export class Vibrator {
  start({ mode }) {
    globalThis.__FALSOS.buzz = mode
    globalThis.__FALSOS.vibrations += 1
  }
  stop() {}
}

// Geolocation and Compass: the test moves them with __FALSOS.gps / .compass
class Sensor {
  constructor(name) { globalThis.__FALSOS[name] = this; this.running = false; this.cb = null }
  start() { this.running = true }
  stop() { this.running = false }
  onChange(cb) { this.cb = cb }
  offChange(cb) { if (cb === this.cb) this.cb = null }
}
export class Geolocation extends Sensor {
  constructor() { super('gps'); this.status = 'V'; this.enabled = globalThis.__FALSOS.gpsAllowed !== false }
  getEnabled() { return this.enabled }
  getStatus() { return this.status }
  getLatitude() { return this.lat }
  getLongitude() { return this.lon }
  move(lat, lon) { Object.assign(this, { status: 'A', lat, lon }); this.cb() }
}
export class Compass extends Sensor {
  constructor() { super('compass'); this.angle = 'INVALID' }
  getStatus() { return this.angle !== 'INVALID' }
  getDirectionAngle() { return this.angle }
  turn(angle) { this.angle = angle; this.cb() }
}
