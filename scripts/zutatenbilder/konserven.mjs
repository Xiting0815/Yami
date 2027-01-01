// Konserven, Nüsse, Hülsenfrüchte, Getränke, Saucen, Öl und Essig
import { sh, p, l, el, g, hl, heap, at, leaf, mini, grains, powder, bowl, cream, bottle, jar, can, bag, cup, sachet } from './werkzeug.mjs'
import { GEMUESE } from './gemuese.mjs'
const G = (k) => GEMUESE[k][0]

const bohne = (c, line = '#00000022') => () => p('M-13 -2C-13 -11 -2 -10 3 -8C10 -6 14 0 12 6C9 11 3 7 -2 7C-8 8 -13 5 -13 -2Z', c, 'v2') + l('M-3 5Q1 2 6 6', line, 1.6) + hl(-6, -4, 3, 1.6, -10, 0.55)
const kugel = (c, r = 9, extra = '') => () => el(0, 0, r, r, c, 0, 'v2') + hl(-r * 0.35, -r * 0.4, r * 0.3, r * 0.2, -30, 0.55) + extra
const olive = (c, loch) => () => el(0, 0, 11, 8.5, c, 0, 'v2') + el(8, 0, 2.2, 3.2, loch) + hl(-3, -4, 4, 1.6, -5, 0.5)
const mandel = () => p('M-14 0C-8 -9 6 -9 14 0C6 9 -8 9 -14 0Z', '#b0713a', 'v2') + l('M-9 -1Q0 -4 9 0M-8 3Q0 2 8 3', '#7e4a20', 1, 'opacity=".6"')
const walnuss = () => p('M-13 0C-14 -10 -6 -14 0 -10C6 -14 14 -10 13 0C14 10 6 13 0 10C-6 13 -14 10 -13 0Z', '#c8995a', 'v2') + l('M0 -9V9M-9 -5Q-5 -3 -6 2T-3 7M9 -5Q5 -3 6 2T3 7', '#8a5f2c', 1.5)
const erdnuss = () => p('M-15 0C-15 -8 -6 -8 -1 -5C4 -9 15 -8 15 0S4 9 -1 5C-6 8 -15 8 -15 0Z', '#d9ad68', 'v2') + l('M-10 -3v6M-5 -3v6M4 -4v7M10 -3v6', '#a87a38', 1, 'opacity=".7"')
const kern = (c, line) => () => p('M-10 0C-6 -7 3 -6 11 0C3 6 -6 7 -10 0Z', c, 'v1') + l('M-5 0H6', line, 1, 'opacity=".6"')
const tomHalb = () => p('M-12 -4C-10 -12 12 -12 13 -2C14 8 -10 12 -12 -4Z', '#b02a1e', 'v2') + l('M-6 -4Q0 0 8 -5M-5 3Q2 1 7 4', '#6e140e', 1.3)
const beere = (c) => () => el(0, 0, 9, 9, c, 0, 'v2') + p('M-3 -2L0 -4L3 -2L2 2H-2Z', '#00000033', '') + hl(-4, -4, 2.4, 1.6, -30)
const fisch = (c = '#8fa6b8') => p('M6 50C20 30 50 28 74 46L94 32V70L74 56C50 74 20 70 6 50Z', c, 'v4') + el(20, 47, 2.6, 2.6, '#222') + l('M32 36Q38 50 32 64', '#5a7082', 1.6)
const huhn = p('M20 46C20 30 34 30 42 42C54 46 66 38 80 30C86 52 78 76 52 78C32 78 22 66 20 46Z', '#d98e3c', 'v4') + p('M22 34C18 24 26 20 30 26C34 18 42 24 38 32Z', '#d9362f', 'v1') + p('M20 44L10 48L20 51Z', '#f2b31e', '') + el(28, 42, 2.4, 2.4, '#222')
const rind = p('M26 34C14 30 10 22 12 14C20 22 28 24 34 26H66C72 24 80 22 88 14C90 22 86 30 74 34C76 50 70 60 66 70C64 84 36 84 34 70C30 60 24 50 26 34Z', '#8a4f32', 'v4') + el(50, 72, 17, 12, '#eebfae', 0, 'v2') + el(44, 71, 2.4, 3, '#8a4f4a') + el(56, 71, 2.4, 3, '#8a4f4a') + el(38, 46, 3, 3.6, '#222') + el(62, 46, 3, 3.6, '#222')
const schwein = el(50, 52, 36, 33, '#f0a5a8', 0, 'v4') + p('M20 32L18 12L38 22ZM80 32L82 12L62 22Z', '#e58c92', 'v1') + el(50, 60, 15, 11, '#e58c92', 0, 'v2') + el(45, 60, 2.4, 3.4, '#9a4a54') + el(55, 60, 2.4, 3.4, '#9a4a54') + el(35, 44, 3, 3.6, '#222') + el(65, 44, 3, 3.6, '#222')
const lamm = [[30, 34], [50, 26], [70, 34], [24, 52], [76, 52], [34, 68], [66, 68], [50, 72]].map(([x, y]) => el(x, y, 15, 14, '#f7f2ea', 0, 'weiss1')).join('') + el(50, 52, 17, 21, '#6a5a52', 0, 'v2') + el(43, 48, 2.4, 2.8, '#fff') + el(57, 48, 2.4, 2.8, '#fff')
export const TIER = { fisch: fisch(), huhn, rind, schwein, lamm }
const knochen = p('M22 30C14 22 24 12 32 20C40 12 50 24 42 32L62 62C74 58 82 72 72 78C72 90 56 88 58 76L36 42C24 46 16 38 22 30Z', '#f4ead8', 'v2')
export const KNOCHEN = knochen
const weizen = l('M50 96V40', '#c48a2a', 4) + [[36], [52], [68]].map(([y]) => at(leaf('#e2ad44', { w: 7, h: 24, f: 'v1' }), 50, y + 8, -36) + at(leaf('#e2ad44', { w: 7, h: 24, f: 'v1' }), 50, y + 8, 36)).join('') + at(leaf('#e2ad44', { w: 7, h: 26, f: 'v1' }), 50, 34)
export const WEIZEN = weizen
const traube = (c) => [[34, 34], [50, 32], [66, 34], [42, 48], [58, 48], [50, 62], [34, 50], [66, 50], [42, 64], [58, 64], [50, 78]].map(([x, y]) => el(x, y, 10, 10, c, 0, 'v2')).join('') + l('M50 26V10', '#7a5a2c', 4)
const sonnenbl = [...Array(12)].map((_, i) => at(leaf('#f5b81e', { w: 8, h: 34, f: 'v1' }), 50, 50, i * 30)).join('') + el(50, 50, 17, 17, '#6a3f1c', 0, 'koernig')
const oliven = at(leaf('#5a8f45', { w: 8, h: 40 }), 44, 34, 62) + el(40, 58, 18, 24, '#8a9a34', 20, 'v4') + hl(33, 50, 4, 8, 24)
const sojab = G('zuckerschoten')
const pulverdose = (icon, c) => sachet({ color: c, icon })
const wuerfel = (c, icon) => sh(50, 88, 38) + p('M12 40L50 26L88 40L50 56Z', '#f7e9b0', 'v1') + p('M12 40L50 56V88L12 70Z', c, 'v1') + p('M88 40L50 56V88L88 70Z', c, 'v1') + '<path d="M88 40L50 56V88L88 70Z" fill="#5a1230" opacity=".18"/>' + el(50, 41, 15, 8, '#fffaf0') + mini(icon, 50, 40, 17) + l('M12 40L50 56L88 40M50 56V88', '#ffffff', 1.6, 'opacity=".6"')
const tetra = (c, icon) => sh(50, 94, 28) + p('M24 26L34 8H66L76 26V90Q76 94 72 94H28Q24 94 24 90Z', '#fbfaf7', 'weiss') + `<path d="M24 44H76V80H24Z" fill="${c}"/>` + p('M34 8H66V14H34Z', c, 'v1') + el(50, 62, 15, 15, '#fffaf0') + mini(icon, 50, 62, 23) + `<path d="M24 26H76" stroke="#bbb4be" stroke-width="1.3"/>`
const glasKlein = (c, lid, icon, inner) => jar({ content: c, lid, icon, label: icon ? '#fbf6e6' : '', inner })
const inGlas = (item, pts = [[34, 42], [50, 42], [66, 42], [34, 56], [50, 56], [66, 56], [34, 70], [50, 70], [66, 70], [42, 80], [58, 80]]) => pts.map(([x, y], i) => at(item(i), x, y, i * 53, 0.8)).join('')
const quetsch = (c, cap, icon) => sh(50, 93, 24) + p('M40 22H60C62 30 72 32 72 44V86Q72 93 65 93H35Q28 93 28 86V44C28 32 38 30 40 22Z', c, 'v4') + p('M44 6H56L60 22H40Z', cap, 'v2') + (icon ? el(50, 62, 17, 19, '#fff8ec') + mini(icon, 50, 62, 27) : '') + hl(35, 48, 2.6, 9, 4, 0.45)
const tube = (c, icon) => sh(50, 92, 24) + p('M24 8H76L66 76H34Z', c, 'v4') + `<path d="M23 6H77V13H23Z" fill="#c9ced6" filter="url(#v1)"/>` + p('M38 76H62V90Q62 92 60 92H40Q38 92 38 90Z', '#f4f1f4', 'weiss1') + el(50, 42, 15, 17, '#fff8ec') + mini(icon, 50, 42, 24)
const senfk = p('M0 0', '#000', '') + [[34, 40], [52, 32], [66, 46], [44, 56], [60, 64], [36, 70], [54, 78], [72, 62]].map(([x, y]) => el(x, y, 8, 8, '#d9a928', 0, 'v2')).join('')
const weinglas = (c) => sh(50, 94, 20) + p('M30 8H70C74 34 68 52 52 55V86H64Q68 90 66 93H34Q32 90 36 86H48V55C32 52 26 34 30 8Z', '#dfe9ee', 'weiss1') + p('M30 24H70C71 40 64 51 50 51S29 40 30 24Z', c, 'v2')
const bierglas = (c) => sh(48, 94, 28) + l('M72 40H84Q90 40 90 48V68Q90 76 82 76H72', '#cfdde4', 7) + p('M22 24H74L72 88Q72 94 66 94H30Q24 94 24 88Z', '#dfe9ee', 'weiss1') + p('M26 32H70L68 86Q68 90 64 90H32Q28 90 28 86Z', c, 'v4') + [[28, 26], [40, 20], [53, 22], [66, 24], [34, 32], [48, 32], [62, 32]].map(([x, y]) => el(x, y, 9, 8, '#fffdf6', 0, 'weiss1')).join('') + l('M38 48V80M50 48V80M60 48V80', '#fff', 2.4, 'opacity=".35"')
const honig = jar({ content: '#e89a1c', lid: '#f2c84a', icon: '' , label: '' }) + el(50, 62, 19, 17, '#fff3cf') + [[50, 53], [42, 58], [58, 58], [42, 67], [58, 67], [50, 72], [50, 62.5]].map(([x, y]) => p(`M${x} ${y - 5}l4.4 2.5v5l-4.4 2.5l-4.4 -2.5v-5Z`, '#e89a1c', 'v1')).join('')

export const KONSERVEN = {
  // Hülsenfrüchte, Nüsse, Samen
  kidneybohnen: [heap(bohne('#8a2030')), 'Kidneybohnen'],
  'schwarze-bohnen': [heap(bohne('#33282f', '#ffffff55')), 'Schwarze Bohnen'],
  'weisse-bohnen': [heap(bohne('#f4ead2')), 'Cannellini-Bohnen', 'Weiße Bohnen', 'Weiße Bohnen getrocknet'],
  'borlotti-bohnen': [heap((i, r) => bohne('#d8a78c')() + l('M-7 -2l4 2M1 -4l3 3M4 2l3 1', '#8a2f3c', 1.8)), 'Borlotti-Bohnen'],
  kichererbsen: [heap(() => p('M-9 1C-10 -8 0 -12 4 -8C11 -9 12 2 8 6C2 12 -8 10 -9 1Z', '#e3bd76', 'v2') + l('M4 -8Q1 -4 4 0', '#b08238', 1.2)), 'Kichererbsen', 'Kichererbsen getrocknet'],
  linsen: [grains('#7d6a3c', (i) => el(0, 0, 4.6, 3.4, ['#8c7844', '#a08a52', '#6e5c32'][i % 3], 0, 'v1'), { n: 90 }), 'Tellerlinsen'],
  schaelerbsen: [grains('#d9ac34', (i) => p('M-4.5 1A4.5 4.5 0 0 1 4.5 1Q0 4 -4.5 1Z', ['#eec64e', '#f4d468', '#dcae34'][i % 3], 'v1'), { n: 90 }), 'Schälerbsen gelb'],
  haselnuss: [heap(() => p('M0 -12C7 -10 12 -4 11 4C10 10 5 12 0 12S-10 10 -11 4C-12 -4 -7 -10 0 -12Z', '#a9652c', 'v2') + p('M-10 6Q0 1 10 6Q7 12 0 12T-10 6Z', '#dcb882', 'v1') + hl(-4, -3, 2, 4), { rot: 120 }), 'Haselnusskerne'],
  mandeln: [heap(mandel), 'Mandeln'],
  walnuss: [heap(walnuss), 'Walnusskerne'],
  erdnuss: [heap(erdnuss), 'Erdnüsse geröstet'],
  pistazien: [heap(() => p('M-13 0C-9 -10 6 -10 13 0C6 10 -9 10 -13 0Z', '#e5cfa0', 'v2') + p('M-7 0C-3 -5 7 -5 12 0C7 4 -3 4 -7 0Z', '#8fae4a', 'v1')), 'Pistazien'],
  pinienkerne: [heap(() => p('M-12 0C-9 -6 4 -6 12 -2C13 0 13 1 12 2C4 6 -9 6 -12 0Z', '#f2dfb4', 'v2'), { pts: [[50, 38], [40, 48], [60, 48], [30, 58], [50, 58], [70, 58], [22, 69], [42, 69], [60, 69], [80, 69], [32, 79], [52, 79], [70, 79]] }), 'Pinienkerne'],
  kuerbiskerne: [heap(kern('#5f7a3c', '#33481c'), { scale: 1.25, pts: [[50, 38], [40, 48], [60, 48], [30, 58], [50, 58], [70, 58], [22, 69], [42, 69], [60, 69], [80, 69], [32, 79], [52, 79], [70, 79]] }), 'Kürbiskerne'],
  sonnenblumenkerne: [heap(kern('#cfc6b4', '#7c7466'), { scale: 1.2, pts: [[50, 38], [40, 48], [60, 48], [30, 58], [50, 58], [70, 58], [22, 69], [42, 69], [60, 69], [80, 69], [32, 79], [52, 79], [70, 79]] }), 'Sonnenblumenkerne'],
  chiasamen: [grains('#5c5660', (i) => el(0, 0, 3, 2, ['#3c3840', '#8a848e', '#b9b3bb', '#4c4650'][i % 4], 0, 'v1'), { n: 130 }), 'Chiasamen', 'Mohn'],
  leinsamen: [grains('#9a6232', (i) => p('M-4 0Q0 -4 5 0Q0 4 -4 0Z', ['#a86c38', '#c08a50', '#7c4a22'][i % 3], 'v1'), { n: 110 }), 'Leinsamen geschrotet'],
  cashew: [heap(() => p('M-14 -4C-12 -14 8 -15 13 -3C16 6 8 13 3 9C0 6 5 1 1 -2C-3 -4 -6 4 -11 3C-14 2 -15 -1 -14 -4Z', '#ecd3a0', 'v2')), 'Ungesalzene Cashewkerne', 'Cashewkerne'],
  sesam: [grains('#e9d6a8', (i) => p('M-4 0C-2 -3.4 3 -3 5 0C3 3 -2 3.4 -4 0Z', ['#f6e9c8', '#efdcae', '#fdf5de'][i % 3], 'v1'), { n: 110 }), 'Sesam'],
  // Gemüse und Obst aus Glas und Dose
  'mais-dose': [can({ label: '#4c9a4a', icon: G('mais') }), 'Mais'],
  rahmmais: [can({ label: '#eec65a', icon: G('mais') }), 'Rahmmais'],
  'tomaten-dose': [can({ label: '#d9382f', icon: G('tomate') }), 'Gehackte Tomaten', 'Geschälte Tomaten'],
  passata: [jar({ content: '#cf2f22', lid: '#f4f1f4', icon: G('tomate') }), 'Passierte Tomaten', 'Tomatensoße mit Kräutern'],
  tomatenmark: [tube('#d9382f', G('tomate')), 'Tomatenmark'],
  'tomaten-getrocknet': [glasKlein('#d9a03a', '#3b3a36', '', inGlas(tomHalb)), 'Getrocknete Tomaten in Öl'],
  apfelmus: [jar({ content: '#ecd08a', lid: '#7fb83a', icon: G('apfel-gruen') }), 'Apfelmus'],
  bambus: [can({ label: '#7fae6a', icon: heap(() => p('M-15 -5H15V5H-15Z', '#f0dfa0', 'v1'), { shadow: false }) }), 'Bambussprossen'],
  cornedbeef: [sh(50, 86, 38) + p('M14 26H86L90 78Q50 88 10 78Z', '#b23a36', 'v4') + p('M14 26Q50 16 86 26Q50 36 14 26Z', '#d5dae1', 'weiss1') + el(50, 56, 17, 17, '#fffaf0') + mini(rind, 50, 56, 27), 'Corned Beef'],
  fruehstuecksfleisch: [sh(50, 86, 38) + p('M14 26H86L90 78Q50 88 10 78Z', '#3f6fb0', 'v4') + p('M14 26Q50 16 86 26Q50 36 14 26Z', '#d5dae1', 'weiss1') + el(50, 56, 17, 17, '#fffaf0') + mini(schwein, 50, 56, 27), 'Frühstücksfleisch'],
  gewuerzgurke: [glasKlein('#c3cf7c', '#4c9a4a', '', [[34, 58], [49, 62], [64, 58]].map(([x, y], i) => at(el(0, 0, 8, 22, '#6f9638', 0, 'v2') + [[-3, -10], [3, -3], [-2, 6], [3, 13]].map(([a, b]) => el(a, b, 1.2, 1.2, '#45681e')).join(''), x, y, [-4, 3, 7][i])).join('')), 'Gewürzgurke'],
  kapern: [glasKlein('#b9c47c', '#4c9a4a', '', inGlas(() => el(0, 0, 7.5, 6.6, '#5f7a34', 0, 'v2') + l('M-3 -3Q0 0 3 -4', '#3c5220', 1))), 'Kapern'],
  'gruener-pfeffer': [glasKlein('#c7cf9a', '#3b3a36', '', inGlas(() => el(0, 0, 6, 6, '#7d9448', 0, 'v2'))), 'Pfeffer grün eingelegt'],
  'jalapenos-glas': [glasKlein('#cfd98a', '#3b3a36', '', inGlas(() => el(0, 0, 9, 8, '#5d9a34', 0, 'v1') + el(0, 0, 6, 5, '#d3e29a') + el(-2, 0, 1.3, 1.8, '#f8f4dc') + el(2, 0, 1.3, 1.8, '#f8f4dc'))), 'Jalapeños eingelegt'],
  'rote-zwiebeln-glas': [glasKlein('#e3568c', '#3b3a36', '', inGlas(() => l('M-9 3A9 7 0 0 1 9 3', '#f8c6dc', 3) + l('M-5 5A5 4 0 0 1 5 5', '#b92a68', 2))), 'Rote Zwiebeln eingelegt', 'Rote Zwiebeln eingelegt selbstgemacht'],
  sauerkraut: [can({ label: '#8fb04a', icon: G('weisskohl') }), 'Sauerkraut'],
  apfelrotkohl: [jar({ content: '#8a2c66', lid: '#e2574f', icon: G('rotkohl') }), 'Apfelrotkohl'],
  'oliven-schwarz': [heap(olive('#3a2c38', '#1a1018')), 'Oliven schwarz'],
  'oliven-gruen': [heap(olive('#94a23c', '#c8422e')), 'Oliven grün'],
  pfirsich: [sh(50, 86, 38) + [[32, 46, -10], [68, 48, 12], [50, 64, 0]].map(([x, y, r]) => at(el(0, 0, 22, 18, '#f6a832', 0, 'v4') + el(0, -2, 15, 11, '#f9c15c', 0, 'v1') + el(0, -2, 8, 6, '#c8622a', 0, 'v1'), x, y, r)).join(''), 'Pfirsichhälften'],
  preiselbeeren: [jar({ content: '#a81a2e', lid: '#e2574f', icon: heap(beere('#c0202e'), { shadow: false }) }), 'Preiselbeeren'],
  sauerkirschen: [sh(50, 88, 34) + l('M32 56C36 36 48 20 62 12M68 58C70 40 68 24 62 12', '#5f8a3c', 3.4) + el(32, 68, 19, 18, '#a3152c', 0, 'v4') + el(68, 70, 19, 18, '#b81c34', 0, 'v4') + hl(25, 60, 4, 6) + hl(61, 62, 4, 6) + at(leaf('#5fa83e', { w: 9, h: 28 }), 62, 13, 78), 'Sauerkirschen'],
  backpflaumen: [heap(() => p('M-13 0C-14 -10 -2 -11 4 -9C13 -8 15 2 10 8C2 12 -12 10 -13 0Z', '#3c2438', 'v2') + l('M-7 -3Q0 1 7 -4M-6 4Q1 3 7 4', '#1c0d1a', 1.4) + hl(-5, -5, 3, 1.5, -10, 0.35)), 'Backpflaumen'],
  quittenpaste: [sh(50, 84, 38) + p('M12 44L50 32L88 44L50 58Z', '#dc6a2c', 'v1') + p('M12 44L50 58V84L12 68Z', '#c4501e', 'v1') + p('M88 44L50 58V84L88 68Z', '#a83f18', 'v1') + l('M12 44L50 58L88 44', '#f3a26a', 1.6), 'Quittenpaste'],
  knoedel: [sh(50, 86, 38) + [[32, 48], [68, 48], [50, 64]].map(([x, y]) => el(x, y, 22, 20, '#f1e1ae', 0, 'v7') + hl(x - 8, y - 8, 6, 3, -25, 0.5)).join('') + [[30, 40], [66, 42], [48, 56], [56, 62], [42, 66]].map(([x, y], i) => l(`M${x} ${y}l3 ${i % 2 ? 2 : -2}`, '#5a9a3c', 2)).join(''), 'Kartoffelknödel halb und halb', 'Kartoffelklöße fertig'],
  roestzwiebeln: [heap((i) => l(['M-11 4C-9 -8 8 -9 11 3', 'M-9 0C-4 -9 6 6 10 -4', 'M-8 5C-9 -6 7 -8 8 2C7 7 0 8 -2 3'][i % 3], ['#b8702a', '#d0913e', '#95541c'][i % 3], 4.6, 'filter="url(#v1)"'), { pts: [[50, 36], [38, 46], [62, 46], [28, 57], [50, 56], [72, 57], [20, 68], [40, 68], [60, 68], [80, 68], [30, 78], [50, 78], [70, 78]] }), 'Röstzwiebeln'],
  sardellenfilet: [sh(50, 84, 40) + p('M6 34Q6 26 14 26H86Q94 26 94 34V74Q94 82 86 82H14Q6 82 6 74Z', '#c9ced6', 'v2') + p('M13 36Q13 33 16 33H84Q87 33 87 36V72Q87 75 84 75H16Q13 75 13 72Z', '#d9a23c', 'v1') + [40, 49, 58, 67].map((y) => p(`M18 ${y}C36 ${y - 5} 64 ${y - 4} 82 ${y}C64 ${y + 5} 36 ${y + 4} 18 ${y}Z`, '#9a5a44', 'v1') + l(`M24 ${y}H76`, '#dfb9a6', 1)).join(''), 'Sardellenfilet'],
  thunfisch: [sh(50, 84, 38) + p('M10 44V70C10 80 30 86 50 86S90 80 90 70V44Z', '#3f7fc0', 'v4') + el(50, 44, 40, 15, '#d5dae1', 0, 'weiss1') + el(50, 44, 33, 11, '#c89a84', 0, 'koernig') + mini(fisch('#eef4fa'), 50, 70, 26), 'Thunfisch in Olivenöl'],
  steinpilze: [heap((i) => p('M-4 11C-3 4 -5 0 -12 -1C-13 -10 -5 -12 0 -12S13 -10 12 -1C5 0 3 4 4 11Z', ['#d9bd8a', '#c9a468'][i % 2], 'v2') + l('M-9 -4Q0 -8 9 -4', '#8a5f2c', 1.8)), 'Steinpilze getrocknet'],
  muerr: [heap((i) => p('M-13 2C-16 -8 -4 -14 2 -9C10 -14 17 -4 12 4C8 12 -2 6 -5 10C-10 11 -12 8 -13 2Z', ['#4a3530', '#5f463e', '#382622'][i % 3], 'v2')), 'Mu-Err-Pilze getrocknet'],
  nori: [sh(50, 86, 38) + [[-10, '#1f3a2c'], [-2, '#284a38'], [7, '#1c3628']].map(([r, c]) => g(p('M22 20H80V80H22Z', c, 'koernig'), { t: `rotate(${r} 50 50)` })).join(''), 'Nori'],
  tintenfischtinte: [sachet({ color: '#3b3a46', icon: el(50, 52, 20, 24, '#1f1e28', 0, 'v2') }), 'Tintenfischtinte'],
  // Getränke
  bier: [bierglas('#f0b02c'), 'Bier hell'],
  dunkelbier: [bierglas('#6a3518'), 'Dunkelbier'],
  rotwein: [bottle({ form: 'wein', body: '#4a1a2c', cap: '#8a2038', icon: traube('#7a2248') }), 'Rotwein'],
  weisswein: [bottle({ form: 'wein', body: '#a9b25a', cap: '#d9b84a', icon: traube('#b9c85a') }), 'Weißwein'],
  portwein: [bottle({ form: 'wein', body: '#5a1420', cap: '#2e2b30', label: '#f2dca8', icon: weinglas('#8a1c2c') }), 'Portwein'],
  sherry: [bottle({ form: 'wein', body: '#d8b45a', cap: '#2e2b30', label: '#fbf6e6', icon: weinglas('#e0b04c') }), 'Sherry fino', 'Marsala'],
  'sherry-px': [bottle({ form: 'wein', body: '#3a1c14', cap: '#d9b84a', label: '#f2dca8', icon: weinglas('#5a2c18') }), 'Sherry Pedro Ximénez'],
  weinbrand: [bottle({ form: 'klein', body: '#b8622a', cap: '#3b3a36', label: '#f2dca8', icon: traube('#a8562a') }), 'Weinbrand', 'Metaxa'],
  amaretto: [bottle({ form: 'klein', body: '#a8521c', cap: '#2e2b30', label: '#f2dca8', icon: heap(mandel, { shadow: false }) }), 'Amaretto'],
  wodka: [bottle({ body: '#dbe8ef', cap: '#c9ced6', label: '#4f7fc4' }), 'Wodka'],
  sake: [bottle({ form: 'klein', body: '#8fb4a4', cap: '#f4f1f4', icon: el(50, 50, 24, 24, '#d9362f', 0, 'v2') }), 'Sake', 'Shaoxing-Reiswein', 'Mirin'],
  apfelsaft: [bottle({ form: 'klein', body: '#e3a63a', cap: '#4c9a4a', icon: G('apfel') }), 'Apfelsaft'],
  cidre: [bottle({ form: 'wein', body: '#5f7a3c', cap: '#d9b84a', icon: G('apfel') }), 'Cidre'],
  sprudelwasser: [bottle({ form: 'bier', body: '#b9dcec', cap: '#3f7fc0', icon: p('M50 14C64 36 74 48 74 62C74 78 62 86 50 86S26 78 26 62C26 48 36 36 50 14Z', '#4f9fd8', 'v4') }), 'Sprudelwasser'],
  kaffee: [sh(50, 86, 38) + heap(() => el(0, 0, 12, 9, '#5f3520', 0, 'v2') + l('M-10 1Q-3 -4 1 0T10 -1', '#2e160a', 1.8), { shadow: false }), 'Kaffee gemahlen'],
}

const sauce = (body, icon, o = {}) => bottle({ form: 'bier', body, icon, ...o })
const dip = (c, swirl, top) => cream(c, swirl, top)
const punkte = (c) => [[32, 49], [44, 42], [56, 50], [66, 46], [38, 56], [52, 58], [72, 53], [26, 54]].map(([x, y], i) => el(x, y, 1.9, 1.3, c, i * 40)).join('')
const paste = (c, icon, lid = '#3b3a36') => jar({ content: c, lid, icon })
const broth = (c, icon) => tetra(c, icon)
const fond = (c, icon) => jar({ content: c, lid: '#d9b84a', icon })

export const SAUCEN = {
  austernsauce: [sauce('#3c2418', fisch('#8fa6b8') && p('M14 60C14 34 40 16 66 20C88 26 90 54 76 70C58 86 16 84 14 60Z', '#b9aeb6', 'v4') + p('M24 60C26 42 44 30 64 34C78 38 78 54 68 64C54 74 26 74 24 60Z', '#f0e8ea', 'v2') + el(54, 54, 8, 8, '#fffdfb', 0, 'weiss1'), { cap: '#d9362f' }), 'Austernsauce'],
  'currypaste-gruen': [paste('#7fa03c', G('jalapeno')), 'Currypaste grün'],
  'currypaste-rot': [paste('#c8381e', G('chili')), 'Currypaste rot'],
  'currypaste-gelb': [paste('#e0a524', G('ingwer')), 'Gelbe Currypaste'],
  'currypaste-massaman': [paste('#9a5224', G('chili')), 'Currypaste Massaman'],
  fischsauce: [sauce('#b8692a', fisch(), { cap: '#d9362f' }), 'Fischsauce'],
  garnelenpaste: [paste('#9a5a62', p('M78 30C60 10 24 20 20 48C18 74 46 88 64 78C52 74 42 64 46 50C50 38 64 38 78 30Z', '#f08a62', 'v4')), 'Garnelenpaste', 'Shacha-Sauce'],
  gochujang: [sh(50, 88, 38) + p('M12 34H88V80Q88 88 80 88H20Q12 88 12 80Z', '#c4281e', 'v4') + `<rect x="8" y="22" width="84" height="15" rx="5" fill="#e2392c" filter="url(#v2)"/>` + el(50, 62, 18, 18, '#fff8ec') + mini(G('chili'), 50, 62, 27), 'Gochujang'],
  sojasauce: [sauce('#2e1a14', sojab, { cap: '#d9362f' }), 'Sojasauce', 'Dunkle Sojasauce', 'Kecap Manis'],
  'sojasauce-hell': [sauce('#8a4a24', sojab, { cap: '#4c9a4a' }), 'Helle Sojasauce'],
  hoisin: [paste('#4a1e18', G('zwetschgen')), 'Hoisinsoße', 'Teriyaki Sauce'],
  sambal: [paste('#d0281a', G('chili'), '#4c9a4a'), 'Sambal Oelek', 'Chipotle in Adobo', 'Crispy Chiliöl', 'Chiliöl'],
  chilisauce: [sauce('#e2482a', G('chili'), { cap: '#4c9a4a' }), 'Hot Sauce', 'Sriracha', 'Süsse Chilisauce'],
  'suess-sauer': [sauce('#ea7a2c', G('ananas'), { cap: '#f4f1f4' }), 'Süß-Sauer-Soße'],
  miso: [sh(50, 88, 36) + p('M14 34H86L82 82Q81 88 75 88H25Q19 88 18 82Z', '#f6efe2', 'weiss') + `<rect x="10" y="22" width="80" height="14" rx="5" fill="#b9763a" filter="url(#v2)"/>` + el(50, 61, 20, 18, '#c8863c', 0, 'v2') + l('M38 60Q46 52 52 60T64 58', '#8f5a20', 3, 'opacity=".6"'), 'Miso Paste'],
  dashi: [sachet({ color: '#4f7fa8', icon: fisch() }), 'Dashi-Pulver'],
  tamarinde: [paste('#5f3418', heap(() => p('M-13 0C-10 -8 -4 -4 0 -6C4 -9 12 -6 13 0C10 8 4 3 0 5C-4 8 -11 6 -13 0Z', '#8a5428', 'v2'), { shadow: false })), 'Tamarindenpaste', 'Mango Chutney'],
  kokosmilch: [can({ label: '#4fa08c', icon: el(50, 50, 40, 40, '#6a4226', 0, 'koernig') + el(54, 48, 30, 30, '#fdfcf8', 0, 'weiss1') + el(56, 48, 20, 20, '#e6e3de') }), 'Kokosmilch'],
  knoblauchpaste: [paste('#e8d9a8', G('knoblauch')), 'Knoblauchpaste'],
  ingwerpaste: [paste('#dcb566', G('ingwer')), 'Ingwerpaste'],
  pesto: [paste('#5f8f34', G('basilikum'), '#d9b84a'), 'Pesto Genovese'],
  meerrettich: [paste('#f3efdf', G('rettich'), '#4c9a4a'), 'Meerrettich gerieben'],
  ketchup: [quetsch('#d3261d', '#f4f1f4', G('tomate')), 'Tomatenketchup'],
  mayonnaise: [quetsch('#f6ecc2', '#3f7fc0', KE()), 'Mayonnaise'],
  'bbq-sauce': [quetsch('#6e2418', '#3b3a36', p('M50 8C58 26 80 40 78 64C76 82 64 92 50 92S24 82 22 64C22 50 32 46 34 32C42 38 48 24 50 8Z', '#f2701e', 'v4') + p('M50 46C54 56 64 62 62 74C60 84 56 88 50 88S40 84 38 74C38 64 48 58 50 46Z', '#fbd04a', 'v2')), 'BBQ-Sauce', 'BBQ-Sauce selbstgemacht'],
  'carolina-sauce': [sauce('#d98a2c', G('chili'), { cap: '#3b3a36' }), 'Carolina-Vinegar-Sauce', 'Carolina-Vinegar-Sauce selbstgemacht'],
  worcestersauce: [sauce('#3a2018', '', { label: '#e9893a', cap: '#3b3a36', band: '#fbf6e6' }), 'Worcestersauce'],
  'senf-mittel': [tube('#eab62a', senfk), 'Senf mittelscharf'],
  'senf-koernig': [paste('#c79a34', senfk, '#d9b84a'), 'Senf grobkörnig'],
  'senf-suess': [paste('#a8742c', senfk, '#4f7fc4'), 'Senf süß'],
  'honig-senf': [dip('#e8b23c', '#a87414', punkte('#8f5f14')), 'Honig-Senf-Sauce', 'Carolina-Gold-Sauce selbstgemacht'],
  'chili-honig': [dip('#e8952a', '#a85410', punkte('#c4281e')), 'Chili-Honig', 'Chili-Honig selbstgemacht'],
  'weisse-sauce': [dip('#fbf5e6', '#cdbf9a', punkte('#4f453c')), 'Alabama White Sauce', 'Alabama White Sauce selbstgemacht'],
  ranch: [dip('#fbf7ea', '#cdc39a', punkte('#4f9a3a')), 'Ranch-Dressing', 'Ranch-Dressing selbstgemacht'],
  burgersauce: [dip('#f3b184', '#c8743e', punkte('#6f9638')), 'Burgersauce', 'Burgersauce selbstgemacht'],
  'chipotle-mayo': [dip('#ee9a62', '#b8521e', punkte('#8a2a12')), 'Chipotle-Mayo', 'Chipotle-Mayo selbstgemacht'],
  alioli: [dip('#fbf1cc', '#d0b872', mini(G('knoblauch'), 70, 40, 30)), 'Alioli', 'Alioli selbstgemacht', 'Allioli (Mörser) selbstgemacht'],
  'salsa-rot': [dip('#d4442a', '#8a1c10', punkte('#f2c06a')), 'Salsa brava', 'Salsa brava selbstgemacht', 'Mojo rojo', 'Mojo rojo selbstgemacht'],
  romesco: [dip('#d9703a', '#933c14', punkte('#f6dcae')), 'Romesco', 'Romesco selbstgemacht'],
  'mojo-verde': [dip('#6fa03c', '#3c661a', punkte('#d5e8a4')), 'Mojo verde', 'Mojo verde selbstgemacht'],
  fischfond: [fond('#e0c07a', fisch()), 'Fischfond'],
  kalbsfond: [fond('#9a5a2c', knochen), 'Kalbsfond', 'Kalbsfond selbstgemacht'],
  rinderfond: [fond('#6e3418', rind), 'Rinderfond', 'Rinderfond selbstgemacht'],
  lammfond: [fond('#84502a', lamm), 'Lammfond', 'Lammfond selbstgemacht'],
  gemuesebruehe: [broth('#5fa84a', G('moehre')), 'Gemüsebrühe', 'Gemüsebrühe flüssig'],
  huehnerbruehe: [broth('#eebc3c', huhn), 'Hühnerbrühe', 'Hühnerbrühe flüssig'],
  rinderbruehe: [broth('#b2402e', rind), 'Rinderbrühe', 'Rinderbrühe flüssig'],
  'gemuesebruehe-pulver': [pulverdose(G('moehre'), '#5fa84a'), 'Gemüsebrühe Pulver'],
  'huehnerbruehe-pulver': [pulverdose(huhn, '#eebc3c'), 'Hühnerbrühe Pulver'],
  'rinderbruehe-pulver': [pulverdose(rind, '#b2402e'), 'Rinderbrühe Pulver'],
  'gemuesebruehe-wuerfel': [wuerfel('#5fa84a', G('moehre')), 'Gemüsebrühe Würfel'],
  'huehnerbruehe-wuerfel': [wuerfel('#eebc3c', huhn), 'Hühnerbrühe Würfel'],
  'rinderbruehe-wuerfel': [wuerfel('#b2402e', rind), 'Rinderbrühe Würfel'],
  // Öl, Essig, Süße
  olivenoel: [bottle({ body: '#b9ae2c', icon: oliven }), 'Olivenöl'],
  sonnenblumenoel: [bottle({ body: '#f0c53c', cap: '#e2574f', icon: sonnenbl }), 'Sonnenblumenöl', 'Rapsöl'],
  frittieroel: [bottle({ form: 'klein', body: '#eeb52c', cap: '#f4f1f4', icon: sonnenbl, label: '#fff3cf' }), 'Frittieröl'],
  sesamoel: [bottle({ body: '#a8601e', cap: '#d9362f', icon: heap(() => p('M-12 0C-6 -9 8 -8 13 0C8 8 -6 9 -12 0Z', '#eed9a2', 'v2'), { shadow: false }) }), 'Sesamöl'],
  kuerbiskernoel: [bottle({ body: '#2f3a1c', icon: G('kuerbis') }), 'Kürbiskernöl'],
  leinoel: [bottle({ body: '#d9951e', icon: [0, 72, 144, 216, 288].map((a) => at(leaf('#5f86d8', { w: 13, h: 38 }), 50, 52, a)).join('') + el(50, 52, 7, 7, '#f5d04a', 0, 'v1') }), 'Leinöl'],
  apfelessig: [bottle({ form: 'bier', body: '#d99a3a', cap: '#7fb83a', icon: G('apfel') }), 'Apfelessig'],
  balsamico: [bottle({ form: 'klein', body: '#2c1614', cap: '#d9b84a', icon: traube('#4a1c34') }), 'Balsamico-Essig', 'Sherryessig'],
  rotweinessig: [bottle({ form: 'bier', body: '#8f2236', cap: '#3b3a36', icon: traube('#7a2248') }), 'Rotweinessig'],
  weissweinessig: [bottle({ form: 'bier', body: '#e6dc9a', cap: '#3b3a36', icon: traube('#b9c85a') }), 'Weißweinessig'],
  reisessig: [bottle({ form: 'bier', body: '#eee6c4', cap: '#d9362f', icon: bowl(el(50, 48, 36, 20, '#fdfcf8', 0, 'weiss1'), '#c8382e') }), 'Reisessig'],
  kokosoel: [jar({ content: '#f8f5ea', lid: '#4fa08c', icon: el(50, 50, 40, 40, '#6a4226', 0, 'koernig') + el(54, 48, 30, 30, '#fdfcf8', 0, 'weiss1') + el(56, 48, 20, 20, '#e6e3de') }), 'Kokosöl'],
  honig: [honig, 'Honig'],
  ahornsirup: [bottle({ form: 'klein', body: '#9a4a14', cap: '#d9362f', icon: p('M50 6L58 24L70 18L68 38L90 34L82 50L92 58L66 70L68 78L52 74V94H48V74L32 78L34 70L8 58L18 50L10 34L32 38L30 18L42 24Z', '#d9402a', 'v2') }), 'Ahornsirup', 'Zuckerrübensirup', 'Agavendicksaft'],
}
function KE() { return p('M50 12C68 12 82 44 82 60C82 80 68 90 50 90S18 80 18 60C18 44 32 12 50 12Z', '#fdfaf2', 'weiss') + el(50, 60, 17, 17, '#f5b324', 0, 'v2') }
export const EI_HALB = KE()
