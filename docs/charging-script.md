# Charging with your own script

Without a script, **Start** simply starts the charge. If you have a smart
charger, a cheap tariff or your own rules, write a Home Assistant script and
the watch will ask *How much to charge?* and pass the answer on.

In the Zepp app, open the settings of My XPENG and fill in:

| Setting | Example |
| --- | --- |
| Charging script | `script.car_charge` |
| Charging stop script (optional) | `script.car_charge_stop` |
| Answers to choose from | `work,50,75,100` |

The answers are up to four, separated by commas: percentages from 1 to 100 or
short words (up to 9 letters, digits or `_`) that your script understands.

| On the watch | What is called |
| --- | --- |
| **Charge** and an answer | `script.turn_on` with the variable `target`, always text: `"75"` or `"work"` (also sent as `objetivo`) |
| **Stop** | `script.turn_on` on the stop script; if empty, `script.turn_off` on the charging script and `switch.turn_off` on the car's charging switch |
| *Plug the car in* | Shown while the script is `on` and the car is not plugged in |

## Example

It waits up to 10 minutes for the plug, charges, and stops at the target.
Replace `123456` with your car ID.

```yaml
alias: Car charge
mode: restart
fields:
  target:
    required: true
    selector:
      text:
sequence:
  - variables:
      percent: "{{ {'work': 50}.get(target, target | int(100)) }}"
  - wait_template: "{{ is_state('binary_sensor.xpeng_123456_plugged_in', 'on') }}"
    timeout: "00:10:00"
    continue_on_timeout: false
  - action: switch.turn_on
    target:
      entity_id: switch.xpeng_123456_charging
  - wait_template: >-
      {{ states('sensor.xpeng_123456_battery') | float(0) >= percent
         or is_state('binary_sensor.xpeng_123456_plugged_in', 'off') }}
  - action: switch.turn_off
    target:
      entity_id: switch.xpeng_123456_charging
```

This example was not tried on a real car: check it with yours before trusting
it. A script that waits is lost if Home Assistant restarts.
