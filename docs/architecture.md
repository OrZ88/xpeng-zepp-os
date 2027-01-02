# Architecture

This page explains how the app is built for anyone who wants to change it.
The user-facing description lives in the README.

## The big picture

```mermaid
flowchart LR
    WATCH["Watch page<br>6 screens, find page"] -- "ESTADO / ACCION / RESPUESTA<br>(codes only)" --> SIDE
    CARD["Quick card"] -- "cached data only" --> CACHE
    WATCH --> CACHE["Watch local cache<br>car data only"]
    SETTINGS["Settings page<br>(in the Zepp app)"] -- "user, password,<br>address, car ID" --> STORE
    STORE["Phone storage<br>(settingsStorage)"] --> SIDE["Side service<br>app-side/index.js"]
    SETTINGS -- "login / test / logout" --> SIDE
    SIDE -- "HTTPS with the<br>watch user" --> HA["Home Assistant"]
    HA --> XP["xpeng integration"]
    XP -- "cloud API" --> CAR["Your car"]
```

There are four runtime pieces, each with its own Zepp OS entry point:

| Piece | Entry | Runs on | Job |
| --- | --- | --- | --- |
| Watch page | `page/index.js` | Watch | Six horizontal screens, full-screen layers, all interaction |
| Find page | `page/find.js` | Watch | Arrow, distance, lights and horn |
| Side service | `app-side/index.js` | Phone | The only piece that talks to Home Assistant |
| Settings page | `setting/index.js` | Phone | Home Assistant login and configuration |
| Quick card | `app-widget/index.js` | Watch | Card with the last known data; its shortcuts open a screen of the app |

`lib/` holds the logic that must be testable without Zepp OS: `ha.js` (all
Home Assistant decisions), `format.js` (units, colors, levels), `i18n.js`
(both dictionaries and `t()`), `prefs.js` (season,
temperatures, X-Guard on lock), `geo.js` (distance, bearing, arrow),
`defaults.js` (initial settings of a build), `detect-lang.js` (watch language, device
side only). Nothing in `lib/` imports `@zos`, so `node --test` can run it.

## Message protocol

The watch page and the side service exchange three requests through zml:

- `ESTADO` with `{ group, season }` → reads a group of entities →
  `{ ok, group, data }` or `{ ok: false, error }`.
- `ACCION` with `{ action, value }` → runs one action of the closed list →
  `{ ok: true }` or `{ ok: false, code }`. For orders that go straight to the
  car it adds `since`, the number of answers the car had given before.
- `RESPUESTA` with `{ since }` → waits about 11 s for the answers after that
  one → `{ ok, state }`, `done`, `rejected` (with the code of the car in
  `reply`) or `silent`. It only reads; nothing is sent again. Until it ends the watch
  sends no other order, so an answer is never taken for that of another one.

Answers only carry **codes**, never user-visible text and never secrets:
`sin_configurar`, `token`, `red`, `ha`, plus the action codes (`action`,
`no_response`, `ha_not_allowed`, `ha_error`, `guard`). The watch translates them
with `lib/i18n.js`. Unknown codes fall back to a generic message.

## Session and settings

`createSession` in `lib/ha.js` owns the Home Assistant login:

1. The settings page stores the user and a `clave_nueva` (new password)
   value; the side service reacts to the change.
2. The login uses the standard Home Assistant *login flow*
   (`/auth/login_flow` then `/auth/token`) and keeps only the **refresh
   grant**, stored as `sesion` and tied to the `ha_url` that issued it.
3. The access token lives in memory (~30 minutes). A rejected password is
   never retried automatically, because Home Assistant could lock the
   account; the user has to type it again.
4. The password is wiped from storage as soon as it is used.
5. `logout()` revokes the grant in Home Assistant (`/auth/revoke`) and
   wipes it from the phone. If the revoke request fails, the settings page
   says so: the user must also sign out in Home Assistant.

Settings validation (`validateSettings`) runs before anything goes out: an
empty address or car ID produces `sin_configurar` with **no request at
all**. Only `https://` hosts are accepted, and the car ID is the `<ID>`
inside the entity names (`sensor.xpeng_<ID>_battery`).

## Reading data

- `groupIds(group, settings, season)` maps each screen's keys to entity IDs from the
  closed list in `lib/ha.js` (see the entity table in the README).
- A group is read with at most **4 parallel requests** (`mapLimit`); the
  watch user is not an administrator, so every entity is read one by one
  with `GET /api/states/<entity>`.
- `unavailable`/`unknown` states, 404s and network failures become `null`
  for that entity only; the rest of the group still paints.
- If no request gets an HTTP answer the group fails with `red` (the watch
  keeps what it had); if every answer is 403/5xx it fails with `ha`.
- A 401 aborts the whole group with `token` (the watch then asks for the
  password again).
- `summarize` reduces each state to simple values: numbers, on/off,
  open/closed, `{ estado, actual, objetivo }` for the climate. No entity
  IDs, no attributes and no tokens travel to the watch.
- The watch keeps the last data per group in its local cache, so screens
  paint instantly on start and the quick card has something to show. The
  cache holds **car data only**, never settings or credentials.
- The visible screen refreshes every 30 s; arriving at a screen asks for its
  group if it is older than 20 s.

## Actions

- `ACTIONS` is a **closed list**; `translateAction` maps each one to one or
  more Home Assistant service calls, which stop at the first failure. Anything unknown throws before any
  request is made.
- An action is **never retried**: a retry could send the order to the car
  twice. No response means the watch tells the user to check the car.
- Only **one action runs at a time** in the whole app.
- Opening things asks for a second tap inside a 4-second confirmation
  layer: unlock, ventilate, trunk, charge port, remove X-Guard and stop
  charge. Closing things and closing the lock go straight ahead.
- After a successful action the watch re-reads that screen's group after
  3 s and again after 10 s.
- `page/screens/buzz.js` holds the only vibrations: one tap plus a green line
  (done or sent), two taps plus an orange notice (failed or not confirmed).
- With a charging script, `cargar` only accepts one of the answers written in
  the settings; choosing it is the confirmation. See `charging-script.md`.

## Customize

`page/screens/panel.js` opens Customize, the hour and the seats on top of Climate. Unlike a layer, a
panel keeps painting and sending, and confirmations appear over it.
`ctx.view()` is what the user is looking at: the panel, or the screen.

## The car picture

`page/screens/car.js` stacks transparent PNG layers over the photo: cabin glow,
open parts, X-Guard ring, cable. Each layer is an image already drawn at its place
(`lib/car-art.js` has the offsets), so combining states costs nothing. The only
animation is the charging cable, 12 frames swapped while that screen is visible.

## Ready at a time

`programar` writes the climate schedules of the car through the integration
(`xpeng.create_hvac_schedule`, `xpeng.update_hvac_schedule`). The app makes
**one** one-time schedule (no days of the week), keeps its number on the phone and
reuses it; any other schedule is never touched. Removing it only disables it. Those schedules know when to start, not when to finish, and carry no temperature, so
the watch works out the start (`minutesBefore` in `lib/format.js`): 4 minutes plus 1.5 for
each degree to go, between 5 and 25. The rule comes from a month of a real G6 in winter,
mostly driving. The temperature inside at that hour is an estimate: the car cools down
towards some 13 °C while it waits. The phone keeps the hour that was asked for.

## Warnings

The group `avisos` reads the tires, the maintenance and, with one request to
`/api/history/period`, the values `sensor.xpeng_<ID>_last_notification` had in
the last 14 days. The integration asks XPENG for them in German; `lib/messages.js`
translates the known ones, drops the ones that are not warnings and labels the
rest.

## Demonstration

`lib/demo.js` answers instead of the phone while `ctx.demo` is on: nothing is
requested, sent or stored. It ends when the app closes.

## Seasons, heating and cooling

The season, the temperatures and X-Guard on lock are chosen on the phone. They
travel as `prefs` in the answer of `principal`; the watch keeps a copy, so it
starts at once, and also sends it: the phone takes from it only what was never
set there. The watch sends the
season with every read, and an answer asked for the other season is dropped.

| | Without a script (default) | With the script of that season |
| --- | --- | --- |
| Heat / Cool | `climate.turn_on`, `climate.set_temperature`, the seats as last left (the driver's at its maximum the first time) | `script.turn_on` with `variables: { temperature, seats }` |
| Stop | `climate.turn_off`, those seats `Off` | stop script if set, else `script.turn_off` |
| "Running" state | climate state is not `off` | state of the script entity |

`docs/heating-script.md` shows complete example scripts.

## Find the car

`page/find.js` reads the `posicion` group once (again only if it failed),
listens to the GPS and the compass of the watch and does the geometry with
`lib/geo.js`. Coordinates live in the memory of that page only: no cache, no
log, no request carries them. `onDestroy` stops both sensors.

## Internationalisation

- `lib/i18n.js` holds the English and Spanish dictionaries and
  `t(lang, key, params)`. An unknown language falls back to English; an
  unknown key returns the key itself (never a crash).
- On the watch, `lib/detect-lang.js` first uses the official po-probe
  (`@zos/i18n` `getText('lang')`, resolved from `page/i18n/*.po`) and falls
  back to `getLanguage()` from `@zos/settings` (numeric code mapped in
  `lib/i18n.js`). Anything unknown is English.
- The page caches the detected language in local storage so the quick card
  (which has no language API) can use it.
- The settings page has **no phone-language API** in the Zepp settings
  runtime, so the language is chosen on the page itself; every string comes
  from `lib/i18n.js`.
- The side service returns codes only; translating on the watch keeps all
  user-visible text in one file.

## Zepp OS constraints used in this code base

- Decorative widgets get `setEnable(false)`.
- The color of a BUTTON widget is never changed after creation; state
  changes are painted by recreating icons/text on top or switching the
  image.
- VISIBLE changes travel alone (one property per update).
- `boton` carries the position and the name of a user button; the phone looks up what
  it calls and refuses if the name no longer matches.
- Screens are built one by one: the first at start, the rest in the background
  (`ctx.ensure`), never within a moment of a swipe. Widgets are written through `put()`, which skips equal values.
- The six screens use `SCROLL_MODE_SWIPER_HORIZONTAL`, not
  `offScrollMode`.
- The page draws in **design units of the 480-wide screen** and only uses
  the real device width (`ctx.W`, 480 or 466) for the horizontal offset of
  each screen.

## Testing

`test/` runs with `node --test` and needs no Zepp OS device:

- `test/ha.test.mjs` — settings, groups, summarize, every action, the
  error codes, `mapLimit`.
- `test/session.test.mjs` — login, renewal, logout, wipe of the password,
  address binding.
- `test/format.test.mjs` — units, colors, levels, clamping, data time.
- `test/i18n.test.mjs` — same keys in both dictionaries, parameters.
- `test/page.test.mjs` — the six screens, the find page and the layers with the mocks in
  `test/mocks/` (widgets, router, settings, storage, sensors).

The mocks are also used by `tools/` to dump the real widget tree for the
screen mock-up drawings.
