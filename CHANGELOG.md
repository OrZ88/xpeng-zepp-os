# Changelog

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
