# Contributing

Thanks for your interest in improving this app. It is small on purpose: a
watch page, a phone side service, a settings page, a quick card and a few
pure modules. Please keep it that way.

## Set up

```sh
npm ci        # install dependencies
npm test      # all tests must pass before and after your change
```

- Node.js 20 or newer is required; the CI workflow checks Node 20 and 22.
- To see the app on a watch, follow the installation steps in `README.md`
  (`zeus-cli login` and `preview`).
- To check the packaged build: `npx --yes @zeppos/zeus-cli@1.10.3 build`.

## Project layout

| Path | What it is |
| --- | --- |
| `page/` | The watch page: six horizontal screens, the find page and the full-screen layers |
| `page/screens/` | One file per screen (main, controls, climate, seats, charging) |
| `app-side/` | The phone side service: the only part that talks to Home Assistant |
| `setting/` | The settings page shown in the Zepp app |
| `app-widget/` | The quick card |
| `lib/` | Pure modules, no Zepp OS imports: run and test in plain node |
| `assets/common.r/` | Icons and the car picture |
| `test/` | Test suite (`node --test`) and Zepp OS mocks |
| `docs/` | Architecture, heating script example, notices |
| `art/` | Original SVG drawings (the car, the screen mock-ups) |

## Ground rules

1. **No secrets, no personal data.** Default settings stay empty. Never
   commit a real Home Assistant address, user, password, access key or car
   ID. Tests only use example values.
2. **Text lives in `lib/i18n.js`.** The watch UI and the settings page
   translate keys; the side service returns error *codes*, never text.
   English and Spanish must have the same keys, and English button texts
   must stay short (they have to fit a 92-unit round button).
3. **Do not weaken the safety rules.** Actions are never retried, only one
   action runs at a time, opening things asks for a second tap, the password
   is wiped after login, only `https://` addresses are accepted, and the
   stored grant is tied to the address that issued it.
4. **Respect the Zepp OS constraints** used in this code base: decorative
   widgets get `setEnable(false)`, the color of a BUTTON widget is never
   changed after creation, VISIBLE changes travel alone, and
   `offScrollMode` is not used.
5. **English for code comments and test names.** User-visible text comes
   from `lib/i18n.js` (English and Spanish).

## Tests

The logic in `lib/` is pure on purpose: it runs in plain node, so the tests
in `test/` cover settings validation, the Home Assistant requests, action
translation, the session, formatting and the page behaviour with Zepp OS
mocks (`test/mocks/`). Add or adjust tests together with your change; do not
lower the coverage of the safety rules.

## Translations

Both dictionaries live in `lib/i18n.js`. If you add a key, add it to both
languages. The test suite checks that the two dictionaries have the same
keys. A new language is welcome: dictionaries plus the language detection in
`lib/detect-lang.js`.

## Pull requests

- Keep the change small and describe what changes and why.
- Run `npm test` and the `zeus-cli` build before opening the pull request.
- Do not commit build output (`dist/`, `*.zab`, `*.zpk` are ignored).
- For anything that changes what the car can do (new actions, fewer
  confirmations), open an issue first and explain the reasoning.
