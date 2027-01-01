# Security policy

## What this app handles

- The Home Assistant **user name and password** that you type in the app
  settings page.
- A **refresh grant** and short-lived access tokens for that user, issued by
  your own Home Assistant.
- Your **car data** (battery, status, climate, charging and, in *Find the
  car*, its last position), read from your Home Assistant.
- The **watch position**, only while *Find the car* is open.

## How it is handled

- The password is used once to log in and is then wiped from the phone. It
  is never stored and never sent anywhere except to the address you
  configured.
- Only the refresh grant is stored, and it is tied to the Home Assistant
  address that issued it: changing the address invalidates the session.
- The access token lives in memory for about 30 minutes and is never saved.
- Every request goes to `https://` addresses only; anything else is rejected
  before any request is made.
- The watch cache holds car data only, never credentials or positions. The
  watch position is compared on the watch and never leaves it.
- **Disconnect** in the app settings page revokes the grant in Home
  Assistant (`/auth/revoke`) and wipes it from the phone.

## Limits you should know about

- In Home Assistant, a **standard (non-admin) user can still read and
  control all the entities of your instance**, not only the car ones. There
  is no per-entity permission for local users in current Home Assistant
  versions. Create a user only for the watch, and delete it when you stop
  using the app (Settings → People → Users). Deleting the user also kills
  the session stored on the phone.
- Actions are sent to the car exactly once and are never retried, so a lost
  answer never becomes a repeated order. But "no response" means you have to
  check the car yourself: it may or may not have received the command.
- The Zepp app, the watch firmware and the xpeng Home Assistant integration
  are third-party software. This project only controls the part between
  them: review their own security documentation too.

## Reporting a vulnerability

Please do **not** open a public issue for a security problem. Use GitHub's
private vulnerability reporting instead: open the repository on GitHub,
go to the **Security** tab and choose **Report a vulnerability**. If that
option is not available, open a minimal issue that only says "security
problem, how do I contact you privately?" with no details, and wait for a
reply.

Please include what you found, how to reproduce it, and who could be
affected. There is no bug bounty; reports are handled on a best-effort
basis by volunteers.
