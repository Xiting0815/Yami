// Nudeln, Reis, Mehl, Backzutaten, Gewürze, Süßes
import { sh, p, l, el, g, hl, heap, at, leaf, mini, grains, powder, bowl, bottle, jar, bag, sachet, spice, can, rnd } from './werkzeug.mjs'
import { GEMUESE } from './gemuese.mjs'
import { KONSERVEN, WEIZEN } from './konserven.mjs'
const G = (k) => GEMUESE[k][0]
const K = (k) => KONSERVEN[k][0]

const PASTA = ['#f3cf70', '#e8b94c', '#f8dc8c']
const DICHT = [[50, 36], [39, 46], [61, 46], [28, 57], [50, 56], [72, 57], [20, 68], [40, 67], [60, 67], [80, 68], [30, 78], [50, 78], [70, 78]]
const buendel = (w, band, cols = PASTA, n = 13) => `${sh(50, 88, 26)}<g transform="rotate(28 50 50)"><g stroke-width="${w}" stroke-linecap="round" filter="url(#v1)">${[...Array(n)].map((_, i) => { const t = (i - (n - 1) / 2) * (12 / (n - 1)); return `<path d="M${50 + t * 3.3} ${6 + Math.abs(t) * 0.9 + (i % 3) * 2}Q${50 + t * 1.9} 50 ${50 + t * 3.1} ${95 - Math.abs(t) * 0.8 - (i % 2) * 3}" stroke="${cols[i % 3]}" fill="none"/>` }).join('')}</g>${p('M35 46Q50 52 65 46V55Q50 61 35 55Z', band, 'v2')}</g>`
const nest = (w, cols = PASTA) => { const r = rnd(7); const n = (x, y) => { let s = el(x, y, 21, 15, cols[1], 0, 'v2'); for (let i = 0; i < 9; i++) { const a = 20 - i * 1.7, b = 14 - i * 1.3; s += `<ellipse cx="${x + (r() - 0.5) * 3}" cy="${y + (r() - 0.5) * 2}" rx="${a}" ry="${b}" fill="none" stroke="${cols[i % 3]}" stroke-width="${w}" filter="url(#v1)" stroke-dasharray="${30 + r() * 30} 2"/>` } return s + el(x, y, 5, 3, '#a8782a', 0, '', 'opacity=".5"') }; return sh(50, 86, 38) + n(31, 48) + n(69, 48) + n(50, 68) }
const rohr = (len, r, rillen = true, c = '#eec35c') => (i) => p(`M${-len} ${-r}L${len} ${-r}L${len} ${r}L${-len} ${r}Z`, PASTA[i % 3], 'v2') + (rillen ? [-0.5, 0, 0.5].map((k) => l(`M${-len + 1} ${k * r}H${len - 2}`, '#b98a2c', 0.9, 'opacity=".6"')).join('') : '') + el(len, 0, r * 0.45, r, '#8f6420') + el(len, 0, r * 0.45, r, 'none', 0, '', `stroke="${c}" stroke-width="1.6"`)
const penne = (i) => p('M-16 -6H10L17 6H-9Z', PASTA[i % 3], 'v2') + l('M-12 -2H11M-10 2H13', '#b98a2c', 0.9, 'opacity=".6"') + p('M10 -6Q16 -2 17 6Q10 3 10 -6Z', '#8f6420', '')
const reis = (lang, c = ['#fbf9f2', '#f1ecdf', '#ffffff']) => grains('#ddd5c6', (i) => el(0, 0, lang, lang > 4.6 ? 1.7 : 2.3, c[i % 3], 0, 'weiss1'), { n: 95 })
const mehl = (c, name, icon = WEIZEN) => bag({ color: c, band: name, icon })
const glasnudel = (c) => { const r = rnd(9); let s = sh(50, 84, 38); for (let i = 0; i < 46; i++) { const y = 36 + r() * 38, q = (y - 55) / 24, h = 38 * Math.sqrt(Math.max(0.05, 1 - q * q)); s += l(`M${50 - h} ${y}C${50 - h / 2} ${y - 14 * r()} ${50 + h / 2} ${y + 14 * r()} ${50 + h} ${y + 4 * r() - 2}`, c[i % 3], 1.9) } return s }
const block = (c) => sh(50, 86, 38) + `<rect x="12" y="20" width="76" height="62" rx="9" fill="${c[1]}" filter="url(#v4)"/>` + [0, 1, 2, 3, 4, 5, 6].map((r) => l([...Array(9)].map((_, i) => `${i ? 'Q' : 'M'}${i ? `${12 + i * 8.4} ${26 + r * 8.3 + (i % 2 ? -6 : 6)} ` : ''}${16 + i * 8.4} ${26 + r * 8.3}`).join(''), c[r % 2 ? 0 : 2], 3.4, 'filter="url(#v1)"')).join('')

export const NUDELN = {
  cornflakes: [bowl(heap((i) => p(['M-10 2C-12 -6 -2 -9 5 -7C12 -5 11 5 4 6C-2 4 -6 8 -10 2Z', 'M-9 -3C-4 -9 8 -8 10 0C8 7 -1 3 -5 7C-10 5 -11 1 -9 -3Z'][i % 2], ['#eea63a', '#f6bc52', '#de9028'][i % 3], 'v2'), { pts: [[50, 34], [38, 41], [62, 41], [28, 49], [50, 46], [72, 49], [20, 55], [38, 56], [62, 56], [80, 55], [50, 57]], shadow: false }), '#e2574f'), 'Cornflakes'],
  spaghetti: [buendel(2.6, '#d6455a'), 'Spaghetti', 'Linguine'],
  bucatini: [buendel(4, '#4f7fc4', PASTA, 9), 'Bucatini', 'Ziti'],
  bandnudeln: [nest(4), 'Bandnudeln', 'Fettuccine', 'Tagliatelle', 'Pappardelle'],
  penne: [heap(penne), 'Penne', 'Nudeln'],
  rigatoni: [heap(rohr(12, 8)), 'Rigatoni', 'Paccheri', 'Cavatappi', 'Makkaroni'],
  ditalini: [heap(rohr(6, 6, false), { pts: DICHT }), 'Ditalini', 'Suppennudeln'],
  cannelloni: [sh(50, 86, 38) + at(rohr(36, 11, false)(0), 46, 38, -8) + at(rohr(36, 11, false)(1), 52, 55, 3) + at(rohr(36, 11, false)(2), 46, 73, -4), 'Cannelloni'],
  fusilli: [heap((i) => [-12, -6, 0, 6, 12].map((x) => el(x, 0, 3.6, 7.5, PASTA[(i + x / 6 + 2) % 3], 32, 'v1')).join('')), 'Fusilli'],
  orecchiette: [heap((i) => el(0, 0, 12, 10, PASTA[i % 3], 0, 'v2') + el(1, -1, 7.5, 5.6, '#cf9c3c', 0, 'v1')), 'Orecchiette'],
  kritharaki: [grains('#dcb04a', (i) => p('M-7 0Q0 -4 7 0Q0 4 -7 0Z', ['#f8dc8c', '#f3cf70', '#fbe6a6'][i % 3], 'v1'), { n: 75 }), 'Kritharaki'],
  lasagne: [sh(50, 86, 38) + [[-10, 1], [4, 0], [-3, 2]].map(([r, c], i) => g(p(`M14 ${36 + i * 8}H86V${64 + i * 8}H14Z`, PASTA[c], 'v2') + l(`M14 ${42 + i * 8}H86M14 ${58 + i * 8}H86`, '#c0903a', 1, 'opacity=".55"'), { t: `rotate(${r} 50 50)` })).join(''), 'Lasagneplatten'],
  ramen: [block(['#f7dc8a', '#dba93c', '#efc661']), 'Ramen', 'Mie-Nudeln'],
  udon: [nest(6, ['#fbf6e8', '#e9dfc6', '#f5eedb']), 'Udon-Nudeln', 'Reisbandnudeln'],
  glasnudeln: [glasnudel(['#eef1f3', '#d3dade', '#ffffff']), 'Glasnudeln', 'Reisnudeln dünn'],
  'reis-lang': [reis(5.4), 'Jasminreis', 'Langkornreis', 'Basmatireis', 'Reis'],
  'reis-rund': [reis(3.6), 'Risottoreis', 'Sushireis', 'Milchreis', 'Paellareis'],
  graupen: [grains('#cdbb94', (i) => el(0, 0, 3.8, 3.2, ['#eadcb9', '#f3e8cc', '#dccba2'][i % 3], 0, 'v1') + l('M-2 0H2', '#a88e5a', 0.8), { n: 90 }), 'Perlgraupen'],
  haferflocken: [grains('#d3b98a', (i) => el(0, 0, 6, 4.4, ['#ecd9b2', '#dfc797', '#f4e6c8'][i % 3], 0, 'v1') + l('M-3.6 0H3.6', '#b4935a', 0.9), { n: 62 }), 'Haferflocken'],
  polenta: [powder('#f2c23c', { grob: true }), 'Polenta'],
  griess: [powder('#f0dca4', { grob: true }), 'Hartweizengrieß', 'Weichweizengrieß'],
  paniermehl: [powder('#dca75c', { grob: true }), 'Paniermehl', 'Semmelbrösel'],
  panko: [grains('#e6cfa0', (i) => p('M-5 1L-2 -4L3 -3L6 1L1 4Z', ['#fbf0d6', '#f3e0b8', '#fff8e8'][i % 3], 'v1'), { n: 75 }), 'Panko'],
  mehl: [mehl('#f7f0e2', '#4f7fc4'), 'Weizenmehl', 'Weizenmehl Tipo 00'],
  vollkornmehl: [mehl('#d3a878', '#8a5228'), 'Weizenvollkornmehl', 'Dinkelvollkornmehl'],
  roggenmehl: [mehl('#d9cbb8', '#6b5a48'), 'Roggenmehl'],
  dinkelmehl: [mehl('#f3e2bd', '#4c9a4a'), 'Dinkelmehl'],
}

const schote = l('M20 88C30 60 46 40 74 14', '#3a2016', 6, 'filter="url(#v1)"') + l('M36 92C44 66 58 46 84 24', '#4a2a1c', 6, 'filter="url(#v1)"')
const bluete = (c) => [0, 72, 144, 216, 288].map((a) => at(p('M0 0C-18 -10 -18 -34 0 -38C18 -34 18 -10 0 0Z', c, 'v2'), 50, 50, a)).join('') + el(50, 50, 8, 8, '#d9a52c', 0, 'v1')
const schoko = (c, d) => sh(50, 88, 32) + g(`<rect x="22" y="12" width="56" height="74" rx="4" fill="${c}" filter="url(#v2)"/>` + [0, 1, 2, 3].map((r) => [0, 1, 2].map((k) => `<rect x="${26 + k * 16.6}" y="${16 + r * 17}" width="14.5" height="15" rx="2" fill="${d}" filter="url(#v1)"/>`).join('')).join(''), { t: 'rotate(14 50 50)' })
const tropf = p('M50 14C64 36 74 48 74 62C74 78 62 86 50 86S26 78 26 62C26 48 36 36 50 14Z', '#f2ead2', 'v4')
const keks = (c, top = '', r = 19) => el(0, 0, r, r * 0.92, c, 0, 'v4') + top
export const KEKS = keks

export const BACKEN = {
  trockenhefe: [sachet({ color: '#e9b23c', icon: K('roestzwiebeln') && el(50, 50, 30, 22, '#c9a878', 0, 'koernig') }), 'Trockenhefe'],
  backpulver: [sachet({ color: '#e2574f', icon: el(50, 62, 34, 15, '#c9d8e8', 0, 'weiss1') + p('M50 24C60 24 70 46 80 60H20C30 46 40 24 50 24Z', '#8fb9e2', 'v2') }), 'Backpulver'],
  natron: [sachet({ color: '#3f9a8c', icon: p('M50 24C60 24 70 46 80 64H20C30 46 40 24 50 24Z', '#8fb9e2', 'v2') }), 'Backnatron'],
  vanillezucker: [sachet({ color: '#f0d27a', icon: bluete('#fff6dc') }), 'Vanillezucker'],
  vanillepudding: [sachet({ color: '#f7e3a0', top: '#8a4a24', icon: bowl(p('M14 54C18 30 82 30 86 54Z', '#f8d665', 'v4')) }), 'Vanillepuddingpulver'],
  sahnesteif: [sachet({ color: '#7fb4de', icon: p('M50 14C58 28 76 34 72 48C86 56 82 76 50 78S14 56 28 48C24 34 44 28 50 14Z', '#8fb9e2', 'v2') }), 'Sahnesteif'],
  gelatine: [sh(50, 86, 36) + [[-14, 0.8], [0, 0.85], [13, 0.9]].map(([r, o]) => g(`<rect x="28" y="14" width="44" height="68" rx="2" fill="#f2e6b6" filter="url(#weiss1)" opacity="${o}"/>` + l('M30 30L70 62M30 48L60 80M40 16L70 42M70 30L30 62M70 48L40 80M60 16L30 42', '#c9b46e', 1, 'opacity=".7"'), { t: `rotate(${r} 50 90)` })).join(''), 'Gelatine'],
  vanille: [sh(50, 90, 30) + schote + mini(bluete('#fbf0c8'), 68, 64, 44), 'Vanilleschote', 'Vanillepaste', 'Vanilleextrakt'],
  bittermandel: [bottle({ form: 'klein', body: '#9a5a2c', cap: '#f4f1f4', icon: K('mandeln') }), 'Bittermandelaroma'],
  kakao: [powder('#6a3820'), 'Backkakao'],
  zucker: [powder('#fdfdfb', { grob: true, teller: '#7fa6d6' }), 'Zucker'],
  puderzucker: [powder('#ffffff', { teller: '#e79ab4' }), 'Puderzucker'],
  'brauner-zucker': [powder('#b9753a', { grob: true }), 'Brauner Zucker', 'Palmzucker'],
  staerke: [bag({ color: '#fbfaf6', band: '#eebc3c', icon: G('mais') }), 'Speisestärke'],
  kartoffelstaerke: [bag({ color: '#fbfaf6', band: '#b9753a', icon: G('kartoffeln') }), 'Kartoffelstärke'],
  kokosraspeln: [grains('#e4dfd6', (i) => p('M-6 1Q0 -3 7 0Q0 1 -6 1Z', ['#ffffff', '#f6f3ec', '#fbf9f4'][i % 3], 'weiss1'), { n: 90 }), 'Kokosraspeln'],
  rosinen: [heap(() => p('M-9 0C-10 -7 2 -8 7 -5C11 -2 9 6 3 7C-4 8 -9 6 -9 0Z', '#6e3a24', 'v2') + l('M-5 -2Q0 1 5 -2M-3 3Q1 2 4 3', '#3f1c10', 1), { pts: DICHT, scale: 1.15 }), 'Rosinen'],
  cranberries: [heap(() => p('M-9 0C-10 -7 2 -8 7 -5C11 -2 9 6 3 7C-4 8 -9 6 -9 0Z', '#a81c30', 'v2') + l('M-5 -2Q0 1 5 -2M-3 3Q1 2 4 3', '#650c1a', 1), { pts: DICHT, scale: 1.15 }), 'Cranberries getrocknet'],
  mandelblaettchen: [heap(() => p('M-13 0C-8 -9 6 -9 13 0C6 9 -8 9 -13 0Z', '#f8e9c8', 'v1') + p('M-13 0C-8 -9 6 -9 13 0C6 9 -8 9 -13 0Z', 'none', '', 'stroke="#b9783c" stroke-width="1.5"'), { pts: DICHT }), 'Mandelblättchen'],
  'mandeln-gemahlen': [powder('#ecd3a4', { grob: true, dark: '#a8703a' }), 'Mandeln gemahlen'],
}

const pulver = (c, grob = false) => spice(c, grob)
const getrChili = (c, lang) => sh(48, 86, 34) + [[-8, -2], [12, 10]].map(([y, r]) => g(p(lang ? 'M78 24C86 30 80 44 68 52C48 64 28 72 8 70C26 62 42 48 54 34C60 26 70 20 78 24Z' : 'M76 24C90 34 84 56 66 64C48 74 20 74 16 60C14 46 36 42 50 32C58 24 68 18 76 24Z', c, 'rau') + l('M76 26Q82 18 90 16', '#8a6b3c', 3.6), { t: `translate(0 ${y}) rotate(${r} 50 50)` })).join('')
const koerner = (c) => grains(c[0], (i) => el(0, 0, 4.4, 4.2, c[i % c.length], 0, 'v1') + l('M-2 -1Q0 1 2 -1', '#00000055', 0.8), { n: 75 })
const kuemmel = (c) => grains(c[0], (i) => p('M-6 1Q0 -4 6 0Q0 2.5 -6 1Z', c[i % c.length], 'v1'), { n: 95 })
const rub = (c, d) => bowl(p('M12 54C22 42 34 34 50 32C66 34 78 42 88 54C80 64 20 64 12 54Z', c, 'koernig') + [[34, 46], [44, 40], [56, 42], [66, 48], [40, 54], [58, 55], [72, 54], [28, 54]].map(([x, y], i) => el(x, y, 1.8, 1.3, d[i % d.length])).join(''), '#7a4a34')
const krumen = (c) => bowl(p('M12 54C22 42 34 34 50 32C66 34 78 42 88 54C80 64 20 64 12 54Z', c[0], 'v4') + (() => { const r = rnd(5); let s = ''; for (let i = 0; i < 46; i++) { const x = 20 + r() * 60, h = 20 * (1 - Math.abs(x - 50) / 42); s += at(el(0, 0, 3.4, 1.4, c[i % c.length], 0, 'v1'), x, 56 - r() * h, r() * 180) } return s })())

export const GEWUERZE = {
  salz: [spice('#fbfbfa', false), 'Salz'],
  meersalz: [grains('#dfe3e8', (i) => p('M-4 -3L3 -4L5 2L-2 4Z', ['#ffffff', '#f1f4f7', '#fafcfd'][i % 3], 'weiss1'), { n: 75 }), 'Meersalz grob'],
  msg: [sachet({ color: '#e2392c', icon: p('M50 24C60 24 70 46 80 64H20C30 46 40 24 50 24Z', '#8fb9e2', 'v2') }), 'MSG'],
  pfeffer: [pulver('#5f554e', true), 'Pfeffer', 'Pfeffer schwarz grob'],
  'pfeffer-weiss': [pulver('#e5dac2', true), 'Pfeffer weiß'],
  pfefferkoerner: [koerner(['#3c3430', '#584c44', '#2e2724']), 'Pfefferkörner', 'Piment'],
  wacholder: [koerner(['#3c3450', '#57506e', '#2e2840']), 'Wacholderbeere'],
  'paprika-suess': [pulver('#d2401f'), 'Paprikapulver edelsüß'],
  'paprika-scharf': [pulver('#b22814'), 'Paprikapulver rosenscharf', 'Cayennepfeffer'],
  'paprika-rauch': [pulver('#8f2c18'), 'Paprikapulver geräuchert', 'Chilipulver'],
  curry: [pulver('#dfa01f'), 'Currypulver', 'Garam Masala'],
  kurkuma: [pulver('#eda80c'), 'Kurkuma gemahlen'],
  'zimt-pulver': [pulver('#a8622e'), 'Zimt gemahlen'],
  'kuemmel-pulver': [pulver('#9c7a4a'), 'Kümmel gemahlen', 'Koriandersamen gemahlen', 'Fünf-Gewürze-Pulver'],
  knoblauchpulver: [pulver('#eadcae'), 'Knoblauchpulver', 'Zwiebelpulver'],
  senfpulver: [pulver('#e3c04a'), 'Senfpulver'],
  kuemmel: [kuemmel(['#6e4f2c', '#8a683c', '#54391e']), 'Kümmel'],
  kreuzkuemmel: [kuemmel(['#a5824c', '#bb9a62', '#8a6a38']), 'Kreuzkümmel'],
  chiliflocken: [grains('#a82a16', (i) => i % 4 === 0 ? el(0, 0, 2.6, 2.2, '#f2d68a', 0, 'v1') : p('M-5 1L-1 -4L5 -1L2 4Z', ['#c8331c', '#e0482a', '#98200e'][i % 3], 'v1'), { n: 80 }), 'Chiliflocken', 'Gochugaru'],
  'chili-getrocknet': [getrChili('#a8221a', true), 'Chili getrocknet'],
  ancho: [getrChili('#54241e', false), 'Ancho-Chili getrocknet'],
  guajillo: [getrChili('#8a2420', true), 'Guajillo-Chili getrocknet'],
  nora: [sh(50, 88, 34) + [[34, 44], [68, 48], [48, 68]].map(([x, y], i) => el(x, y, 19, 17, '#8a1f1c', i * 30, 'rau') + l(`M${x} ${y - 14}q2 -7 6 -9`, '#8a6b3c', 3)).join(''), 'Ñoras getrocknet'],
  lorbeer: [sh(50, 88, 32) + at(leaf('#7f9455', { w: 13, h: 56 }), 32, 84, -8) + at(leaf('#92a566', { w: 13, h: 58 }), 50, 88, 14) + at(leaf('#73894b', { w: 12, h: 50 }), 62, 88, 42), 'Lorbeerblatt'],
  'kraeuter-getrocknet': [krumen(['#6f8a4a', '#8aa062', '#5a7238']), 'Oregano getrocknet', 'Majoran', 'Thymian getrocknet', 'Beifuß getrocknet', 'Pizzagewürz', 'Italienische Kräuter', 'Kräuter der Provence'],
  muskat: [sh(50, 86, 38) + el(38, 50, 26, 30, '#a5713f', -18, 'rau') + el(70, 66, 21, 17, '#b9854f', 0, 'v2') + el(70, 65, 17, 13, '#e0bd8c', 0, 'v1') + l('M58 62Q64 70 70 62T82 66M62 70Q70 76 78 71', '#7a4a22', 1.8), 'Muskatnuss'],
  nelke: [heap(() => l('M0 14L0 -2', '#5a3018', 4.4, 'filter="url(#v1)"') + p('M-6 -2L-7 -8L-3 -5L0 -10L3 -5L7 -8L6 -2Q0 2 -6 -2Z', '#6e3c1e', 'v1') + el(0, -8, 4.4, 4.4, '#8a5228', 0, 'v1')), 'Nelke'],
  sternanis: [sh(50, 86, 36) + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => at(p('M0 2C-10 -8 -9 -24 0 -40C9 -24 10 -8 0 2Z', '#8a4a22', 'v2') + el(0, -19, 3.4, 6.4, '#4a2410') + el(0, -19, 2.4, 4.6, '#d99a4a', 0, 'v1'), 50, 50, a)).join('') + el(50, 50, 5, 5, '#6e3818', 0, 'v1'), 'Sternanis'],
  zimtstange: [sh(50, 86, 36) + [[-26, 42, '#a8602c'], [-18, 58, '#b87038'], [-34, 54, '#95501f']].map(([r, y, c]) => g(p(`M10 ${y - 7}H90V${y + 7}H10Z`, c, 'v2') + l(`M12 ${y - 1}H86`, '#6a3414', 1.6) + el(90, y - 3.4, 3, 4, '#6a3414') + el(90, y + 3.4, 3, 4, '#6a3414'), { t: `rotate(${r} 50 50)` })).join(''), 'Zimtstange'],
  safran: [sh(50, 84, 36) + heap((i) => l(['M-13 3Q-3 -6 13 2', 'M-12 -3Q2 6 13 -2', 'M-11 0Q0 4 12 -4'][i % 3], ['#c8281a', '#e0482a', '#a81c10'][i % 3], 2.6) + el(13, -1, 2.6, 1.7, '#f0a02c'), { pts: [...DICHT, ...DICHT.map(([x, y]) => [x + 4, y - 3])], shadow: false }), 'Safranfäden'],
  'bbq-rub': [rub('#a8401c', ['#f2d68a', '#3c2018', '#fff4de']), 'BBQ-Rub', 'BBQ-Rub selbstgemacht', 'Magic Dust selbstgemacht'],
  cajun: [rub('#cc5a24', ['#5f8a3c', '#3c2018', '#f6e2ac']), 'Cajun-Gewürz', 'Cajun-Gewürz selbstgemacht', 'Café de Paris Gewürz', 'Gyros-Gewürz'],
  spg: [rub('#dccfae', ['#3c3430', '#5f554e', '#ffffff']), 'SPG-Rub', 'SPG-Rub selbstgemacht'],
}

const marm = (c, icon) => jar({ content: c, lid: '#e2574f', icon })
export const SUESSES = {
  spekulatius: [sh(50, 88, 36) + [[-12, 38, 42], [12, 60, 58]].map(([r, x, y]) => g(`<rect x="${x - 29}" y="${y - 17}" width="58" height="34" rx="9" fill="#a85f28" filter="url(#v2)"/>` + `<rect x="${x - 23}" y="${y - 11.5}" width="46" height="23" rx="6" fill="#bb7234" filter="url(#v1)"/>` + [-14, 0, 14].map((d) => at(p('M0 -7L2 -2L7 0L2 2L0 7L-2 2L-7 0L-2 -2Z', '#8a4a1c', 'v1'), x + d, y)).join(''), { t: `rotate(${r} ${x} ${y})` })).join(''), 'Spekulatiuskekse', 'Lotus Biscoff Kekse'],
  kokospralinen: [sh(50, 86, 38) + [[32, 44], [68, 46], [50, 66]].map(([x, y]) => { const r = rnd(x); let s = el(x, y, 19, 18, '#f7f3ea', 0, 'weiss'); for (let i = 0; i < 26; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 16; s += at(`<rect x="-4" y="-1" width="8" height="2" rx="1" fill="#fffefb" filter="url(#weiss1)"/>`, (x + Math.cos(a) * d).toFixed(1), (y + Math.sin(a) * d).toFixed(1), Math.round(r() * 180)) } return s }).join(''), 'Raffaello', 'Kokospralinen'],
  kondensmilch: [can({ label: '#f0cf7a', icon: p('M50 14C64 36 74 48 74 62C74 78 62 86 50 86S26 78 26 62C26 48 36 36 50 14Z', '#c9802c', 'v4') }), 'Gekochte gezuckerte Kondensmilch', 'Gezuckerte Kondensmilch'],
  schokolade: [schoko('#4a2416', '#5f3120'), 'Zartbitterschokolade'],
  'schokolade-weiss': [schoko('#efdfb8', '#faf0d4'), 'Weiße Kuvertüre', 'Weiße Schokolade'],
  'schokoraspel-weiss': [grains('#e8d7ac', (i) => p('M-6 1Q0 -5 7 0Q0 0 -6 1Z', ['#fdf5de', '#f6e9c6', '#fffaf0'][i % 3], 'weiss1'), { n: 85 }), 'Weiße Schokoladenraspel', 'Weiße Schokostückchen'],
  erdnussmus: [jar({ content: '#c48a48', lid: '#e2574f', icon: K('erdnuss') }), 'Erdnussmus', 'Erdnussbutter'],
  pflaumenmus: [marm('#3f1c34', G('zwetschgen')), 'Pflaumenmus'],
  aprikosenmarmelade: [marm('#ee9a2c', el(50, 54, 36, 34, '#f4a63c', 0, 'v7') + l('M50 20Q40 50 50 86', '#c8702a', 2.4, 'opacity=".6"') + at(leaf('#5fa83e', { w: 9, h: 28 }), 52, 20, 70)), 'Aprikosenmarmelade'],
  johannisbeergelee: [marm('#c4182c', l('M50 8V84', '#6f9a3c', 3) + [[40, 24], [60, 30], [38, 42], [62, 48], [42, 60], [58, 66], [50, 80]].map(([x, y]) => el(x, y, 11, 11, '#d9202f', 0, 'v2') + hl(x - 4, y - 4, 2.6, 2)).join('')), 'Johannisbeergelee'],
  spekulatiuscreme: [jar({ content: '#b06a30', lid: '#d9362f', icon: el(50, 50, 34, 30, '#b8702f', 0, 'v2') + l('M34 42H66M34 52H66M40 62H60', '#7a4018', 3) }), 'Spekulatiuscreme', 'Lotus Biscoff Creme', 'Nuss-Nougat-Creme'],
  printen: [sh(50, 86, 38) + [[-10, 32], [6, 50], [-4, 68]].map(([r, y]) => g(`<rect x="14" y="${y - 10}" width="72" height="20" rx="4" fill="#8f4c20" filter="url(#rau)"/>` + [28, 44, 60, 74].map((x) => el(x, y, 5, 3, '#f0d8a8', 20, 'v1')).join(''), { t: `rotate(${r} 50 ${y})` })).join(''), 'Printen', 'Lebkuchen'],
  loeffelbiskuits: [sh(50, 86, 38) + [[-16, 30], [-8, 46], [-14, 62], [-6, 76]].map(([r, y]) => g(p(`M18 ${y - 9}C26 ${y - 10} 30 ${y - 6} 50 ${y - 6}S76 ${y - 10} 84 ${y - 9}Q94 ${y} 84 ${y + 9}C76 ${y + 10} 70 ${y + 6} 50 ${y + 6}S26 ${y + 10} 18 ${y + 9}Q6 ${y} 18 ${y - 9}Z`, '#ecc98c', 'v2') + [24, 36, 48, 60, 72].map((x, i) => el(x, y - 2 + (i % 2) * 3, 1.3, 1.3, '#fffaf0')).join(''), { t: `rotate(${r} 50 ${y})` })).join(''), 'Löffelbiskuits'],
  butterkekse: [sh(50, 86, 36) + [[-14, 40, 44], [10, 58, 56]].map(([r, x, y]) => g(`<rect x="${x - 28}" y="${y - 24}" width="56" height="48" rx="4" fill="#e6b765" filter="url(#v2)" stroke="#e6b765" stroke-width="5" stroke-dasharray="5 3.4" stroke-linecap="round"/>` + [-16, -5, 6, 16].map((a) => [-12, 0, 12].map((b) => el(x + a, y + b, 1.3, 1.3, '#9a6a24')).join('')).join(''), { t: `rotate(${r} ${x} ${y})` })).join(''), 'Butterkekse'],
}
