// Zutatenbilder erzeugen (Ablauf: docs/zutatenbilder.md)
//   NODE_PATH=$(npm root -g) node scripts/zutatenbilder/bauen.mjs                 nur fehlende Bilder
//   … bauen.mjs tomate milch    diese neu zeichnen      … bauen.mjs --alle    alle neu
//   … bauen.mjs --uebersicht=/tmp/uebersicht.png        zusätzlich Kontrollbild der gerade erzeugten Bilder
// Schreibt public/img/zutaten/<kürzel>.webp und src/data/ingredient-images.json.
import { createRequire } from 'module'
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'fs'
import { DEFS } from './werkzeug.mjs'
import { MOTIVE, ZUORDNUNG } from './motive.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const ZIEL = new URL('../../public/img/zutaten/', import.meta.url).pathname
const KARTE = new URL('../../src/data/ingredient-images.json', import.meta.url).pathname
const PX = 160

const args = process.argv.slice(2)
const wahl = args.filter((a) => !a.startsWith('--'))
const unbekannt = wahl.filter((k) => !MOTIVE[k])
if (unbekannt.length) { console.error(`Kein solches Motiv: ${unbekannt.join(', ')}`); process.exit(1) }
mkdirSync(ZIEL, { recursive: true })
const neu = wahl.length ? wahl : Object.keys(MOTIVE).filter((k) => args.includes('--alle') || !existsSync(`${ZIEL}${k}.webp`))

const browser = neu.length ? await chromium.launch() : null
if (browser) {
  const page = await browser.newPage()
  await page.setContent(`<svg width="0" height="0" style="position:absolute">${DEFS}</svg>`)
  for (const k of neu) {
    // Zeichnung auf die Fläche einpassen, als WebP mit durchsichtigem Grund ausgeben
    const url = await page.evaluate(async ({ inhalt, defs, px }) => {
      const NS = 'http://www.w3.org/2000/svg'
      const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 108 108'); svg.innerHTML = `<g>${inhalt}</g>`; document.body.append(svg)
      const b = svg.firstChild.getBBox(); svg.remove()
      const s = Math.min(1.12, 100 / Math.max(b.width, b.height)), x = 54 - s * (b.x + b.width / 2), y = 54 - s * (b.y + b.height / 2)
      const img = new Image()
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="${NS}" viewBox="0 0 108 108" width="${px * 2}" height="${px * 2}">${defs}<g transform="translate(${x} ${y}) scale(${s})">${inhalt}</g></svg>`)
      await img.decode()
      const c = document.createElement('canvas'); c.width = c.height = px
      const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, 0, 0, px, px)
      return c.toDataURL('image/webp', 0.86)
    }, { inhalt: MOTIVE[k], defs: DEFS, px: PX })
    writeFileSync(`${ZIEL}${k}.webp`, Buffer.from(url.split(',')[1], 'base64'))
  }
  const ziel = args.find((a) => a.startsWith('--uebersicht='))?.slice(13)
  if (ziel) {
    const sicht = await browser.newPage({ viewport: { width: 1320, height: 400 } })
    const { readFileSync } = await import('fs')
    await sicht.setContent(`<body style="margin:0;background:#fff;font:11px sans-serif"><div style="display:grid;grid-template-columns:repeat(11,1fr);gap:4px;padding:6px">${neu.map((k) => `<div style="text-align:center"><img width="108" src="data:image/webp;base64,${readFileSync(`${ZIEL}${k}.webp`).toString('base64')}"><br>${k}</div>`).join('')}</div>`)
    await sicht.screenshot({ path: ziel, fullPage: true })
  }
  await browser.close()
}
for (const f of readdirSync(ZIEL)) if (!MOTIVE[f.replace('.webp', '')]) { rmSync(ZIEL + f); console.log(`entfernt: ${f}`) }
writeFileSync(KARTE, JSON.stringify(Object.fromEntries(Object.entries(ZUORDNUNG).sort(([a], [b]) => a.localeCompare(b, 'de'))), null, 1) + '\n')
console.log(`${neu.length} Bilder erzeugt, ${Object.keys(MOTIVE).length} Motive für ${Object.keys(ZUORDNUNG).length} Zutaten`)
