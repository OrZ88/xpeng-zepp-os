// Watch language detection (device side only: imports @zos modules).
//
// Primary: the official po-based probe. Each target ships page/i18n/<locale>.po
// files and @zos/i18n getText() resolves them for the exact system locale, so
// a "lang" entry that reads "es" or "en" detects the language with no tables.
//
// Fallback: getLanguage() from @zos/settings (its numeric code is mapped in
// lib/i18n.js; anything unknown falls back to English).
import { getText } from '@zos/i18n'
import { getLanguage } from '@zos/settings'
import { deviceLang } from './i18n.js'

export function detectLang() {
  try {
    const probe = getText('lang')
    if (probe === 'es' || probe === 'en') return probe
  } catch (e) {
    // getText not available in this runtime: use the settings code
  }
  try {
    return deviceLang(getLanguage())
  } catch (e) {
    return 'en'
  }
}
