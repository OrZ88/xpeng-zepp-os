# My buttons

Up to four buttons of your own on the watch. Each one calls **one thing of
your Home Assistant**. Everything else in the app works with the xpeng
integration alone: you need no scripts unless you want them.

In the Zepp app, open the settings of My XPENG → **My buttons** → **Add a
button**:

| Field | Example | Notes |
| --- | --- | --- |
| Name | `Going home` | Up to 12 letters |
| What it calls | `script.going_home` | `script.`, `scene.`, `automation.`, `button.` or `input_button.` |
| Answers to choose from | `50,75,100` | Optional, scripts only. Up to 4 numbers or short words |
| Icon | ★ ▶ ⌂ ϟ ♪ 🚗 | |
| Ask before sending | Yes | On by default. With answers, choosing one is the confirmation |

Open the app on the watch: the buttons are on the fourth screen, after
Charging. With none defined, that screen tells you where to add them.

What Home Assistant receives:

| Calls | Service |
| --- | --- |
| `script.x` | `script.turn_on`, with the variable `option` if the button has answers (always text) |
| `scene.x` | `scene.turn_on` |
| `automation.x` | `automation.trigger` |
| `button.x`, `input_button.x` | `press` |

Locks, covers and switches are not accepted directly. If you want one, write a
script that does exactly that.

## Example

```yaml
alias: Going home
mode: single
fields:
  option:
    description: Temperature chosen on the watch
sequence:
  - action: climate.set_temperature
    target:
      entity_id: climate.living_room
    data:
      temperature: "{{ option | default(21) | float(21) }}"
```

Name it `script.going_home` and give the button the answers `19,21,23`.

*Sent* on the watch means that Home Assistant accepted the call,
not that the script finished. The watch only knows the name of each button;
what it calls stays on the phone. The Home Assistant user you chose must be
allowed to use those entities.
