// The messages of the XPENG app arrive in German, because the integration asks
// for them in that language. The known ones are told in the language of the
// watch; of the others, at least what they are about, with the original text.
import { t } from './i18n.js'

// Notes about something the car did by itself: not a warning
export const IGNORED = /Komfort nach dem Verlassen/i
const KNOWN = [[/Sentry-Modus|Sentry mode/i, 'msg_sentry']]
const ABOUT = [
  [/reifen/i, 'msg_tires'],
  [/\blade|geladen|aufladen|ladung|ladekabel/i, 'msg_charging'],
  [/t(ü|ue)r|fenster|kofferraum|verriegel/i, 'msg_doors'],
  [/batterie|akku/i, 'msg_battery'],
  [/aktualisier|update/i, 'msg_update']
]
const GERMAN = /[äöüß„]|\b(der|die|das|und|nicht|ist|wurde|bitte|fahrzeug)\b/i

// Without the repeated times nor the piece of the chassis number
export function cleanMessage(text) {
  return String(text)
    .replace(/(Fahrzeug:? |: )?\b[A-Z0-9]{3}\*{3}\d{3}\b:? ?/g, '')
    .split(/\d{1,2}:\d{2}[:,] */)
    .map((s) => s.trim())
    .filter(Boolean)
    .join('. ')
}

// -> { text: for the list, more: the whole of it } | null (not worth showing)
export function readMessage(text, lang) {
  if (IGNORED.test(text)) return null
  for (const [re, key] of KNOWN) if (re.test(text)) return { text: t(lang, key), more: t(lang, `${key}_more`) }
  const clean = cleanMessage(text)
  const about = ABOUT.find(([re]) => re.test(clean))
  if (!GERMAN.test(clean)) return { text: clean, more: clean }
  return { text: t(lang, about ? about[1] : 'msg_other'), more: `${t(lang, 'msg_original')} ${clean}` }
}

// When it happened: the text starts with its own time; `hora` is when it was
// collected, which can be much later. -> ms | NaN
export function messageTime(text, hora) {
  const collected = new Date(Date.parse(hora))
  const m = /^(\d{1,2}):(\d{2})[:,]/.exec(text)
  if (!m || isNaN(collected.getTime())) return collected.getTime()
  const own = new Date(collected.getTime())
  own.setHours(Number(m[1]), Number(m[2]), 0, 0)
  if (own.getTime() > collected.getTime() + 60000) own.setDate(own.getDate() - 1)
  return own.getTime()
}
