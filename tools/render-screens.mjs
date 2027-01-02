#!/usr/bin/env node
// Renders the REAL watch screens, the confirmation layer and the quick card
// to SVG for the repository artwork. Nothing is invented here: it runs the
// widget-dump tests (the real pages and the real card, in both languages,
// with made-up data) and turns the exact widget list into SVG.
//
//   npm run screens
//
// Output: art/screens/{en,es}/*.svg and art/hero.svg (1280x640)
//
// Fidelity rules (they mirror the Zepp OS widgets):
//   - text is centered like on the watch: text-anchor="middle" over the
//     widget center and dominant-baseline="central" over its middle
//   - an ARC starts at -245 degrees and 0 degrees is at 3 o'clock,
//     growing clockwise (SVG y grows down, so plain cos/sin work)
//   - VISIBLE=false widgets are skipped, the dump order IS the layer order
//   - every screen is clipped to a circle with clipPath, on a
//     transparent background with a dark bezel around it
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const FONT = 'Roboto, DejaVu Sans, sans-serif'

// ---- run the dump tests ----------------------------------------------------------

function runDumpTest(file, envName) {
  const dump = join(tmpdir(), `xpeng-${envName}-${Date.now()}.json`)
  const r = spawnSync(process.execPath, ['--test', file], {
    cwd: ROOT,
    env: Object.assign({}, process.env, { [envName]: dump }),
    encoding: 'utf8'
  })
  if (r.status !== 0) {
    console.error(`${file} failed:\n${r.stdout}\n${r.stderr}`)
    process.exit(1)
  }
  const data = JSON.parse(readFileSync(dump, 'utf8'))
  rmSync(dump)
  return data
}

const screens = runDumpTest('test/page.test.mjs', 'DUMP') // [{lang,name,width,widgets}]
const cards = runDumpTest('test/session.test.mjs', 'VOLCAR_TARJETA') // [{lang,name,width,widgets}]
const get = (lang, name) => screens.find((s) => s.lang === lang && s.name === name)

// ---- widget -> SVG ----------------------------------------------------------------

const hex = (c) => '#' + (c || 0).toString(16).padStart(6, '0')
const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const png = (f) => 'data:image/png;base64,' + readFileSync(join(ROOT, 'assets/common.r', f)).toString('base64')

// left edge of a widget (CIRCLE stores its center instead of x/y)
const leftOf = (o) => (o.radius !== undefined && o.center_x !== undefined ? o.center_x - o.radius : o.x)

function widgetSvg({ type, o, p }, x0) {
  if (p.VISIBLE === false) return ''
  if (type === 3) {
    // CIRCLE
    return `<circle cx="${o.center_x - x0}" cy="${o.center_y}" r="${o.radius}" fill="${hex(o.color)}"/>`
  }
  const x = o.x - x0
  if (type === 1) {
    // TEXT: centered exactly like on the watch
    const text = p.TEXT !== undefined ? p.TEXT : o.text
    const color = hex(p.COLOR !== undefined ? p.COLOR : o.color)
    const [anchor, tx] = o.align_h === 0 ? ['start', x] : o.align_h === 4 ? ['end', x + o.w] : ['middle', x + o.w / 2]
    return `<text x="${tx}" y="${o.y + o.h / 2}" font-family="${FONT}" font-size="${o.text_size}" fill="${color}" text-anchor="${anchor}" dominant-baseline="central" xml:space="preserve">${esc(text)}</text>`
  }
  if (type === 2) {
    // IMG: the real PNG, embedded base64 so the SVG stands alone
    if (o.angle !== undefined) {
      // Turned image: drawn at pos_x/pos_y at its own size, around center_x/center_y
      const size = 130
      return `<image x="${x + o.pos_x}" y="${o.y + o.pos_y}" width="${size}" height="${size}" transform="rotate(${o.angle} ${x + o.center_x} ${o.y + o.center_y})" href="${png(o.src)}"/>`
    }
    return `<image x="${x}" y="${o.y}" width="${o.w}" height="${o.h}" preserveAspectRatio="none" href="${png(p.SRC !== undefined ? p.SRC : o.src)}"/>`
  }
  if (type === 4) {
    // BUTTON (its color never changes: the lit look is a CIRCLE on top)
    return `<rect x="${x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="${o.radius || 0}" fill="${hex(o.normal_color)}"/>`
  }
  if (type === 5) {
    // FILL_RECT
    return `<rect x="${x}" y="${o.y}" width="${o.w}" height="${o.h}" rx="${o.radius || 0}" fill="${hex(o.color)}"${o.alpha === undefined ? '' : ` fill-opacity="${(o.alpha / 255).toFixed(2)}"`}/>`
  }
  if (type === 7) {
    // ARC: 0 degrees at 3 o'clock, clockwise, drawn inside the box
    const cx = x + o.w / 2
    const cy = o.y + o.h / 2
    const lw = o.line_width || 10
    const r = o.w / 2 - lw / 2
    const pt = (a) => {
      const t = (a * Math.PI) / 180
      return `${(cx + r * Math.cos(t)).toFixed(2)} ${(cy + r * Math.sin(t)).toFixed(2)}`
    }
    const large = o.end_angle - o.start_angle > 180 ? 1 : 0
    return `<path d="M ${pt(o.start_angle)} A ${r} ${r} 0 ${large} 1 ${pt(o.end_angle)}" fill="none" stroke="${hex(o.color)}" stroke-width="${lw}"/>`
  }
  return '' // STROKE_RECT and ARC_PROGRESS are not used by this app
}

// Widgets of ONE swiper screen (each screen lives at x = screenIndex * W)
function screenBody(widgets, screenIndex, W) {
  const x0 = screenIndex * W
  return widgets
    .filter((w) => {
      const rel = leftOf(w.o) - x0
      return rel >= 0 && rel < W
    })
    .map((w) => widgetSvg(w, x0))
    .filter(Boolean)
    .join('\n      ')
}

// ---- compositions -----------------------------------------------------------------

// Dark bezel + circular clip. `inner` is in screen pixels (0..480) and so is
// the clip: it lives INSIDE the translated group, centered at (240,240).
const SCREEN_R = 240
function watchMarkup(inner, id, cx, cy) {
  return `<circle cx="${cx}" cy="${cy}" r="${SCREEN_R + 18}" fill="#34343c"/>
    <circle cx="${cx}" cy="${cy}" r="${SCREEN_R + 14}" fill="#17171b"/>
    <g transform="translate(${cx - SCREEN_R},${cy - SCREEN_R})">
      <clipPath id="${id}"><circle cx="${SCREEN_R}" cy="${SCREEN_R}" r="${SCREEN_R}"/></clipPath>
      <circle cx="${SCREEN_R}" cy="${SCREEN_R}" r="${SCREEN_R}" fill="#000000"/>
      <g clip-path="url(#${id})">
      ${inner}
      </g>
    </g>`
}

const SIZE = 520
function screenFile(name, { widgets, width }, screenIndex) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}">
  ${watchMarkup(screenBody(widgets, screenIndex, width), `scr-${name}`, SIZE / 2, SIZE / 2)}
</svg>
`
}

// The card where the watch draws it: 408 in the middle of a screen of 480
function cardFile(widgets) {
  const pad = 6
  const [w, h] = [408, 280]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w + 2 * pad} ${h + 2 * pad}" width="${w + 2 * pad}" height="${h + 2 * pad}">
  <rect width="${w + 2 * pad}" height="${h + 2 * pad}" rx="42" fill="#34343c"/>
  <svg x="${pad}" y="${pad}" width="${w}" height="${h}" viewBox="36 0 ${w} ${h}">
    ${widgets.map((x) => widgetSvg(x, 0)).filter(Boolean).join('\n    ')}
  </svg>
</svg>
`
}

function heroFile() {
  const watch = (i, { widgets, width }, screenIndex) => {
    const scale = 0.72
    const x = 54 + i * 399
    return `<g transform="translate(${x},216) scale(${scale})">
      ${watchMarkup(screenBody(widgets, screenIndex, width), `hero-${i}`, 260, 260)}
    </g>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 640" width="1280" height="640">
  <rect width="1280" height="640" fill="#0e1014"/>
  <text x="640" y="72" font-family="${FONT}" font-size="54" font-weight="600" fill="#f5f5f7" text-anchor="middle" dominant-baseline="central">My XPENG for Amazfit</text>
  <text x="640" y="127" font-family="${FONT}" font-size="25" fill="#c3c8d0" text-anchor="middle" dominant-baseline="central">See and control your car from your wrist, through your own Home Assistant</text>
  <text x="640" y="171" font-family="${FONT}" font-size="19" fill="#9ca3af" text-anchor="middle" dominant-baseline="central">Unofficial, open source</text>
  ${watch(0, get('en', 'winter'), 0)}
  ${watch(1, get('en', 'winter'), 2)}
  ${watch(2, get('en', 'heating'), 3)}
</svg>
`
}

// ---- write and validate -----------------------------------------------------------

const files = { 'art/hero.svg': heroFile() }
for (const lang of ['en', 'es']) {
  mkdirSync(join(ROOT, 'art/screens', lang), { recursive: true })
  const add = (name, dump, index) => { files[`art/screens/${lang}/${name}.svg`] = screenFile(name, get(lang, dump), index) }
  add('main-winter', 'winter', 0)
  add('main-summer', 'summer', 0)
  add('controls', 'winter', 1)
  add('climate-winter', 'winter', 3)
  add('climate-summer', 'summer', 3)
  add('seats-winter', 'seats-winter', 3)
  add('seats-summer', 'seats-summer', 3)
  add('charging', 'winter', 2)
  add('climate-heating', 'heating', 3)
  add('customize', 'customize', 3)
  add('hour', 'hour', 3)
  add('charge-plugged', 'charge-plugged', 2)
  add('charge-end', 'charge-end', 2)
  add('charge-out', 'charge-out', 2)
  add('how-much', 'how-much', 2)
  add('warnings', 'winter', 5)
  add('my-buttons', 'buttons', 4)
  add('confirm', 'confirm', 0)
  add('find', 'find', 0)
  for (const c of cards.filter((c) => c.lang === lang)) files[`art/screens/${lang}/card${c.name === 'normal' ? '' : `-${c.name}`}.svg`] = cardFile(c.widgets)
}

// The clip must be the screen circle itself: center (240,240), radius 240
for (const [path, svg] of Object.entries(files)) {
  const clips = [...svg.matchAll(/<clipPath[^>]*><circle cx="(\d+)" cy="(\d+)" r="(\d+)"/g)]
  if (!path.includes('/card') && (!clips.length || clips.some((c) => c.slice(1).join() !== '240,240,240'))) {
    console.error(`BAD CLIP: ${path}`)
    process.exit(1)
  }
}
for (const [path, svg] of Object.entries(files)) {
  writeFileSync(join(ROOT, path), svg)
}

// XML validation (the reviewer converts these to PNG)
for (const path of Object.keys(files)) {
  const r = spawnSync('python3', ['-c', 'import sys, xml.etree.ElementTree as ET; ET.parse(sys.argv[1])', path], {
    cwd: ROOT,
    encoding: 'utf8'
  })
  if (r.status !== 0) {
    console.error(`INVALID XML: ${path}\n${r.stderr}`)
    process.exit(1)
  }
  console.log(`ok ${path}`)
}
console.log(`${Object.keys(files).length} SVG files written and validated`)
