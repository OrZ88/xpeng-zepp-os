# My XPENG for Amazfit

![My XPENG for Amazfit](docs/images/hero.png)

[![CI](https://github.com/OrZ88/xpeng-zepp-os/actions/workflows/ci.yml/badge.svg)](https://github.com/OrZ88/xpeng-zepp-os/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Zepp OS](https://img.shields.io/badge/Zepp_OS-4.0-00b0d8.svg)

**My XPENG** is an unofficial app for round Amazfit watches (Zepp OS). It
shows the state of your XPENG car on the watch — battery, range, lock,
climate, charging, what is open — and lets you act on it: lock and unlock,
heat or cool the cabin, open the trunk, set the charge limit, walk back to
where you parked.

**[Visit the website](https://orz88.github.io/xpeng-zepp-os/)**: what it does, how to install it and every screen,
in winter and summer, in your browser.

The watch never talks to the car or to XPENG's servers. It talks to **your
own Home Assistant**, which talks to the car through the
[xpeng integration](https://github.com/xpengtoolkit/xpengtoolkit). Nothing
is sent anywhere else, and nothing is shared with this project.

> ### Unofficial, personal, at your own risk
>
> - This project is not made by, endorsed by or connected to XPENG, Amazfit
>   or Zepp. All names and trademarks belong to their owners.
> - The app sends real commands to a real car. Unlock, ventilate, trunk and
>   charge port make the car react in the physical world. Think before you
>   tap.
> - It is a personal tool, not a product. There is no app store listing and
>   no support team behind it.

## Status: young project, tested on one watch

An automated suite runs the real pages of the app against fake watch and
Home Assistant services. It has been opened on one real watch, a T-Rex 3
Pro, showing the data of a real G6; not every order has been tried on a car. Screens are designed for round watches with a
480 × 480 or 466 × 466 display and Zepp OS API level 4.0; other combinations
are untested. If you try it on a real device, the *Tested device report*
issue template lets you share what worked.

## Screens

<table>
<tr>
<td align="center" width="33%"><img src="docs/images/en/main-winter.png" width="230" alt="Main, charging and heating"><br><b>Main, charging and heating</b></td>
<td align="center" width="33%"><img src="docs/images/en/main-summer.png" width="230" alt="Main, two things open"><br><b>Main, two things open</b></td>
<td align="center" width="33%"><img src="docs/images/en/card.png" width="230" alt="Quick card"><br><b>Quick card</b></td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/images/en/charging.png" width="230" alt="Charging"><br><b>Charging</b></td>
<td align="center" width="33%"><img src="docs/images/en/charge-plugged.png" width="230" alt="Plugged in, not charging"><br><b>Plugged in, not charging</b></td>
<td align="center" width="33%"><img src="docs/images/en/charge-end.png" width="230" alt="Charge finished"><br><b>Charge finished</b></td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/images/en/climate-winter.png" width="230" alt="Climate, one tap"><br><b>Climate, one tap</b></td>
<td align="center" width="33%"><img src="docs/images/en/climate-heating.png" width="230" alt="Heating"><br><b>Heating</b></td>
<td align="center" width="33%"><img src="docs/images/en/climate-summer.png" width="230" alt="Cooling"><br><b>Cooling</b></td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/images/en/customize.png" width="230" alt="Customize"><br><b>Customize</b></td>
<td align="center" width="33%"><img src="docs/images/en/hour.png" width="230" alt="Ready at a time"><br><b>Ready at a time</b></td>
<td align="center" width="33%"><img src="docs/images/en/seats-winter.png" width="230" alt="Seats"><br><b>Seats</b></td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/images/en/controls.png" width="230" alt="Controls"><br><b>Controls</b></td>
<td align="center" width="33%"><img src="docs/images/en/find.png" width="230" alt="Find the car"><br><b>Find the car</b></td>
<td align="center" width="33%"><img src="docs/images/en/confirm.png" width="230" alt="Confirmation"><br><b>Confirmation</b></td>
</tr>
<tr>
<td align="center" width="33%"><img src="docs/images/en/how-much.png" width="230" alt="How much to charge?"><br><b>How much to charge?</b></td>
<td align="center" width="33%"><img src="docs/images/en/my-buttons.png" width="230" alt="My buttons"><br><b>My buttons</b></td>
<td align="center" width="33%"><img src="docs/images/en/warnings.png" width="230" alt="Warnings"><br><b>Warnings</b></td>
</tr>
</table>

These images are drawn from the widgets the app really creates, with made-up
data.

## What you can do

- **Read**: battery, range, odometer, time of the car's last data, lock,
  X-Guard, what is open, inside and target temperature, seat and wheel
  levels, charging state, power, when it ends, charge limit and last charge.
- **The car picture tells it all at once**: what is open in red, the cable and the
  light moving through it while charging, the cabin warm or cold, the blue ring of
  X-Guard.
- **Warnings**: low tires, maintenance, car updates and messages of the XPENG app.
- **The car's answer**: every order ends with what the car itself answered.
- **Act**: lock (optionally arming X-Guard) and unlock, heat or cool the car,
  have it ready at a time, front and rear defrost, maximum cold, seat heating and ventilation,
  steering wheel, windows, trunk, charge port, charge limit (80, 90 or
  100 %), start and stop charging, lights, horn.
- **Charge how much?**: with your own charging script, the watch asks and
  passes your answer on.
- **My buttons**: up to four of your own, each calling a script, scene or
  automation of your Home Assistant. See [docs/my-buttons.md](docs/my-buttons.md).
- **No scripts needed**: with the xpeng integration alone, everything else works.
- **Your model**: G6, G9 or P7, recognised by itself or chosen on the phone.
- **Winter or summer**: one switch on the phone changes the main button from
  **Heat** to **Cool** and swaps the climate and seat controls.
- **Find the car**: an arrow, the distance in a straight line and the rough
  walking time.
- **Languages**: English and Spanish on the watch, following its language.
  On the phone settings page you choose the language with a button (Zepp gives
  no access to the phone language).
- **Confirmations**: opening things, removing X-Guard and stopping a charge
  ask for a second tap within 4 seconds.
- **No tracking**: no analytics, no accounts, no third-party servers. See
  [Privacy](#privacy).

## Requirements

- An Amazfit watch with Zepp OS and a round 480 × 480 or 466 × 466 screen
  (see [Compatibility](#compatibility)).
- The Zepp app on your phone, with developer mode enabled.
- Only to build it yourself: a computer with Node.js 20 or newer.
- Home Assistant, reachable from your phone over **HTTPS** (a valid
  certificate, for example through [Nabu Casa](https://www.nabucasa.com) or
  your own reverse proxy), with the
  [xpeng integration](https://github.com/xpengtoolkit/xpengtoolkit)
  installed and working.
- A Home Assistant user for the watch that is **not** an administrator.

## Compatibility

Designed for round-screen Zepp OS devices at API level 4.0 with 480 × 480
or 466 × 466 displays. The app requests only the `r` (round) platform and
API 4.0 in `app.json`; anything smaller, rectangular or older is untested
and likely to look wrong. It has been opened on one real watch — see
[Status](#status-young-project-tested-on-one-watch).

## How it works

```mermaid
flowchart LR
    W["Watch app<br>6 screens<br>+ quick card"] -- "Bluetooth, through<br>the Zepp app" --> P["Phone<br>side service"]
    S["Settings page<br>in the Zepp app"] -- "address, car ID,<br>user, password" --> P
    P -- "HTTPS, with the<br>watch user" --> HA["Your Home Assistant"]
    HA --> I["xpeng integration"]
    I -- "cloud" --> CAR["Your car"]
```

In words:

1. The watch shows six screens you swipe through. When a screen needs
   data, it asks the phone side service.
2. The side service logs into Home Assistant with the user you configured,
   reads the car entities one by one and runs the actions you tap. It only
   ever contacts the Home Assistant address you set, over HTTPS.
3. Your Home Assistant talks to the car through the xpeng integration and
   XPENG's cloud. That part is the integration's job, not this app's.

A more technical description, including the message protocol and the safety
rules, is in [docs/architecture.md](docs/architecture.md).

## Installation

You need about 15 minutes and no programming knowledge. The order matters:
Home Assistant first, then the watch.

### 1. Home Assistant: find your car entities

The [xpeng integration](https://github.com/xpengtoolkit/xpengtoolkit) must
already be installed and your car must appear in Home Assistant. Open
**Settings → Developer Tools → States** and search for `xpeng`. You will
see entities like:

```
sensor.xpeng_1234abcd_battery
lock.xpeng_1234abcd_door_lock
climate.xpeng_1234abcd_climate
```

The part in the middle (`1234abcd` in the example) is your **car ID**. Write
it down: you will paste it in the app settings. It accepts only lowercase
letters and numbers.

### 2. Home Assistant: create a user for the watch

1. **Settings → People → Users → Add user**.
2. Choose a name (for example `watch`) and a password you can type on a
   phone.
3. Leave the user **not administrator** and **without multi-factor
   authentication** — the app cannot enter a second code.

Read [Security](#security) before you continue: a standard user in Home
Assistant can still control more than the car entities.

### 3. Zepp: developer mode

On your phone, open the Zepp app → **Profile → Settings → About** and tap the
icon at the top **seven times**. The app confirms that developer mode is
enabled.

### 4. Put the app on the watch

In the Zepp app, open the scanner of developer mode and scan the code of your
watch's screen:

<table>
<tr>
<td align="center"><img src="docs/images/qr-480.png" width="230" alt="QR, 480 × 480"><br><b>480 × 480</b><br>for example T-Rex 3, T-Rex 3 Pro 48 mm, Balance</td>
<td align="center"><img src="docs/images/qr-466.png" width="230" alt="QR, 466 × 466"><br><b>466 × 466</b><br>for example T-Rex 3 Pro 44 mm, Active 2</td>
</tr>
</table>

The codes download the ready-made app from this repository
([`docs/install`](docs/install)); they always point to the latest version, and
scanning again updates it. Is it not installing? Build it yourself:

<details>
<summary><b>Build it on your computer</b></summary>

You also need a free account at <https://developer.zepp.com>.

```sh
git clone https://github.com/OrZ88/xpeng-zepp-os.git
cd xpeng-zepp-os
npm ci
npx @zeppos/zeus-cli@1.10.3 login
npx @zeppos/zeus-cli@1.10.3 preview
```

- `login` opens a browser where you sign in with the developer account.
- `preview` shows a QR code. Scan it with the Zepp app (the phone should be
  on the same network as the computer) and the app opens on the watch.
- To package the app instead of previewing it, run
  `npx --yes @zeppos/zeus-cli@1.10.3 build`.

</details>

### 5. First setup on the phone

In the Zepp app, open **My XPENG** in the list of apps on your watch and
open its settings:

1. Under **Address, car and scripts**, set the **Home Assistant address**, for example
   `https://ha.example.com`: only the address, `https://` included, no path
   and no trailing slash.
2. Under **Address, car and scripts**, set the **Car ID** you wrote down in step 1.
3. Back at the top, enter the **Home Assistant user** (`watch`) and its
   **password**, then tap **Test connection**. It should answer
   *Connected. You can now use the watch.*

What happens with your password: it is used once to log in, then wiped. The
phone keeps only a revocable access grant tied to the Home Assistant
address; the short-lived access token stays in memory. **Disconnect** in the
same page revokes that grant in Home Assistant.

If you use your own heating or cooling scripts (optional), fill them under
**Address, car and scripts** too — see [docs/heating-script.md](docs/heating-script.md). A
charging script goes there as well: see
[docs/charging-script.md](docs/charging-script.md). Under **Your car**, choose
the model whose picture you want, or leave it on **Automatic**. **My buttons**
is where you add your own.

The first time you open **Find**, the watch may ask for permission to use
its location.

Now open **My XPENG** on the watch.

### What the integration may not allow

Depending on its version and options, the xpeng integration may by default
**not** allow remote unlock, ventilate, trunk or charge port. When that
happens, the watch shows *Home Assistant does not allow it* and the car
does nothing. Review the integration settings in Home Assistant
(**Settings → Devices & Services → xpeng → Configure**) and enable only
what you accept.

## The screens in detail

### Main

The picture is the state of the car, all at once: whatever is open in red (hood,
trunk, windows and the two doors of the left side), the cable and a green light
that runs through it while it charges, the cabin warm or cold, and the blue ring
of X-Guard. Above it, battery and range. The line below says the same in words,
the most important first, or else the time of the car's last data. Tapping the car
asks it for fresh data. Three buttons: the lock, **X-Guard** and **Heat** /
**Cool**.

### Controls

**Windows**, **Trunk** and **Port** (the charge port): opening asks for
confirmation, closing goes straight ahead. **Find** opens *Find the car*.

### Charging

The car fills up with its battery. While it charges, the dotted line is the limit,
and below, when it will end, with the power and the current. Plugged in and idle
or finished, it says so. **Limit** sets it to 80, 90 or 100 %. The other button is
the one you need at that moment: **Charge**, **Stop**, **Open port** or **Close
port**.

With a [charging script](docs/charging-script.md), **Charge** asks how much and
sends your choice to the script. While the script waits, the screen says *Plug the
car in*.

### Climate

One big button, **Heat** (or **Cool**), prepares everything at once, to the
temperature you chose on the phone. While it works, a ring fills up as the cabin
gets there, with the temperature inside and the hour it should be ready: that hour
is worked out from how fast the temperature is changing, so it takes a few minutes
to appear.

**Customize** has the rest:

- **At a time**: the car prepares itself for that time, once. It uses the climate
  schedules of the car through the integration (one of its own, for one time; yours
  are never touched) and starts as early as needed for the degrees to go: some 7 minutes for 2 degrees,
  25 at most. It is an estimate, from a real G6 in winter. The
  schedules of the car have no temperature: it uses its own.
- **Seats**, one by one: every tap moves to the next level, and **Heat** and **Cool**
  repeat the last choice. In winter, the four
  seat heaters and the steering wheel; in summer, the two front seats.
- **Front** and **Rear** defrost in winter, **Max cold** in summer.

### My buttons

The ones you created on the phone: Zepp app → My XPENG → settings → **My
buttons**. Without any, the screen says so. Each button asks before sending,
unless you turned that off. See [docs/my-buttons.md](docs/my-buttons.md).

### Warnings

- A tire under 2.1 bar, or 0.3 bar below the other one of its axle.
- Maintenance in 30 days or 1000 km, or less.
- An update ready for the car.
- The messages of the XPENG app of the last 14 days (for example, Sentry mode
  noticed a knock). The integration receives them in German: the known ones are
  translated, and the others say what they are about and keep the original text.

The four pressures, the days left for the maintenance and the odometer are always below. The
integration does not publish the warning lights of the dashboard (calibration of
cameras, faults...), so the watch cannot know them.

### On the phone

**Winter** or **Summer**, the temperature used to prepare the car in that
season, and **X-Guard on lock** are in the settings page of the app (Zepp app →
My XPENG → settings), next to **My buttons**. The watch takes them the next time
it reads the Main screen.

### Find the car

The arrow points to the car from where you are, in a straight line: it does
not know the streets. The walking time is an estimate (30 % longer than the
straight line, at 75 m per minute). The position is the last one the car
reported; its time is shown, and in a garage without coverage it can be old.
If the arrow is missing, move the watch in a figure 8 to calibrate the
compass. **Lights** and **Horn** help over the last meters.

## What the vibrations mean

The watch only vibrates to answer an order to the car:

- **One tap** and green text, *Done by the car*: the car confirmed it. For
  your own buttons and scripts it says *Sent*: Home Assistant accepted the call.
- **Two taps** and orange text: it failed, or nobody confirmed it. The text
  says which: after *No response: check the car*, look before repeating.

The answer of the car usually takes a few seconds; meanwhile the watch says
*Waiting for the car…*. *The car has no connection* means that nothing was
done: it happens in garages without coverage. The answer comes from
`sensor.xpeng_<ID>_command_feedback`; if your version of the integration does
not have it, the watch only says *Sent*.

## Buttons and confirmations

| Screen | Button | What it does | Second tap? |
| --- | --- | --- | --- |
| Main | Locked | Unlock the car | Yes — *Unlock the car?* |
| Main | Unlocked | Lock the car (and arm X-Guard, if you chose so) | No |
| Main | X-Guard | Arm X-Guard | No |
| Main | Guarding | Remove X-Guard | Yes — *Remove X-Guard?* |
| Main, Climate | Heat / Cool, then Stop | Prepare the car, then stop | No |
| Main | Car picture / data line | Ask the car for fresh data | No |
| Controls | Windows, Trunk, Port | Ventilate or open | Yes |
| Controls | The same, when open | Close | No |
| Controls | Find | Open *Find the car* | No |
| Find the car | Lights, Horn | Flash the lights, sound the horn | No |
| Climate | Customize | Open the hour, the seats and the windows | No |
| Customize | Front, Rear, Max cold | On / off | No |
| Customize | At a time → Schedule / Remove | Have the car ready at that hour, once | No |
| Customize | Seats → each seat, wheel | Next level | No |
| Charging | Limit | Choose 80, 90 or 100 % | Your choice is the confirmation |
| Charging | Charge | Start charging | No |
| Charging | Open port / Close port | The charge port | Only to open |
| Charging | Charge (with a script) | Ask how much, then run your script | Your answer is the confirmation |
| Charging | Stop | Stop charging | Yes — *Stop charging?* |

A confirmation shows a large circle with *Tap again*. Tap it within 4 seconds
and the action runs; otherwise it cancels by itself.

Orders are sent **exactly once** and never repeated automatically: if the
phone or the server does not answer, the watch tells you to check the car
instead of trying again.

## Entities the app uses

`<ID>` is your car ID. The exact set depends on the integration version and
on your car: if an entity is missing, its place on the watch shows `--` or
*No data*, and nothing is sent.

| Entity | What it is | Used on |
| --- | --- | --- |
| `sensor.xpeng_<ID>_battery` | Battery level (%) | Main, Charging |
| `sensor.xpeng_<ID>_range` | Estimated range | Main |
| `sensor.xpeng_<ID>_odometer` | Total distance | Warnings |
| `sensor.xpeng_<ID>_last_data_update` | Time of the last data | Main |
| `lock.xpeng_<ID>_door_lock` | Door lock | Main |
| `switch.xpeng_<ID>_x_guard` | X-Guard | Main |
| `binary_sensor.xpeng_<ID>_bonnet`, `_trunk`, `_doors`, `_windows` | What is open | Main |
| `cover.xpeng_<ID>_windows`, `_trunk`, `_charge_port` | Windows, trunk, charge port | Controls, Charging |
| `sensor.xpeng_<ID>_latitude`, `_longitude` | Last position of the car | Find the car |
| `button.xpeng_<ID>_flash_lights`, `_honk_horn` | Lights and horn | Find the car |
| `button.xpeng_<ID>_force_update` | Ask the car for fresh data | Main |
| `climate.xpeng_<ID>_climate` | Climate state, inside and target temperature | Climate, Main |
| `sensor.xpeng_<ID>_hvac_schedules` | Climate schedules of the car | Ready at a time |
| `switch.xpeng_<ID>_front_defrost`, `_rear_window_defroster` | Defrost | Customize (winter) |
| `switch.xpeng_<ID>_maximum_cooling` | Maximum cold | Customize (summer) |
| `select.xpeng_<ID>_driver_seat_heating`, `_passenger_seat_heating`, `_left_rear_seat_heating`, `_right_rear_seat_heating` | Seat heating | Seats (winter) |
| `select.xpeng_<ID>_steering_wheel_heating` | Steering wheel heating | Seats (winter) |
| `select.xpeng_<ID>_driver_seat_ventilation`, `_passenger_seat_ventilation` | Seat ventilation | Seats (summer) |
| `binary_sensor.xpeng_<ID>_charging`, `_plugged_in` | Charging, cable connected | Charging |
| `sensor.xpeng_<ID>_charge_power`, `_charge_current`, `_charge_time_remaining` | Power, current, time remaining | Charging |
| `sensor.xpeng_<ID>_last_charge_energy`, `_last_charge_range_added` | Last charge | Charging |
| `sensor.xpeng_<ID>_tyre_pressure_…`, `_next_maintenance`, `_last_notification` | Tires, maintenance, messages | Warnings |
| `sensor.xpeng_<ID>_command_feedback` | What the car answered | Every order |
| `number.xpeng_<ID>_charge_limit` | Charge limit (%) | Charging |
| `switch.xpeng_<ID>_charging` | Start and stop charging | Charging |
| `script.<name>` | Your optional scripts | Main, Climate |

## Heating and cooling: with or without your own scripts

Without scripts (the default), **Heat** and **Cool** turn on the climate,
set the temperature you chose on the phone and put the seats as you
last left them (the first time, the driver's at full); **Stop** turns everything off. **Nothing turns off by
itself in this mode**: remember to press **Stop**.

With your own Home Assistant scripts you decide what happens and for how
long, for example 15 minutes and off. Complete examples are in
[docs/heating-script.md](docs/heating-script.md).

## The quick card

The card shows the last battery, range, and lock state that the
app saved on the watch, on the same picture of the car. Cards cannot talk to the phone (that is how Zepp OS
cards work): when the data is old it says so in orange, and opening the app refreshes it.
The three round buttons (open the app, heat or cool, charge) take you to that screen,
where you tap to do it: the card never sends orders.

## Privacy

- The app contacts **one** server: the Home Assistant address you type. Over
  HTTPS, with your own user. Nothing else is contacted.
- No analytics, no crash reports, no accounts, no third-party services.
- The password is used once to log in and wiped; only a revocable grant
  stays on the phone, tied to the address. The access token lives in memory
  for about 30 minutes.
- *Find the car* compares two positions: the car's, read from your Home
  Assistant, and the watch's own GPS. The comparison happens on the watch;
  neither is stored, and the watch position never leaves it.
- The watch stores the last car data in its local cache so screens open
  instantly; that cache holds no position and no credentials.
- Your car data already travels through XPENG's cloud because the
  integration uses the car's own app infrastructure. That is inherent to
  the integration and to your car; this app adds nothing on top.

## Security

- Create a Home Assistant user **only for the watch**, not an
  administrator, without multi-factor authentication.
- Know the limit: in Home Assistant, a standard (non-admin) user can still
  **read and control all the entities of your instance**, not only the car
  ones. There is no per-entity permission for local users in current Home
  Assistant versions. Protect your phone and your Home Assistant password
  accordingly.
- How to revoke: **Disconnect** in the app settings revokes the access
  grant in Home Assistant immediately. Deleting the user in Home Assistant
  (**Settings → People → Users**) also kills the session stored on the
  phone. Use both when you stop using the app.
- The app only accepts `https://` addresses, never sends a command twice,
  and asks for a second tap before anything opens the car.

If you find a security problem, please report it privately:
[SECURITY.md](SECURITY.md).

## Troubleshooting

| Message | Meaning | What to do |
| --- | --- | --- |
| *No data* / `--` | An entity is missing or unknown | Check the car ID; check the entity exists (Developer Tools → States) |
| *No data yet* | The app has no value for that control yet | Open the app and let it read; check the entity exists |
| *Data from N h ago* (orange) | The car is asleep and its data is old | Tap the car picture to ask for fresh data; wake the car if needed |
| *No connection with Home Assistant* | No answer from the server | Check the address, the HTTPS certificate, and that the phone can reach your Home Assistant |
| *Home Assistant gave an error* | The server answered but refused everything | Check that the watch user still exists; look at the Home Assistant log |
| *Could not read the car* | A screen could not be read | Check the car ID and the entities of that screen |
| *No phone connection* | The watch cannot reach the phone | Open the Zepp app, keep the phone near the watch, check Bluetooth |
| *Enter the password again in the Zepp app* | The stored grant is no longer valid | Type the password again in the settings page; if you use MFA on that user, use a user without it |
| *The access key was rejected (401)* | Home Assistant rejected the access token | The same as above: log in again from the settings page |
| *Home Assistant does not allow it* | The action was refused (400/500) | Usually the integration does not allow unlock, ventilate, trunk or port; check its options |
| *Locked, but X-Guard did not turn on* | The lock worked and the second order did not | Press **X-Guard** again |
| *Searching GPS…* | The watch has no position yet | Go outdoors and wait a little |
| *The car gives no position* | The integration has no coordinates | Check the latitude and longitude entities |
| *No response: check the car* | The order was sent but nothing answered | Orders are never retried: check the car yourself |
| *Action not allowed* / *Could not do it* | The action could not run | Check the entities involved and the integration log |
| Settings: *Wrong user or password* | Login rejected | Retype the user and password of the watch user |
| Settings: *That user needs a second code* | The user has MFA | Use a user without multi-factor authentication |
| Settings: *No response from the server* | The address did not answer | Check the address and the network |

## Development and tests

```sh
npm ci
npm test                              # node --test, no device needed
npx --yes @zeppos/zeus-cli@1.10.3 build
```

- All Home Assistant logic lives in `lib/ha.js` (pure, no Zepp OS imports),
  so it runs in plain node; the watch and phone pieces only wire it up.
- The interface between watch and phone is a closed protocol of state
  groups and actions with error codes; see
  [docs/architecture.md](docs/architecture.md).
- All user-visible text comes from `lib/i18n.js` (English and Spanish).
- CI runs the test suite on Node 20 and 22
  ([.github/workflows/ci.yml](.github/workflows/ci.yml)).

See [CONTRIBUTING.md](CONTRIBUTING.md) for the project rules.

## Contributing

Bug reports, tested-device reports, translations and small fixes are
welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first; for security
problems use [SECURITY.md](SECURITY.md), never a public issue.

## License

MIT — see [LICENSE](LICENSE). Third-party assets and their licenses are
listed in [docs/NOTICE.md](docs/NOTICE.md).

## Acknowledgements

- [XpengHA](https://github.com/kabuumsound/XpengHA) by kabuumsound — the
  original idea of an XPENG watch app through Home Assistant (Wear OS,
  MIT). This project shares no code with it.
- [xpengtoolkit](https://github.com/xpengtoolkit/xpengtoolkit) — the Home
  Assistant integration that makes any of this possible.
- [Pictogrammers](https://pictogrammers.com) — the Material Design Icons
  used in the app.

## Trademarks

XPENG, Amazfit and Zepp are trademarks of their respective owners. This
project is not affiliated with, endorsed by or connected to any of them, and
uses the names only to describe what the software works with.
