# Changelog

## 1.9.0 — 2027-01-02

- **Heat and Cool remember the seats**: they repeat what you last left in Seats (and the
  wheel), instead of always the driver's. Your scripts receive it as `seats`.
- **At a time** starts as early as the degrees to go need, between 5 and 25 minutes,
  instead of always 20. The hour it will be ready is shown from the first moment.
- **Quick card** redrawn: bigger car, one line with what matters and three round buttons.

## 1.8.1 — 2027-01-02

- Fixed: the quick card was drawn too far to the left on the watch.

## 1.8.0 — 2027-01-02

- **One picture for everything.** The car shows at once what is open, whether it is
  plugged in or charging (the light runs through the cable to the port), whether
  it is heating or cooling, and X-Guard. Same picture on Main, Charging, Climate and
  the quick card.
- **Climate** is one big button. While it works, a ring fills up with the temperature
  inside and the hour it should be ready.
- **Customize**: have the car ready **at a time** (new), the seats, defrost and
  maximum cold. The target temperature is the one chosen on the phone.
- **Charging** fills the car with its battery up to the limit, and its button is
  always the one you need: charge, stop, open or close the port.
- **Quick card**: picture of the car, limit, when the charge ends and three
  shortcuts to the app. It still never sends orders.
- The odometer is now on Warnings.
- **Install with a QR code**, without building anything.

## 1.7.0 — 2027-01-02

- Winter or summer, the temperature and **X-Guard on lock** are now chosen on the
  phone, with everything else. The watch has no Settings screen any more: six
  screens, all about the car. What you had chosen on the watch is kept.

## 1.6.0 — 2027-01-02

- Whatever is open (hood, driver side doors, trunk, windows) lights up in red on
  the car picture, and the line below says which door it is.
- The seats are no longer a screen: **Customize**, inside Climate, opens them.
  **Heat** still prepares everything at once.
- New order: Main, Controls, Charging, Climate, My buttons, Warnings, Settings.
- **Warnings** is about the state of the car: low tires, maintenance (by days or
  km) and updates. The messages of the XPENG app, which arrive in German, are
  told in your language, and the ones that are not warnings are left out.
- Fixed: a maintenance that was near never showed up.

## 1.5.0 — 2027-01-02

- **The car's own answer**: after an order the watch waits for the car and says
  *Done by the car*, or why it refused (for example, no connection in a
  garage). Before, *Sent* only meant that Home Assistant had accepted it.
- **Warnings** screen: messages of the XPENG app from the last 14 days, tire
  pressures in bar, low tires and a maintenance that is near.
- Charging shows when it ends, kW and A; idle, the last charge.
- New order: Main, Controls, Charging, My buttons, Warnings, Climate, Seats,
  Settings. *My buttons* is always there and says where to add them.
- Lighter swiping: nothing is built or asked while you swipe, and the battery
  ring is now a flat bar.
- **See a demo**: the app can be seen with made-up data, without Home Assistant.

## 1.4.0 — 2027-01-01

- Lighter: only the first screen is built when the app opens (the others follow
  in the background), and only what changed is redrawn.
- **My buttons**: up to four of your own, each calling a script, scene or
  automation of your Home Assistant (`docs/my-buttons.md`).
- The car model is read from the xpeng integration; it can still be chosen.
- Battery ring around the main screen, new page marker and new app icon.

## 1.3.0 — 2027-01-01

- Real photos of the G6, G9 and P7; the model is chosen on the phone.
- **Charge** with your own script: the watch asks how much and passes the
  answer on (`docs/charging-script.md`).
- Vibrations now mean something: one tap and green text when an order was
  sent, two taps and orange text when it failed or was not confirmed.
- *Charge to* is now called *Car limit*, so it is not mistaken for the above.

## 1.2.1 — 2027-01-01

- Fixed: the phone service never reached Home Assistant on a real phone (it
  looked for the settings storage under a name that only existed in the tests).
- Redesigned phone settings page: clear editable boxes, English and Spanish.
- Fixed: a default user name that was never edited was sent empty at login.
- The settings page answers at once when you test the connection.

## 1.2.0 — 2027-01-01

First public release.

- **Winter / summer** switch on the watch: **Heat** becomes **Cool**, and the
  climate and seat screens show what makes sense in each season (defrost,
  maximum cold, seat ventilation). Each season keeps its own temperature.
- **Find the car**: arrow, straight-line distance and walking time, computed on
  the watch. Lights and horn are separate buttons there.
- **Charge limit** (80, 90 or 100 %) and **start charging**.
- **X-Guard on lock**, optional.
- What is open shows in red on the main screen.
- Optional cooling scripts; scripts receive the chosen `temperature`.
- Preparing the car without scripts also sets the driver seat.
- Interactive gallery in `docs/`.

## 1.1.0 — 2027-01-01

Private build.

- Watch app with five screens, in English and Spanish following the watch
  language: main (battery, range, lock, X-Guard, heating), controls (windows,
  trunk, charge port, find the car), climate, seats and steering wheel, and
  charging.
- Quick card with the last known car data; tapping it opens the app.
- Settings page in the Zepp app: Home Assistant address, car ID, user and
  password, connection test, and a disconnect button that revokes the access
  granted to the watch.
- Heating works directly with the car climate, or with your own Home
  Assistant scripts (see `docs/heating-script.md`).
- One action at a time, no automatic retries, and a second tap to confirm
  before unlocking, ventilating, opening the trunk or the charge port,
  removing X-Guard, or stopping a charge.
- Automated test suite (`npm test`) and a CI workflow on Node 20 and 22.

Earlier versions were private development builds and are not listed here.
