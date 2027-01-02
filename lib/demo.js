// Made-up car for the demonstration: whoever has no Home Assistant yet can see
// the app. Nothing is read, sent or stored while it is on.
const ago = (min) => new Date(Date.now() - min * 60000).toISOString()

export function demoAnswer(method, params) {
  if (method === 'ACCION') return { ok: true, since: 0 }
  if (method === 'RESPUESTA') return { ok: true, state: 'done' }
  const summer = params.season === 'summer'
  const clima = summer ? { estado: 'off', actual: 31, objetivo: 20 } : { estado: 'off', actual: 8, objetivo: 22 }
  const programa = { hora: '05:40', activa: false }
  const data = {
    principal: {
      bateria: 78, autonomia: 342, odometro: 12480, ultimo_dato: ago(3), cierre: 'locked', xguard: 'on', calentando: 'off', clima,
      cargando: 'on', enchufado: 'on', restante: 95, limite: 90,
      capo: 'off', maletero_abierto: 'off', puertas: 'off', ventanas_abiertas: 'off', abiertas: [], modelo: null, botones: []
    },
    controles: { ventanas: 'closed', maletero: 'closed', puerto: 'closed' },
    clima: summer
      ? { clima, max_frio: 'off', calentando: 'off', programa }
      : { clima, desempanar_del: 'off', desempanar_tra: 'off', calentando: 'off', programa },
    asientos: summer
      ? { ventila_conductor: 'Ventilation 2', ventila_pasajero: 'Off' }
      : { asiento_conductor: 'Heat 2', asiento_pasajero: 'Off', asiento_tras_izq: 'Off', asiento_tras_der: 'Off', volante: 'Low' },
    carga: { bateria: 78, cargando: 'on', enchufado: 'on', potencia: 7.2, corriente: 32, restante: 95, limite: 90, puerto: 'open' },
    avisos: { ruedas: [2.4, 2.4, 2.8, 2.8], revision: 21, revision_km: null, actualizacion: null, mensajes: [] }
  }[params.group]
  return data ? { ok: true, group: params.group, data } : { ok: false, error: 'ha' }
}
