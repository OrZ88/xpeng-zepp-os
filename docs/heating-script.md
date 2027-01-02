# Heating and cooling: with or without your own scripts

**Heat** (winter) and **Cool** (summer) work in one of two ways. You choose by
filling or leaving empty the script fields in the app settings. Each season is
independent.

## Without scripts (default)

| | What the app sends, in this order |
| --- | --- |
| **Heat** | `climate.turn_on`, `climate.set_temperature` with the temperature chosen on the watch, and the seats and the wheel as you last left them in **Seats** (until you touch them, the driver seat at `Heat 3`) |
| **Cool** | The same, with the ventilation of the front seats (until you touch them, the driver's at `Ventilation 3`) |
| **Stop** | `climate.turn_off` and those seats to `Off` |
| The button shows | **Stop** while the climate is anything other than `off` |

**Nothing turns off by itself in this mode.** The climate stays on until you
press **Stop** or the car decides to end it. Use a script if you want a timer.

## With your own scripts

| | What the app sends |
| --- | --- |
| **Heat** / **Cool** | `script.turn_on` on the script of the season, with the variables `temperature` and, once you have used **Seats**, `seats` |
| **Stop** | `script.turn_on` on its stop script, or `script.turn_off` on the main one if the stop script is empty |
| The button shows | **Stop** while the script entity is `on` |

`seats` has the level of each one: `{ driver, passenger, rear_left, rear_right, wheel }`
in winter (`Off`, `Heat 1` to `Heat 3`; the wheel `Off`, `Low`, `Medium`, `High`) and
`{ driver, passenger }` in summer (`Off`, `Ventilation 1` to `Ventilation 3`). A script that
ignores it keeps working as before. To use it, for example for the driver:
`option: "{{ (seats | default({'driver': 'Heat 3'})).get('driver', 'Off') }}"`.

Two consequences:

1. A script that ends at once goes back to `off`, and so does the button, even
   if the car keeps warming. Let the script run for the whole time (see the
   example) if you want the button to follow it.
2. Without a stop script, **Stop** only cancels the steps still waiting. What is
   already on stays on.

## Example scripts

These examples are generic: replace `<ID>` with the car ID that appears in
your entity names (the same one you set in the app settings, for example
`123456` in `sensor.xpeng_123456_battery`). Create the scripts in
Home Assistant under **Settings → Automations & Scenes → Scripts**, open
the ⋮ menu of a new script and choose **Edit in YAML**. The name you give
the script becomes its entity ID: *Car heat* becomes `script.car_heat`.

### Heat for 15 minutes, then off

```yaml
alias: Car heat
mode: restart
fields:
  temperature:
    default: 23
    selector:
      number: { min: 15.5, max: 32.5, step: 0.5 }
sequence:
  - action: climate.turn_on
    target:
      entity_id: climate.xpeng_<ID>_climate
  - action: climate.set_temperature
    target:
      entity_id: climate.xpeng_<ID>_climate
    data:
      temperature: "{{ temperature | default(23) }}"
  - action: select.select_option
    target:
      entity_id: select.xpeng_<ID>_driver_seat_heating
    data:
      option: "Heat 3"
  - delay: "00:15:00"
  - action: script.turn_on
    target:
      entity_id: script.car_heat_stop
```

```yaml
alias: Car heat stop
sequence:
  - action: script.turn_off
    target:
      entity_id: script.car_heat
  - action: climate.turn_off
    target:
      entity_id: climate.xpeng_<ID>_climate
  - action: select.select_option
    target:
      entity_id: select.xpeng_<ID>_driver_seat_heating
    data:
      option: "Off"
```

### Cool for 15 minutes, then off

```yaml
alias: Car cool
mode: restart
fields:
  temperature:
    default: 20
    selector:
      number: { min: 15.5, max: 32.5, step: 0.5 }
sequence:
  - action: climate.turn_on
    target:
      entity_id: climate.xpeng_<ID>_climate
  - action: climate.set_temperature
    target:
      entity_id: climate.xpeng_<ID>_climate
    data:
      temperature: "{{ temperature | default(20) }}"
  - action: select.select_option
    target:
      entity_id: select.xpeng_<ID>_driver_seat_ventilation
    data:
      option: "Ventilation 3"
  - delay: "00:15:00"
  - action: script.turn_on
    target:
      entity_id: script.car_cool_stop
```

```yaml
alias: Car cool stop
sequence:
  - action: script.turn_off
    target:
      entity_id: script.car_cool
  - action: climate.turn_off
    target:
      entity_id: climate.xpeng_<ID>_climate
  - action: select.select_option
    target:
      entity_id: select.xpeng_<ID>_driver_seat_ventilation
    data:
      option: "Off"
```

`mode: restart` makes a second press start the 15 minutes again.

## Setting it up in the app

1. In the Zepp app, open the settings of My XPENG.
2. Under **Address, car and scripts**, write the script entity IDs, for example
   `script.car_heat`, `script.car_heat_stop`, `script.car_cool` and
   `script.car_cool_stop`. All are optional and must look like `script.name`.

No extra permissions are needed: a standard Home Assistant user can run
scripts. The entity IDs must exist and use the same car ID as the rest of
the app, otherwise the watch shows "No data".
