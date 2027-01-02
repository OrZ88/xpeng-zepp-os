# Mi XPENG para Amazfit

![Mi XPENG para Amazfit](docs/images/hero.png)

[![CI](https://github.com/OrZ88/xpeng-zepp-os/actions/workflows/ci.yml/badge.svg)](https://github.com/OrZ88/xpeng-zepp-os/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Zepp OS](https://img.shields.io/badge/Zepp_OS-4.0-00b0d8.svg)

**Mi XPENG** es una app no oficial para relojes redondos Amazfit (Zepp OS).
Muestra en la muñeca el estado de tu coche XPENG — batería, autonomía, cierre,
clima, carga, lo que esté abierto — y te deja actuar sobre él: cerrar y abrir,
calentarlo o enfriarlo, abrir el maletero, fijar el límite de carga y volver
andando a donde aparcaste.

**[Visita la web](https://orz88.github.io/xpeng-zepp-os/)**: qué hace, cómo se instala y todas las
pantallas, en invierno y en verano, desde el navegador.

El reloj no habla con el coche ni con los servidores de XPENG: habla con **tu
propio Home Assistant**, que a su vez se comunica con el coche a través de
la [integración xpeng](https://github.com/xpengtoolkit/xpengtoolkit). Nada
se envía a ningún otro sitio y nada se comparte con este proyecto.

> ### No oficial, personal, bajo tu responsabilidad
>
> - Este proyecto no lo hacen, avalan ni respaldan ni XPENG, ni Amazfit, ni
>   Zepp. Todos los nombres y marcas pertenecen a sus dueños.
> - La app envía órdenes reales a un coche real. Abrir, ventilar, maletero y
>   puerto de carga hacen que el coche reaccione en el mundo físico. Piensa
>   antes de tocar.
> - Es una herramienta personal, no un producto: no está en ninguna tienda
>   de apps y no hay un equipo de soporte detrás.

## Estado: proyecto joven, probado en un reloj

Una batería de pruebas ejecuta las páginas reales de la app contra un reloj y
un Home Assistant simulados por el propio proyecto. Se ha abierto en un reloj real, un
T-Rex 3 Pro, con los datos de un G6 real; no se han probado todas las órdenes. Las pantallas están diseñadas
para relojes redondos de 480 × 480 o 466 × 466 con Zepp OS API 4.0; cualquier
otra combinación no está probada. Si la pruebas en un aparato real, la
plantilla de issue *Tested device report* sirve para contar qué funcionó.

## Pantallas

<table>
<tr>
<td align="center" width="33%"><img src="docs/images/es/main-winter.png" width="230" alt="Principal, cargando y calentando"><br><b>Principal, cargando y calentando</b></td>
<td align="center" width="33%"><img src="docs/images/es/main-summer.png" width="230" alt="Principal, con dos cosas abiertas"><br><b>Principal, con dos cosas abiertas</b></td>
<td align="center" width="33%"><img src="docs/images/es/card.png" width="230" alt="Tarjeta rápida"><br><b>Tarjeta rápida</b></td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/images/es/charging.png" width="230" alt="Carga"><br><b>Carga</b></td>
<td align="center" width="33%"><img src="docs/images/es/charge-plugged.png" width="230" alt="Enchufado, sin cargar"><br><b>Enchufado, sin cargar</b></td>
<td align="center" width="33%"><img src="docs/images/es/charge-end.png" width="230" alt="Carga terminada"><br><b>Carga terminada</b></td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/images/es/climate-winter.png" width="230" alt="Clima, un toque"><br><b>Clima, un toque</b></td>
<td align="center" width="33%"><img src="docs/images/es/climate-heating.png" width="230" alt="Calentando"><br><b>Calentando</b></td>
<td align="center" width="33%"><img src="docs/images/es/climate-summer.png" width="230" alt="Enfriando"><br><b>Enfriando</b></td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/images/es/customize.png" width="230" alt="Personalizar"><br><b>Personalizar</b></td>
<td align="center" width="33%"><img src="docs/images/es/hour.png" width="230" alt="Listo a una hora"><br><b>Listo a una hora</b></td>
<td align="center" width="33%"><img src="docs/images/es/seats-winter.png" width="230" alt="Asientos"><br><b>Asientos</b></td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/images/es/controls.png" width="230" alt="Controles"><br><b>Controles</b></td>
<td align="center" width="33%"><img src="docs/images/es/find.png" width="230" alt="Dónde está el coche"><br><b>Dónde está el coche</b></td>
<td align="center" width="33%"><img src="docs/images/es/confirm.png" width="230" alt="Confirmación"><br><b>Confirmación</b></td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/images/es/how-much.png" width="230" alt="¿Cuánto quieres cargar?"><br><b>¿Cuánto quieres cargar?</b></td>
<td align="center" width="33%"><img src="docs/images/es/my-buttons.png" width="230" alt="Mis botones"><br><b>Mis botones</b></td>
<td align="center" width="33%"><img src="docs/images/es/warnings.png" width="230" alt="Avisos"><br><b>Avisos</b></td>
</tr>
</table>

Estas imágenes se dibujan con los elementos que la app crea de verdad, con
datos inventados.

## Qué puedes hacer

- **Leer**: batería, autonomía, kilómetros, hora del último dato, cierre,
  X-Guard, qué está abierto, temperatura interior y objetivo, niveles de
  asientos y volante, estado de carga, potencia, a qué hora acaba, límite y última
  carga.
- **La foto del coche lo cuenta todo a la vez**: lo abierto en rojo, el cable y la luz que
  lo recorre al cargar, el habitáculo caliente o frío y el anillo azul de X-Guard.
- **Avisos**: ruedas bajas, revisión, actualizaciones del coche y mensajes de la app de XPENG.
- **La respuesta del coche**: cada orden acaba con lo que contestó el propio coche.
- **Actuar**: cerrar (activando X-Guard si quieres) y abrir, calentar o
  enfriar el coche, tenerlo listo a una hora, desempañar delante y detrás, máximo frío, asientos
  calefactados y ventilados, volante, ventanas, maletero, puerto de carga,
  límite de carga (80, 90 o 100 %), empezar y parar la carga, luces y claxon.
- **¿Cuánto quieres cargar?**: con tu propio script de carga, el reloj te lo
  pregunta y le pasa la respuesta.
- **Mis botones**: hasta cuatro tuyos; cada uno llama a un script, una escena o una
  automatización de tu Home Assistant. Ver [docs/my-buttons.md](docs/my-buttons.md) (en inglés).
- **Sin scripts obligatorios**: con la integración xpeng basta para todo lo demás.
- **Tu modelo**: G6, G9 o P7, reconocido solo o elegido en el móvil.
- **Invierno o verano**: un interruptor en el móvil cambia el botón principal
  de **Calentar** a **Enfriar** y los controles de clima y asientos.
- **Dónde está el coche**: una flecha, la distancia en línea recta y los
  minutos andando aproximados.
- **Idiomas**: español e inglés en el reloj, según su idioma. En los
  ajustes del móvil se elige con un botón (Zepp no da acceso al idioma del
  teléfono).
- **Confirmaciones**: abrir cosas, quitar X-Guard y parar la carga piden un
  segundo toque en 4 segundos.
- **Sin rastreo**: sin analíticas, sin cuentas, sin servidores de terceros.
  Ver [Privacidad](#privacidad).

## Requisitos

- Un reloj Amazfit con Zepp OS y pantalla redonda de 480 × 480 o 466 × 466
  (ver [Compatibilidad](#compatibilidad)).
- La app Zepp en el móvil, con el modo desarrollador activado.
- Solo para compilarla tú: un ordenador con Node.js 20 o superior.
- Home Assistant accesible desde el móvil por **HTTPS** (certificado válido,
  por ejemplo con [Nabu Casa](https://www.nabucasa.com) o con tu propio
  proxy inverso), con la
  [integración xpeng](https://github.com/xpengtoolkit/xpengtoolkit)
  instalada y funcionando.
- Un usuario de Home Assistant para el reloj que **no** sea administrador.

## Compatibilidad

Diseñada para dispositivos Zepp OS de pantalla redonda con API 4.0 y
resolución 480 × 480 o 466 × 466. La app solo pide la plataforma `r`
(redonda) y la API 4.0 en `app.json`; cualquier pantalla más pequeña,
rectangular o más antigua no está probada y probablemente se verá mal.
Se ha abierto en un reloj real: ver
[Estado](#estado-proyecto-joven-probado-en-un-reloj).

## Cómo funciona

```mermaid
flowchart LR
    W["App del reloj<br>6 pantallas<br>+ tarjeta"] -- "Bluetooth, a través<br>de la app Zepp" --> P["Servicio en el móvil"]
    S["Página de ajustes<br>en la app Zepp"] -- "dirección, ID del coche,<br>usuario, contraseña" --> P
    P -- "HTTPS, con el<br>usuario del reloj" --> HA["Tu Home Assistant"]
    HA --> I["integración xpeng"]
    I -- "nube" --> COCHE["Tu coche"]
```

En palabras:

1. El reloj muestra seis pantallas que se recorren deslizando. Cuando una
   pantalla necesita datos, se lo pide al servicio del móvil.
2. Ese servicio entra en Home Assistant con el usuario que configuraste,
   lee las entidades del coche una a una y ejecuta las órdenes que tocas.
   Solo contacta con la dirección de Home Assistant que pongas, por HTTPS.
3. Tu Home Assistant habla con el coche a través de la integración xpeng y
   de la nube de XPENG. Esa parte es tarea de la integración, no de esta
   app.

La descripción técnica completa, con el protocolo de mensajes y las reglas
de seguridad, está en [docs/architecture.md](docs/architecture.md) (en
inglés).

## Instalación

Necesitas unos 15 minutos y ningún conocimiento de programación. El orden
importa: primero Home Assistant, luego el reloj.

### 1. Home Assistant: localiza las entidades de tu coche

La [integración xpeng](https://github.com/xpengtoolkit/xpengtoolkit) debe
estar ya instalada y tu coche debe aparecer en Home Assistant. Abre
**Ajustes → Herramientas para desarrolladores → Estados** y busca `xpeng`.
Verás entidades como estas:

```
sensor.xpeng_1234abcd_battery
lock.xpeng_1234abcd_door_lock
climate.xpeng_1234abcd_climate
```

La parte del medio (`1234abcd` en el ejemplo) es el **identificador del
coche**. Apúntalo: lo pegarás en los ajustes de la app. Solo admite letras
minúsculas y números.

### 2. Home Assistant: crea un usuario para el reloj

1. **Ajustes → Personas → Usuarios → Añadir usuario**.
2. Elige un nombre (por ejemplo `reloj`) y una contraseña que puedas teclear
   en un móvil.
3. Déjalo **sin administrador** y **sin autenticación en dos pasos**: la app
   no puede introducir un segundo código.

Lee [Seguridad](#seguridad) antes de seguir: un usuario normal de Home
Assistant puede controlar más cosas que las del coche.

### 3. Zepp: modo desarrollador

En el móvil, abre la app Zepp → **Perfil → Ajustes → Acerca de** y toca el icono
de arriba **siete veces**. La app confirma que el modo desarrollador queda
activado.

### 4. Instala la app en el reloj

En la app Zepp, abre el escáner del modo desarrollador y escanea el código de la
pantalla de tu reloj:

<table>
<tr>
<td align="center"><img src="docs/images/qr-480.png" width="230" alt="QR, 480 × 480"><br><b>480 × 480</b><br>por ejemplo T-Rex 3, T-Rex 3 Pro 48 mm, Balance</td>
<td align="center"><img src="docs/images/qr-466.png" width="230" alt="QR, 466 × 466"><br><b>466 × 466</b><br>por ejemplo T-Rex 3 Pro 44 mm, Active 2</td>
</tr>
</table>

Los códigos descargan la app ya compilada de este repositorio
([`docs/install`](docs/install)); siempre apuntan a la última versión, y
escanearlos otra vez la actualiza. ¿No se instala? Compílala tú:

<details>
<summary><b>Compilarla en tu ordenador</b></summary>

Necesitas además una cuenta gratuita en <https://developer.zepp.com>.

```sh
git clone https://github.com/OrZ88/xpeng-zepp-os.git
cd xpeng-zepp-os
npm ci
npx @zeppos/zeus-cli@1.10.3 login
npx @zeppos/zeus-cli@1.10.3 preview
```

- `login` abre un navegador donde inicias sesión con esa cuenta.
- `preview` muestra un código QR. Escanéalo con la app Zepp (el móvil debe
  estar en la misma red que el ordenador) y la app se abre en el reloj.
- Para empaquetar la app en lugar de previsualizarla, ejecuta
  `npx --yes @zeppos/zeus-cli@1.10.3 build`.

</details>

### 5. Primera configuración en el móvil

En la app Zepp, abre **Mi XPENG** en la lista de apps del reloj y entra en
sus ajustes:

1. En **Dirección, coche y scripts**, pon la **dirección de Home Assistant**, por
   ejemplo `https://ha.ejemplo.com`: solo la dirección, con `https://`, sin
   ruta ni barra final.
2. En **Dirección, coche y scripts**, pon el **identificador del coche** que apuntaste en el
   paso 1.
3. Arriba, escribe el **usuario** (`reloj`) y su **contraseña**, y toca
   **Probar conexión**. Debe responder
   *Connected. You can now use the watch.*

Qué pasa con tu contraseña: se usa una sola vez para entrar y luego se
borra. El móvil guarda solo un permiso revocable ligado a la dirección de
Home Assistant; el token de acceso de corta duración vive en memoria. El
botón **Desconectar** de esa misma página revoca ese permiso
en Home Assistant.

Si usas tus propios scripts de calentar o enfriar (opcional), rellénalos
también en **Dirección, coche y scripts**: ver
[docs/heating-script.md](docs/heating-script.md) (en inglés). El de carga va en
el mismo sitio: ver [docs/charging-script.md](docs/charging-script.md). En
**Tu coche** eliges el modelo de la foto, o lo dejas en **Automático**. En **Mis
botones** añades los tuyos.

La primera vez que abras **Buscar**, el reloj puede pedir permiso para usar
su ubicación.

Ya puedes abrir **Mi XPENG** en el reloj.

### Lo que la integración puede no permitir

Según su versión y sus opciones, la integración xpeng puede **no** permitir
por defecto abrir el coche de forma remota, ventilar, abrir el maletero o el
puerto de carga. Cuando ocurre, el reloj muestra *Home Assistant no lo
permite* y el coche no hace nada. Revisa las opciones de la integración en
Home Assistant (**Ajustes → Dispositivos y servicios → xpeng →
Configurar**) y activa solo lo que aceptes.

## Las pantallas en detalle

### Principal

La foto es el estado del coche, todo a la vez: en rojo lo que esté abierto (capó,
maletero, ventanas y las dos puertas del lado izquierdo), el cable y una luz verde
que lo recorre mientras carga, el habitáculo caliente o frío y el anillo azul de
X-Guard. Encima, batería y autonomía. La línea de debajo lo dice con palabras,
primero lo más importante, o si no, la hora del último dato. Al tocar el coche se
piden datos frescos. Tres botones: el cierre, **X-Guard** y **Calentar** /
**Enfriar**.

### Controles

**Ventanas**, **Maletero** y **Puerto** (el de carga): abrir pide confirmación
y cerrar va directo. **Buscar** abre *Dónde está el coche*.

### Carga

El coche se llena con su batería. Mientras carga, la línea de puntos es el límite y
debajo está la hora a la que acaba, con la potencia y la corriente. Si está
enchufado sin cargar, o ha terminado, lo dice. **Límite** lo fija en 80, 90 o
100 %. El otro botón es el que haga falta en ese momento: **Cargar**, **Parar**,
**Abrir puerto** o **Cerrar puerto**.

Con un [script de carga](docs/charging-script.md), **Cargar** pregunta cuánto y le
pasa tu elección al script. Mientras el script espera, la pantalla dice *Enchufa
el coche*.

### Clima

Un botón grande, **Calentar** (o **Enfriar**), lo prepara todo de una vez a la
temperatura que elegiste en el móvil. Mientras trabaja, un anillo se llena según se
acerca, con la temperatura de dentro y la hora a la que debería estar: esa hora se
calcula por lo rápido que cambia la temperatura, así que tarda unos minutos en
salir.

En **Personalizar** está el resto:

- **A una hora**: el coche se prepara solo para esa hora, una vez. Usa las
  programaciones de clima del propio coche a través de la integración (una suya, de un
  solo uso; las tuyas no se tocan) y empieza con la antelación que hace
  falta según los grados que falten: unos 7 minutos para 2 grados, 25 como mucho. Es una
  estimación, sacada de un G6 real en invierno. Esas programaciones no llevan temperatura: usa la del coche.
- **Asientos**, uno a uno: cada toque pasa al nivel siguiente, y **Calentar** y
  **Enfriar** repiten lo último que elegiste. En invierno, los
  cuatro asientos calefactados y el volante; en verano, los dos delanteros.
- Desempañar **Delante** y **Detrás** en invierno; **Máx. frío** en verano.

### Mis botones

Los que hayas creado en el móvil: app Zepp → Mi XPENG → ajustes → **Mis
botones**. Si no hay ninguno, la pantalla lo explica. Cada botón pregunta antes
de enviar, salvo que lo desactives.

### Avisos

- Una rueda por debajo de 2,1 bar, o 0,3 bar por debajo de la otra de su eje.
- La revisión a 30 días o 1000 km, o menos.
- Una actualización lista para el coche.
- Los mensajes de la app de XPENG de los últimos 14 días (por ejemplo, que el
  modo centinela notó un golpe). La integración los recibe en alemán: los
  conocidos salen traducidos; los demás dicen de qué tratan, con el original.

Debajo están siempre las cuatro presiones, los días que faltan para la revisión y
los kilómetros. La integración no publica los testigos del cuadro (calibración de
cámaras, averías...), así que el reloj no puede saberlos.

### En el móvil

**Invierno** o **Verano**, la temperatura al preparar el coche en esa estación y
**X-Guard al cerrar** están en los ajustes de la app (app Zepp → Mi XPENG →
ajustes), junto a **Mis botones**. El reloj los coge la próxima vez que lee la
pantalla Principal.

### Dónde está el coche

La flecha señala el coche en línea recta desde donde estás: no conoce las
calles. Los minutos son una estimación (un 30 % más que la línea recta, a 75 m
por minuto). La posición es la última que dio el coche, con su hora: en un
garaje sin cobertura puede ser antigua. Si no sale la flecha, mueve el reloj
haciendo un 8 para calibrar la brújula. **Luces** y **Claxon** ayudan en los
últimos metros.

## Qué significan las vibraciones

El reloj solo vibra para contestar a una orden al coche:

- **Un toque** y texto verde, *Hecho por el coche*: el coche lo ha confirmado.
  Con tus botones y scripts dice *Enviado*: Home Assistant aceptó la llamada.
- **Dos toques** y texto naranja: ha fallado, o nadie lo ha confirmado. El
  texto lo dice: con *Sin respuesta: comprueba el coche*, mira antes de repetir.

La respuesta del coche suele tardar unos segundos; mientras tanto el reloj dice
*Esperando al coche…*. *El coche no tiene conexión* significa que no se ha hecho
nada: pasa en garajes sin cobertura. La respuesta sale de
`sensor.xpeng_<ID>_command_feedback`; si tu versión de la integración no lo
tiene, el reloj solo dice *Enviado*.

## Botones y confirmaciones

| Pantalla | Botón | Qué hace | ¿Segundo toque? |
| --- | --- | --- | --- |
| Principal | Cerrado | Abrir el coche | Sí — *¿Abrir el coche?* |
| Principal | Abierto | Cerrar el coche (y activar X-Guard, si lo elegiste) | No |
| Principal | X-Guard | Activar X-Guard | No |
| Principal | Vigilando | Quitar X-Guard | Sí — *¿Quitar la vigilancia?* |
| Principal, Clima | Calentar / Enfriar y luego Parar | Preparar el coche y parar | No |
| Principal | Foto del coche / línea del dato | Pedir datos frescos | No |
| Controles | Ventanas, Maletero, Puerto | Ventilar o abrir | Sí |
| Controles | Los mismos, si están abiertos | Cerrar | No |
| Controles | Buscar | Abrir *Dónde está el coche* | No |
| Dónde está el coche | Luces, Claxon | Encender las luces, tocar el claxon | No |
| Clima | Personalizar | Abrir la hora, los asientos y los cristales | No |
| Personalizar | Delante, Detrás, Máx. frío | Sí / no | No |
| Personalizar | A una hora → Programar / Quitar | Tener el coche listo a esa hora, una vez | No |
| Personalizar | Asientos → cada asiento y el volante | Nivel siguiente | No |
| Carga | Límite | Elegir 80, 90 o 100 % | Tu elección es la confirmación |
| Carga | Cargar | Empezar a cargar | No |
| Carga | Abrir puerto / Cerrar puerto | El puerto de carga | Solo para abrir |
| Carga | Cargar (con script) | Preguntar cuánto y lanzar tu script | Tu respuesta es la confirmación |
| Carga | Parar | Parar la carga | Sí — *¿Parar la carga?* |

La confirmación muestra un círculo grande con *Toca otra vez*. Tócalo en menos
de 4 segundos y la orden se ejecuta; si no, se cancela sola.

Las órdenes se envían **exactamente una vez** y nunca se repiten solas: si el
móvil o el servidor no responden, el reloj te pide que compruebes el coche.

## Entidades que usa la app

`<ID>` es el identificador de tu coche. Las entidades dependen de la versión de
la integración y del coche: si falta una, su hueco muestra `--` o *Sin datos* y
no se envía nada.

| Entidad | Qué es | Dónde |
| --- | --- | --- |
| `sensor.xpeng_<ID>_battery` | Batería (%) | Principal, Carga |
| `sensor.xpeng_<ID>_range` | Autonomía estimada | Principal |
| `sensor.xpeng_<ID>_odometer` | Kilómetros totales | Avisos |
| `sensor.xpeng_<ID>_last_data_update` | Hora del último dato | Principal |
| `lock.xpeng_<ID>_door_lock` | Cierre | Principal |
| `switch.xpeng_<ID>_x_guard` | X-Guard | Principal |
| `binary_sensor.xpeng_<ID>_bonnet`, `_trunk`, `_doors`, `_windows` | Qué está abierto | Principal |
| `cover.xpeng_<ID>_windows`, `_trunk`, `_charge_port` | Ventanas, maletero, puerto de carga | Controles, Carga |
| `sensor.xpeng_<ID>_latitude`, `_longitude` | Última posición del coche | Dónde está el coche |
| `button.xpeng_<ID>_flash_lights`, `_honk_horn` | Luces y claxon | Dónde está el coche |
| `button.xpeng_<ID>_force_update` | Pedir datos frescos | Principal |
| `climate.xpeng_<ID>_climate` | Clima, temperatura interior y objetivo | Clima, Principal |
| `sensor.xpeng_<ID>_hvac_schedules` | Programaciones de clima del coche | Listo a una hora |
| `switch.xpeng_<ID>_front_defrost`, `_rear_window_defroster` | Desempañar | Personalizar (invierno) |
| `switch.xpeng_<ID>_maximum_cooling` | Máximo frío | Personalizar (verano) |
| `select.xpeng_<ID>_driver_seat_heating`, `_passenger_seat_heating`, `_left_rear_seat_heating`, `_right_rear_seat_heating` | Asientos calefactados | Asientos (invierno) |
| `select.xpeng_<ID>_steering_wheel_heating` | Volante calefactado | Asientos (invierno) |
| `select.xpeng_<ID>_driver_seat_ventilation`, `_passenger_seat_ventilation` | Asientos ventilados | Asientos (verano) |
| `binary_sensor.xpeng_<ID>_charging`, `_plugged_in` | Cargando, cable conectado | Carga |
| `sensor.xpeng_<ID>_charge_power`, `_charge_current`, `_charge_time_remaining` | Potencia, corriente, tiempo restante | Carga |
| `sensor.xpeng_<ID>_last_charge_energy`, `_last_charge_range_added` | Última carga | Carga |
| `sensor.xpeng_<ID>_tyre_pressure_…`, `_next_maintenance`, `_last_notification` | Ruedas, revisión, mensajes | Avisos |
| `sensor.xpeng_<ID>_command_feedback` | Lo que contestó el coche | Todas las órdenes |
| `number.xpeng_<ID>_charge_limit` | Límite de carga (%) | Carga |
| `switch.xpeng_<ID>_charging` | Empezar y parar la carga | Carga |
| `script.<nombre>` | Tus scripts opcionales | Principal, Clima |

## Calentar y enfriar: con o sin tus propios scripts

Sin scripts (lo normal), **Calentar** y **Enfriar** encienden el clima, ponen la
temperatura elegida en el móvil y los asientos como los dejaste la última
vez (la primera, el del conductor al máximo); **Parar** lo apaga todo. **En este modo nada se
apaga solo**: acuérdate de tocar **Parar**.

Con tus propios scripts de Home Assistant decides qué pasa y cuánto dura, por
ejemplo 15 minutos y apagar. Hay ejemplos completos en
[docs/heating-script.md](docs/heating-script.md) (en inglés).

## La tarjeta rápida

La tarjeta muestra, sobre la misma foto del coche, la última batería, autonomía y estado del cierre
que la app guardó en el reloj. No puede hablar con el móvil (así
funcionan las tarjetas de Zepp OS), por eso avisa en naranja cuando el dato es viejo:
abre la app para refrescar. Los tres botones redondos (abrir la app, calentar o enfriar,
cargar) te llevan a esa pantalla, donde tocas para hacerlo: la tarjeta nunca envía órdenes.

## Privacidad

- La app contacta con **un** solo servidor: la dirección de Home Assistant
  que escribas. Por HTTPS y con tu propio usuario. No contacta con nada más.
- Sin analíticas, sin informes de errores, sin cuentas, sin servicios de
  terceros.
- La contraseña se usa una vez para entrar y se borra; en el móvil queda solo
  un permiso revocable ligado a la dirección. El token de acceso vive en
  memoria unos 30 minutos.
- *Dónde está el coche* compara dos posiciones: la del coche, leída de tu Home
  Assistant, y la del GPS del reloj. La comparación se hace en el reloj; no se
  guarda ninguna y la del reloj nunca sale de él.
- El reloj guarda en su memoria local los últimos datos del coche para que
  las pantallas se abran al instante; esa memoria no guarda ni la
  posición ni credenciales.
- Los datos de tu coche ya viajan por la nube de XPENG porque la integración
  usa la infraestructura de la propia app del coche. Eso es inherente a la
  integración y a tu coche; esta app no añade nada encima.

## Seguridad

- Crea en Home Assistant un usuario **solo para el reloj**, sin administrador
  y sin autenticación en dos pasos.
- Conoce el límite: en Home Assistant, un usuario normal (no administrador)
  puede **leer y controlar todas las entidades de tu instancia**, no solo
  las del coche. No hay permisos por entidad para usuarios locales en las
  versiones actuales de Home Assistant. Protege en consecuencia tu móvil
  y la contraseña de ese usuario.
- Cómo revocar: **Desconectar** en los ajustes de la app revoca en el acto el
  permiso en Home Assistant. Borrar el usuario en Home Assistant
  (**Ajustes → Personas → Usuarios**) también invalida la sesión guardada en
  el móvil. Usa ambas cosas cuando dejes de usar la app.
- La app solo acepta direcciones `https://`, nunca envía una orden dos veces
  y pide un segundo toque antes de cualquier cosa que abra el coche.

Si encuentras un problema de seguridad, repórtalo en privado:
[SECURITY.md](SECURITY.md) (en inglés).

## Resolución de problemas

| Mensaje | Significado | Qué hacer |
| --- | --- | --- |
| *Sin datos* / `--` | Falta una entidad o es desconocida | Comprueba el identificador y que la entidad existe (Herramientas para desarrolladores → Estados) |
| *Sin datos todavía* | La app aún no tiene valor para ese control | Abre la app y espera a que lea; comprueba que la entidad existe |
| *Dato de hace N h* (naranja) | El coche duerme y su dato es viejo | Toca la foto del coche para pedir datos frescos; despierta el coche si hace falta |
| *Sin conexión con Home Assistant* | El servidor no responde | Revisa la dirección, el certificado HTTPS y que el móvil llegue a tu Home Assistant |
| *Home Assistant dio un error* | El servidor respondió pero lo rechazó todo | Comprueba que el usuario del reloj existe; mira el registro de Home Assistant |
| *No se pudo leer el coche* | No se pudo leer una pantalla | Revisa el identificador y las entidades de esa pantalla |
| *Sin conexión con el móvil* | El reloj no llega al móvil | Abre la app Zepp, ten el móvil cerca, revisa el Bluetooth |
| *Vuelve a poner la contraseña en la app Zepp* | El permiso guardado ya no vale | Escribe la contraseña otra vez en los ajustes; si ese usuario usa 2FA, usa uno sin segundo código |
| *Clave incorrecta (401)* | Home Assistant rechazó el token de acceso | Lo mismo: entra de nuevo desde la página de ajustes |
| *Home Assistant no lo permite* | La orden fue rechazada (400/500) | Normalmente la integración no permite abrir, ventilar, maletero o puerto; revisa sus opciones |
| *Cerrado, pero X-Guard no se activó* | El cierre fue bien y la segunda orden no | Toca **X-Guard** otra vez |
| *Buscando GPS…* | El reloj aún no tiene posición | Sal al exterior y espera un poco |
| *El coche no da su posición* | La integración no tiene coordenadas | Comprueba las entidades de latitud y longitud |
| *Sin respuesta: comprueba el coche* | Se envió la orden pero no hubo respuesta | Las órdenes no se repiten: comprueba el coche tú mismo |
| *Acción no permitida* / *No se pudo hacer* | La acción no se pudo ejecutar | Revisa las entidades implicadas y el registro de la integración |
| Ajustes: *Usuario o contraseña incorrectos* | Home Assistant rechazó el acceso | Vuelve a escribir el usuario y la contraseña del reloj |
| Ajustes: *Ese usuario pide un segundo código* | El usuario tiene 2FA | Usa un usuario sin autenticación en dos pasos |
| Ajustes: *Sin respuesta del servidor* | La dirección no respondió | Revisa la dirección y la red |

## Desarrollo y pruebas

```sh
npm ci
npm test                              # node --test, sin necesidad de reloj
npx --yes @zeppos/zeus-cli@1.10.3 build
```

- Toda la lógica de Home Assistant está en `lib/ha.js` (pura, sin imports de
  Zepp OS), así que corre con node normal; el reloj y el móvil solo la conectan.
- La interfaz entre reloj y móvil es un protocolo cerrado de grupos de
  estado y acciones con códigos de error; ver
  [docs/architecture.md](docs/architecture.md).
- Todo el texto visible sale de `lib/i18n.js` (inglés y español).
- El CI ejecuta las pruebas en Node 20 y 22
  ([.github/workflows/ci.yml](.github/workflows/ci.yml)).

Las reglas del proyecto están en [CONTRIBUTING.md](CONTRIBUTING.md) (en
inglés).

## Contribuir

Los informes de errores, de dispositivos probados, las traducciones y los
arreglos pequeños son bienvenidos. Lee primero
[CONTRIBUTING.md](CONTRIBUTING.md); para problemas de seguridad usa
[SECURITY.md](SECURITY.md), nunca un issue público.

## Licencia

MIT — ver [LICENSE](LICENSE). Los recursos de terceros y sus licencias están
en [docs/NOTICE.md](docs/NOTICE.md).

## Agradecimientos

- [XpengHA](https://github.com/kabuumsound/XpengHA) de kabuumsound — la idea
  original de una app de reloj para XPENG a través de Home Assistant (Wear
  OS, MIT). Este proyecto no comparte código con ella.
- [xpengtoolkit](https://github.com/xpengtoolkit/xpengtoolkit) — la
  integración de Home Assistant que hace posible todo esto.
- [Pictogrammers](https://pictogrammers.com) — los iconos Material Design
  Icons que usa la app.

## Marcas

XPENG, Amazfit y Zepp son marcas de sus respectivos dueños. Este proyecto no
está afiliado, avalado ni conectado con ninguna de ellas, y usa los nombres
solo para describir con qué funciona el software.
