// Rendert die App-Symbole aus public/icon.svg. Start: NODE_PATH=$(npm root -g) node scripts/icons.cjs
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const pub = path.join(__dirname, '..', 'public')
const svg = fs.readFileSync(path.join(pub, 'icon.svg'), 'utf8')
// randlos: für „maskable“ (Android schneidet selbst zu, Motiv kleiner) und Apple (rundet selbst)
const full = (scale) => svg.replace('rx="14"', '').replace('<g>', `<g transform="translate(24 24) scale(${scale}) translate(-24 -24)">`)
;(async () => {
  const b = await chromium.launch()
  for (const [file, size, src] of [
    ['favicon-32.png', 32, svg], ['icon-192.png', 192, svg], ['icon-512.png', 512, svg],
    ['apple-touch-icon.png', 180, full(1)], ['icon-maskable-192.png', 192, full(0.82)], ['icon-maskable-512.png', 512, full(0.82)],
  ]) {
    const p = await b.newPage({ viewport: { width: size, height: size } })
    await p.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${src}`)
    await p.screenshot({ path: path.join(pub, file), omitBackground: true })
    await p.close()
  }
  await b.close()
})()
