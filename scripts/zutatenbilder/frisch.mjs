// Milchprodukte, Fleisch, Wurst, Fisch, Tiefkühl, fertige Gerichte
import { sh, p, l, el, g, hl, heap, at, leaf, mini, bowl, cream, bottle, jar, cup, bag, vac, grains, rnd } from './werkzeug.mjs'
import { GEMUESE } from './gemuese.mjs'
import { EI_HALB, KNOCHEN, KONSERVEN, TIER } from './konserven.mjs'
import { NUDELN } from './trocken.mjs'
const G = (k) => GEMUESE[k][0]

// ── Milch, Käse, Ei ──
const EI_SCHALE = p('M12 46L24 56L34 44L46 56L58 44L70 56L88 44C90 74 72 90 50 90S10 74 12 46Z', '#df9f6e', 'v4')
const ei = (x, y, rx, ry, r) => at(el(0, 0, rx, ry, '#df9f6e', 0, 'v7') + hl(-rx * 0.35, -ry * 0.4, rx * 0.2, ry * 0.25, 20), x, y, r)
const keil = (oben, seite, rinde, extra = '') => `${sh(51, 85, 38)}<path fill="${oben}" d="M8 50L70 20C82 24 91 34 92 46Z"/><path fill="${seite}" d="M8 50L92 46V74L8 84Z"/><path d="M8 50L92 46" stroke="#fff" stroke-width="1.6" opacity=".55"/><path d="M70 20C82 24 91 34 92 46V74" fill="none" stroke="${rinde}" stroke-width="3.4" stroke-linejoin="round"/>${extra}`
const loecher = '<g fill="#cf8f1f"><ellipse cx="28" cy="66" rx="7.5" ry="7"/><ellipse cx="55" cy="59" rx="5" ry="4.6"/><ellipse cx="73" cy="67" rx="8" ry="7"/><ellipse cx="48" cy="75" rx="3.5" ry="3"/><ellipse cx="64" cy="36" rx="8" ry="3.6"/><ellipse cx="42" cy="42" rx="4" ry="1.8"/></g><g fill="#e9ad33"><ellipse cx="29.5" cy="68" rx="6" ry="5"/><ellipse cx="56" cy="60.3" rx="4" ry="3.3"/><ellipse cx="74.5" cy="69" rx="6.4" ry="5"/><ellipse cx="65" cy="37" rx="6.5" ry="2.4"/></g>'
const quader = (o, s1, s2, extra = '') => sh(50, 88, 38) + p('M10 42L48 26L90 42L52 60Z', o, 'v1') + p('M10 42L52 60V86L10 66Z', s1, 'v1') + p('M90 42L52 60V86L90 66Z', s2, 'v1') + extra
const gerieben = (cs) => heap((i) => [[-4, -4, 20], [3, 0, -30], [-2, 5, 70]].map(([x, y, r], k) => at(`<rect x="-11" y="-2" width="22" height="4" rx="2" fill="${cs[(i + k) % cs.length]}" filter="url(#v1)"/>`, x, y, r)).join(''), { pts: [[50, 40], [40, 48], [60, 48], [30, 57], [50, 57], [70, 57], [22, 67], [40, 67], [60, 67], [78, 67], [30, 76], [50, 76], [70, 76]] })
const kugelkaese = (c, oben) => sh(50, 86, 38) + el(50, 52, 38, 33, c, 0, 'weiss') + oben
const tropfen = p('M50 10C58 28 76 34 72 48C86 56 82 76 50 78S14 56 28 48C24 34 44 28 50 10Z', '#fffdf6', 'weiss1')
const kuh = p('M20 30C34 18 66 18 80 30C78 50 72 78 50 82C28 78 22 50 20 30Z', '#fdfcfa', 'weiss1') + p('M22 32C30 24 42 26 42 38C42 50 30 54 26 48Z', '#3c3840', 'v1') + el(50, 70, 16, 11, '#f0b0b0', 0, 'v1') + el(44, 70, 2.2, 3, '#8a4a54') + el(56, 70, 2.2, 3, '#8a4a54') + el(37, 46, 3, 3.6, '#fff') + el(37, 46, 2, 2.6, '#222') + el(63, 46, 3, 3.6, '#222')
const milch = (deckel, c = '#fdfcf8') => `${sh(51, 92, 24)}<path d="M38 12H62V25C62 33 73 37 73 49V86Q73 93 66 93H34Q27 93 27 86V49C27 37 38 33 38 25Z" fill="#dfe9ee" opacity=".9"/>${p('M39 32H61C64 38 70 42 70 50V85Q70 90 65 90H35Q30 90 30 85V50C30 42 36 38 39 32Z', c, 'weiss')}<path d="M34 50C34 44 39 40 41 34V84H34Z" fill="#fff" opacity=".8"/><rect x="36" y="5" width="28" height="10" rx="3.5" fill="${deckel}" filter="url(#v2)"/><path d="M38 12H62V25C62 33 73 37 73 49V86Q73 93 66 93H34Q27 93 27 86V49C27 37 38 33 38 25Z" fill="none" stroke="#a9bcc6" stroke-width="1.2" opacity=".8"/>`
const teigrolle = (c) => sh(50, 86, 38) + p('M12 52L70 38Q90 40 90 56V66L30 84Q12 82 12 66Z', c, 'v4') + el(21, 67, 12, 16, c, -8, 'v2') + l('M21 56C12 58 12 78 22 78S31 62 22 62S17 72 22 71', '#a8824a', 1.7, 'opacity=".75"')
const teigtasche = (c, fuell) => () => `<path d="M-13 -11H13V11H-13Z" fill="${c}" filter="url(#v2)" stroke="${c}" stroke-width="4" stroke-dasharray="3 2.2" stroke-linecap="round"/>` + el(0, 0, 8, 6.4, fuell, 0, 'v2')
const salat = (stuecke, farbe = '#f4f1f4') => bowl(p('M12 54C20 36 36 30 50 29C66 30 80 38 88 54C80 64 20 64 12 54Z', stuecke[2] ?? '#f0e2b0', 'v2') + [[30, 46], [42, 38], [55, 37], [68, 44], [24, 54], [38, 52], [51, 48], [63, 53], [77, 53], [46, 59], [58, 60], [33, 59]].map(([x, y], i) => at(stuecke[0][i % stuecke[0].length], x, y, i * 61 % 360, stuecke[1] ?? 0.62)).join(''), farbe)
const S = { // Salat-Stücke
  fusilli: [-10, -5, 0, 5, 10].map((x) => el(x, 0, 3.4, 7, '#f3cf70', 32, 'v1')).join(''), penne: p('M-16 -6H10L17 6H-9Z', '#f3cf70', 'v2'), tom: el(0, 0, 9, 9, '#dd3a28', 0, 'v2') + el(0, 0, 5, 5, '#f07a5a'), gurke: el(0, 0, 10, 10, '#4d8a3f', 0, 'v1') + el(0, 0, 8, 8, '#d7ecb0', 0, 'v1'), oliv: el(0, 0, 9, 7, '#3a2c38', 0, 'v2'), feta: `<rect x="-8" y="-7" width="16" height="14" rx="2" fill="#fffdf6" filter="url(#weiss1)"/>`, erbse: el(0, 0, 7, 7, '#6fb544', 0, 'v2'), kart: p('M-14 -6Q0 -13 14 -5Q15 6 4 9Q-12 9 -14 -6Z', '#f0d37c', 'v2'), kraut: l('M-10 -4Q0 4 10 -3', '#4f9a3a', 3.4), karotte: `<rect x="-6" y="-6" width="12" height="12" rx="2" fill="#f4812a" filter="url(#v1)"/>`, mais: el(0, 0, 6, 5, '#f8cf3c', 0, 'v1'), pap: p('M-10 -3L8 -7L10 3L-7 7Z', '#dc2f2a', 'v2'), bohne: p('M-13 -2C-13 -11 -2 -10 3 -8C10 -6 14 0 12 6C9 11 3 7 -2 7C-8 8 -13 5 -13 -2Z', '#f4ead2', 'v2'), rbohne: p('M-13 -2C-13 -11 -2 -10 3 -8C10 -6 14 0 12 6C9 11 3 7 -2 7C-8 8 -13 5 -13 -2Z', '#8a2030', 'v2'), reis: el(0, 0, 6, 2.6, '#ffffff', 0, 'weiss1'), blatt: at(leaf('#5fa83e', { w: 10, h: 28, jag: true }), 0, 12), kohl: l('M-14 3Q-4 -8 4 1T15 -3', '#dfeac0', 5, 'filter="url(#v1)"'), zw: l('M-9 4A9 8 0 0 1 9 4', '#a8386c', 3), thun: p('M-10 -2L-2 -8L9 -4L7 6L-6 7Z', '#c89a84', 'v2'), ei: el(0, 0, 11, 9, '#fffdf6', 0, 'weiss1') + el(0, 0, 5.4, 5, '#f5b324', 0, 'v1'), tort: el(0, 0, 12, 10, '#f0cd7c', 0, 'v2') + el(1, 1, 4, 3, '#b98a3c') }

export const MOLKEREI = {
  milch: [milch('#e2574f'), 'Milch'],
  buttermilch: [milch('#5fa84a', '#fbf6e2'), 'Buttermilch'],
  sahne: [cup({ band: '#4f8fd0', icon: tropfen }), 'Sahne', 'Kochsahne'],
  'saure-sahne': [cup({ band: '#5fa84a', icon: tropfen }), 'Saure Sahne'],
  schmand: [cup({ band: '#e2574f', icon: tropfen }), 'Schmand'],
  'creme-fraiche': [cup({ band: '#8a5fc0', icon: tropfen }), 'Crème fraîche'],
  joghurt: [cup({ band: '#8fc3ea', icon: kuh }), 'Joghurt natur'],
  skyr: [cup({ band: '#2f5f9a', icon: p('M6 84L34 30L50 56L62 38L94 84Z', '#e6f0f8', 'weiss1') }), 'Skyr'],
  quark: [cream('#fdfcf6', '#cfc9bc'), 'Magerquark', 'Speisequark'],
  mascarpone: [cup({ band: '#f0cf7a', icon: cream('#fffbea', '#d9cba0') }), 'Mascarpone'],
  ricotta: [sh(50, 88, 38) + el(50, 78, 44, 10, '#dfe6ee', 0, 'weiss1') + p('M24 76L32 32Q50 22 68 32L76 76Q50 86 24 76Z', '#fdfbf3', 'weiss') + l('M31 42H69M29 52H71M27 62H73M38 30L35 78M50 27V81M62 30L65 78', '#d9d2c0', 1.2, 'opacity=".8"'), 'Ricotta', 'Ricotta salata'],
  frischkaese: [sh(50, 86, 38) + p('M10 42H90L84 78Q82 84 74 84H26Q18 84 16 78Z', '#4f9a8c', 'v4') + el(50, 42, 42, 13, '#f7f4ee', 0, 'weiss1') + p('M18 41C28 28 44 36 54 27C60 24 70 32 72 36C80 36 84 40 82 44C70 52 28 52 18 41Z', '#fffdf6', 'weiss') + mini(G('schnittlauch'), 50, 67, 26), 'Frischkäse', 'Petrella Kräuterkäse', 'Petrella Lauch'],
  huettenkaese: [bowl(p('M12 54C22 36 36 32 50 31C66 32 78 38 88 54C80 64 20 64 12 54Z', '#f3eee0', 'weiss') + (() => { const r = rnd(4); let s = ''; for (let i = 0; i < 50; i++) { const x = 18 + r() * 64, h = 21 * (1 - Math.abs(x - 50) / 42); s += el(x, 57 - r() * h, 4, 3.4, '#fffdf8', 0, 'weiss1') } return s })(), '#7fb4de'), 'Hüttenkäse'],
  butter: [`${sh(52, 84, 38)}<path fill="#e6e9f0" d="M6 66L60 88L96 66L44 50Z"/><path fill="#ffe27a" d="M14 46L46 30L88 46L58 64Z"/><path fill="#f6c93f" d="M14 46L58 64V84L14 65Z"/><path fill="#e0aa24" d="M88 46L58 64V84L88 65Z"/><path d="M14 46L58 64L88 46" fill="none" stroke="#fff3b8" stroke-width="1.6" stroke-linejoin="round"/><path d="M26 51V70M38 56V75" stroke="#dba826" stroke-width="1.1" opacity=".6"/>`, 'Butter'],
  kraeuterbutter: [sh(50, 86, 38) + p('M20 34H74V70H20Z', '#fbe7a0', 'v2') + el(74, 52, 9, 18, '#ffefb4', 0, 'v1') + el(20, 52, 9, 18, '#f0d47a') + [[28, 42], [38, 58], [46, 44], [56, 62], [64, 42], [34, 48], [50, 54], [62, 52], [74, 46], [76, 58], [72, 52]].map(([x, y], i) => l(`M${x} ${y}l${i % 2 ? 3 : 2} ${i % 2 ? 1 : -2}`, '#4f9a3a', 2.4)).join('') + mini(G('knoblauch'), 76, 74, 38), 'Knoblauchbutter', 'Kräuterbutter'],
  butterschmalz: [jar({ content: '#f5d04a', lid: '#d9b84a', icon: p('M14 46L46 30L88 46L58 64Z', '#ffe27a', 'v1') + p('M14 46L58 64V84L14 65Z', '#f6c93f', 'v1') + p('M88 46L58 64V84L88 65Z', '#e0aa24', 'v1') }), 'Butterschmalz'],
  schweineschmalz: [jar({ content: '#faf5ea', lid: '#e58c92', icon: TIER.schwein }), 'Schweineschmalz'],
  ei: [`${sh(50, 86, 38)}${ei(62, 42, 19, 25, 12)}${ei(30, 60, 19, 25, -14)}${ei(65, 66, 20, 25, 82)}`, 'Ei'],
  'ei-gekocht': [sh(50, 86, 36) + at(EI_HALB, -14, -4, -14, 0.95).replace('translate(-14 -4) rotate(-14)', 'translate(-12 8) rotate(-14 50 50)') + mini(EI_HALB, 68, 62, 70, 16), 'Ei hart gekocht'],
  eigelb: [bowl(el(50, 54, 39, 11, '#fbf6e4', 0, 'weiss1') + p('M26 54C26 34 74 34 74 54Q50 62 26 54Z', '#f5a91e', 'v7') + hl(40, 44, 6, 3, -20, 0.6), '#8fc3ea'), 'Eigelb'],
  eiklar: [bowl(el(50, 54, 39, 11, '#eef3f1', 0, 'weiss1') + p('M20 54C22 44 36 46 44 42C56 38 66 46 78 48C84 54 74 60 52 61C34 62 20 60 20 54Z', '#fbfdfc', 'weiss1') + el(36, 51, 5, 2, '#ffffff') + el(62, 55, 3.4, 1.8, '#ffffff'), '#f0c64a') + mini(EI_SCHALE, 76, 78, 40), 'Eiklar'],
  emmentaler: [keil('#ffdf78', '#f5bd37', '#d2902a', loecher), 'Emmentaler'],
  bergkaese: [keil('#f9dc8c', '#eec05c', '#9a6428', [[30, 64], [58, 70], [70, 56]].map(([x, y]) => el(x, y, 2.6, 2, '#cf9a3c')).join('')), 'Bergkäse', 'Gruyère'],
  parmesan: [keil('#f8e4a8', '#eccb78', '#b08238', l('M18 60l7 2M34 70l6-3M48 58l8 3M62 68l7-3M76 56l6 3M26 76l6-2M52 76l7 1', '#c9a04a', 1.7, 'opacity=".7"')), 'Parmigiano Reggiano'],
  pecorino: [keil('#fbf2d4', '#f1e1b4', '#4a3c34', l('M20 62l6 2M40 68l6-3M58 60l7 2M74 64l6-2', '#cdb67c', 1.5, 'opacity=".7"')), 'Pecorino Romano', 'Manchego'],
  cheddar: [quader('#f9a93c', '#ee8f22', '#d97a14', l('M10 42L52 60L90 42', '#ffd08a', 1.5)), 'Cheddar'],
  provolone: [sh(50, 92, 28) + p('M50 22C58 22 60 30 58 34C76 42 82 60 76 76C70 90 60 92 50 92S30 90 24 76C18 60 24 42 42 34C40 30 42 22 50 22Z', '#efcd78', 'v7') + l('M41 33Q50 38 59 33M50 22V6M24 66Q50 78 76 66M40 36Q30 64 40 90M60 36Q70 64 60 90', '#a8763a', 2, 'opacity=".75"') + hl(34, 54, 5, 9), 'Provolone'],
  gorgonzola: [keil('#fbf5dc', '#f4eac6', '#cdb684', [[22, 66], [38, 60], [52, 70], [66, 58], [78, 66], [32, 76], [60, 76], [62, 34], [46, 42]].map(([x, y], i) => p(`M${x - 5} ${y}q3 -5 6 -1t5 -1q-1 6 -6 4t-5 -2Z`, i % 2 ? '#5f8a94' : '#7aa5a4', 'v1')).join('')), 'Gorgonzola dolce'],
  camembert: [sh(50, 84, 40) + el(50, 60, 42, 20, '#e9e0cc', 0, 'v2') + el(50, 50, 42, 20, '#fbf7ec', 0, 'weiss') + p('M50 50L88 42Q94 52 82 62Z', '#f1e6c4', 'v1') + p('M50 50L82 62V74L50 60Z', '#f4d98a', 'v1'), 'Camembert'],
  feta: [quader('#fffef9', '#f6f2e6', '#e6e0d0', [[24, 58], [36, 66], [44, 74], [66, 62], [78, 58], [70, 72], [40, 42], [58, 46]].map(([x, y]) => el(x, y, 2, 1.4, '#cfc7b2')).join('') + mini(G('thymian'), 52, 36, 26, 60)), 'Feta'],
  tofu: [quader('#fbf6e6', '#f1e8cf', '#e0d5b6'), 'Tofu natur', 'Seidentofu'],
  mozzarella: [kugelkaese('#fefdf8', '') + mini(G('basilikum'), 74, 72, 40, 20), 'Mozzarella'],
  burrata: [sh(50, 88, 36) + p('M50 24C58 26 62 30 62 34C80 38 90 52 86 68C82 84 64 88 50 88S18 84 14 68C10 52 20 38 38 34C38 30 42 26 50 24Z', '#fefdf8', 'weiss') + p('M40 30C34 22 36 14 42 10C46 16 48 14 50 8C52 14 56 16 60 10C64 16 64 24 60 30Q50 36 40 30Z', '#f6f1e4', 'weiss1') + l('M40 31Q50 37 60 31', '#8fae5a', 3), 'Burrata'],
  schmelzkaese: [sh(50, 86, 40) + [[-9, 8], [0, 0]].map(([r, d]) => g(`<rect x="16" y="${20 + d}" width="66" height="60" rx="5" fill="#f7b93c" filter="url(#v2)"/>`, { t: `rotate(${r} 50 50)` })).join('') + p('M82 46V76Q82 80 78 80H48Q68 72 82 46Z', '#ffd97c', 'v2'), 'Schmelzkäse'],
  'kaese-gerieben': [gerieben(['#f8d56e', '#f1c148', '#fce49a']), 'Emmentaler gerieben', 'Gouda gerieben'],
  'cheddar-gerieben': [gerieben(['#f6a236', '#ea8a1e', '#fbbb62']), 'Cheddar gerieben'],
  hefe: [quader('#e2cda2', '#d3b986', '#bfa26c', l('M24 54l8 5M60 70l8-6', '#9a7c48', 1.4, 'opacity=".6"')), 'Hefe frisch'],
  hummus: [cream('#e9cc92', '#b9904a', el(58, 46, 6, 3, '#c99a1e', 0, 'v1') + [[40, 46], [46, 41], [52, 46]].map(([x, y]) => el(x, y, 3.8, 3.6, '#d9ab58', 0, 'v1')).join('')), 'Hummus'],
  tzatziki: [cream('#fbfcf4', '#c5d3a8', [[36, 48], [46, 41], [62, 47], [70, 53], [54, 54]].map(([x, y], i) => l(`M${x} ${y}l5 ${i % 2 ? 2 : -2}`, '#6fa84a', 2.2)).join('') + mini(G('gurke'), 76, 42, 34)), 'Tzatziki'],
  hollandaise: [cream('#f8dc72', '#c99e24'), 'Sauce Hollandaise'],
  gnocchi: [heap(() => el(0, 0, 13, 10, '#f5dfa0', 0, 'v4') + l('M-7 -6V6M-2.5 -8V8M2.5 -8V8M7 -6V6', '#cfae62', 1.3, 'opacity=".8"')), 'Gnocchi'],
  schupfnudeln: [heap(() => p('M-19 0C-10 -9 10 -9 19 0C10 9 -10 9 -19 0Z', '#eed08a', 'v4') + l('M-6 -4Q0 -2 6 -4', '#b9843a', 2, 'opacity=".5"'), { rot: 200 }), 'Schupfnudeln'],
  spaetzle: [heap((i) => p(['M-17 -2C-8 -8 2 0 16 -5C17 1 6 5 -2 4C-10 7 -18 4 -17 -2Z', 'M-14 3C-10 -7 6 -6 14 1C12 6 4 2 -2 4C-8 8 -13 8 -14 3Z'][i % 2], ['#f6db86', '#efcb66', '#fae6a4'][i % 3], 'v2'), { pts: [[50, 36], [39, 46], [61, 46], [28, 57], [50, 56], [72, 57], [20, 68], [40, 67], [60, 67], [80, 68], [30, 77], [50, 77], [70, 77]] }), 'Spätzle frisch'],
  maultaschen: [sh(50, 86, 40) + [[-10, 34], [6, 54], [-4, 72]].map(([r, y]) => g(`<rect x="16" y="${y - 13}" width="68" height="26" rx="6" fill="#f3dfa4" filter="url(#v4)"/>` + el(50, y, 24, 7, '#dfc274', 0, 'v2') + l(`M21 ${y - 9}V${y + 9}M79 ${y - 9}V${y + 9}`, '#c9a85a', 1.6, 'stroke-dasharray="2 2"'), { t: `rotate(${r} 50 ${y})` })).join(''), 'Maultaschen'],
  ravioli: [heap(teigtasche('#f6dc90', '#c3cf7c'), { rot: 90 }), 'Ravioli Ricotta-Spinat frisch'],
  tortellini: [heap(() => `<circle r="9" fill="none" stroke="#f2d07a" stroke-width="8" filter="url(#v2)"/>` + p('M-9 -9Q0 -20 9 -9Q0 -3 -9 -9Z', '#f8e0a0', 'v2')), 'Tortellini frisch'],
  dumplings: [sh(50, 88, 38) + [[32, 46], [68, 46], [50, 66]].map(([x, y]) => p(`M${x - 19} ${y + 6}C${x - 19} ${y - 10} ${x - 6} ${y - 12} ${x} ${y - 20}C${x + 6} ${y - 12} ${x + 19} ${y - 10} ${x + 19} ${y + 6}Q${x + 16} ${y + 16} ${x} ${y + 16}T${x - 19} ${y + 6}Z`, '#f8f0de', 'weiss') + l(`M${x} ${y - 17}Q${x - 8} ${y - 8} ${x - 11} ${y}M${x} ${y - 17}V${y - 2}M${x} ${y - 17}Q${x + 8} ${y - 8} ${x + 11} ${y}`, '#c9b890', 1.3)).join(''), 'Bibigo Soup Dumplings', 'TK-Dumplings'],
  teig: [teigrolle('#f5e3b8'), 'Blätterteig', 'Flammkuchenteig', 'Pizzateig'],
  filoteig: [sh(50, 86, 40) + [0, 1, 2, 3].map((i) => p(`M10 ${62 - i * 6}Q30 ${52 - i * 6} 50 ${60 - i * 6}T90 ${56 - i * 6}L84 ${76 - i * 6}Q64 ${84 - i * 6} 48 ${76 - i * 6}T14 ${80 - i * 6}Z`, ['#f0dfb6', '#f8ebca'][i % 2], 'v1')).join(''), 'Filoteig'],
  kartoffelsalat: [salat([[S.kart, S.kart, S.kraut]]), 'Kartoffelsalat', 'Schwäbischer Kartoffelsalat (selbstgemacht)', 'Norddeutscher Kartoffelsalat (selbstgemacht)'],
  nudelsalat: [salat([[S.fusilli, S.tom, S.fusilli, S.erbse, S.fusilli, S.karotte]]), 'Nudelsalat (selbstgemacht)', 'Nudelsalat mit Joghurt-Dressing (selbstgemacht)', 'Ensalada de pasta (selbstgemacht)'],
  'pasta-pesto': [salat([[S.penne, S.penne, S.tom, S.penne, S.feta, S.kraut], 0.6, '#a5b856']), 'Insalata di pasta al pesto (selbstgemacht)'],
  'kritharaki-salat': [salat([[S.reis, S.tom, S.feta, S.reis, S.oliv, S.gurke], 0.66, '#f0d68a']), 'Kritharaki-Salat (selbstgemacht)', 'Orzo-Salat mit Zitrone (selbstgemacht)'],
  'asia-nudelsalat': [salat([[S.kohl, S.pap, S.kraut, S.karotte, S.kohl, S.gurke], 0.66, '#e3b25c'], '#c8382e'), 'Asiatischer Nudelsalat (selbstgemacht)'],
  'tortellini-salat': [salat([[S.tort, S.tom, S.tort, S.blatt, S.tort, S.feta]]), 'Tortellini-Salat (selbstgemacht)'],
  'ensaladilla-rusa': [salat([[S.kart, S.erbse, S.karotte, S.kart, S.ei, S.erbse], 0.62, '#faf1cf']), 'Ensaladilla rusa (selbstgemacht)'],
  reissalat: [salat([[S.reis, S.erbse, S.tom, S.reis, S.mais, S.oliv], 0.66, '#faf6ea']), 'Insalata di riso (selbstgemacht)'],
  bohnensalat: [salat([[S.bohne, S.rbohne, S.zw, S.bohne, S.kraut, S.rbohne], 0.66, '#d9c08a']), 'Bohnensalat (selbstgemacht)'],
  'bohnen-thunfisch': [salat([[S.bohne, S.thun, S.zw, S.bohne, S.thun, S.kraut], 0.66, '#e2cfa0']), 'Insalata di fagioli e tonno (selbstgemacht)'],
  'gemischter-salat': [salat([[S.blatt, S.tom, S.gurke, S.blatt, S.ei, S.mais], 0.72, '#7fb84c']), 'Ensalada mixta (selbstgemacht)'],
  pipirrana: [salat([[S.tom, S.gurke, S.pap, S.tom, S.zw, S.gurke], 0.66, '#dc6a4a']), 'Pipirrana (selbstgemacht)'],
  krautsalat: [salat([[S.kohl, S.kohl, S.kraut, S.kohl], 0.8, '#d3dfae']), 'Bayerischer Krautsalat (selbstgemacht)'],
  gurkensalat: [salat([[S.gurke, S.gurke, S.kraut, S.gurke], 0.85, '#e6efcc']), 'Gurkensalat (selbstgemacht)'],
}

// ── Fleisch & Wurst ──
const ROT = '#c0393b', FETT = '#f8e3da'
/** Steak: Fleischform mit Fettrand */
const steak = (c, { knochen = '', marmor = true, fett = FETT, form = 'M12 50C10 28 34 20 54 24C78 24 92 38 88 56C84 76 60 82 42 78C24 78 14 68 12 50Z' } = {}) => sh(50, 86, 38) + p(form, fett, 'v4') + g(p(form, c, 'v4'), { t: 'translate(51 52) scale(.86) translate(-50 -50)' }) + (marmor ? l('M28 44Q36 50 42 42M52 36Q58 46 70 42M36 64Q46 56 54 64M62 60Q70 54 78 58', '#f6d5cc', 2, 'opacity=".75"') : '') + knochen
const filet = (c, d = '#00000018') => sh(50, 84, 40) + p('M6 56C8 38 30 30 50 32C72 30 92 38 95 50C94 64 74 70 52 72C28 76 8 72 6 56Z', c, 'v7') + l('M22 48Q46 38 74 44M20 60Q46 54 78 56', d, 2.2)
const schnitzel = (c) => sh(50, 84, 40) + [[-10, -6, 0.9], [6, 8, 1]].map(([r, y, s]) => at(p('M-40 2C-42 -18 -16 -26 4 -22C28 -26 46 -12 40 4C36 22 10 24 -8 22C-28 24 -40 16 -40 2Z', c, 'v4') + l('M-24 -4Q-6 -12 14 -8M-18 10Q4 4 24 6', '#ffffff', 2, 'opacity=".35"'), 50, 50 + y, r, s)).join('')
const kotelett = (c, fett = FETT) => steak(c, { fett, form: 'M14 52C8 30 28 16 50 20C72 20 84 34 80 52C78 70 60 82 42 80C26 80 18 68 14 52Z', knochen: p('M70 30C78 22 90 20 94 28C98 36 88 40 84 46C80 56 78 64 74 70C68 66 72 50 70 42Z', '#f4ead8', 'v2') })
const braten = (c, { netz = true, schwarte = '' } = {}) => sh(50, 86, 40) + p('M8 54C8 34 28 26 50 26S92 34 92 54C92 74 74 82 50 82S8 74 8 54Z', c, 'v7') + el(83, 54, 9, 20, '#d8605c', 0, 'v2') + el(83, 54, 5, 13, '#e88a82', 0, 'v1') + (schwarte ? p('M10 48C12 32 30 26 50 26S78 30 82 38Q70 40 66 46Q40 38 10 48Z', schwarte, 'v2') : '') + (netz ? l('M24 31Q18 54 24 77M38 27Q33 54 38 81M52 26Q48 54 52 82M66 27Q63 54 66 80', '#f8f0e4', 2) + l('M10 46Q44 40 76 44M10 62Q44 66 76 64', '#f8f0e4', 1.5) : '')
const wuerfel = (c, c2, extra = '') => heap((i) => p('M-12 -6L0 -12L13 -6L1 1Z', c[1], 'v1') + p('M-12 -6L1 1V13L-12 6Z', c[0], 'v1') + p('M13 -6L1 1V13L13 6Z', c[2], 'v1') + (i % 2 ? l('M-9 0L-2 4', c2, 2.2) : l('M5 4L10 1', c2, 2.2)) + extra, { rot: 50, pts: [[50, 40], [36, 50], [64, 50], [24, 64], [50, 62], [76, 64], [36, 76], [64, 76]], scale: 1.15 })
const wurst = (c, { n = 2, w = 17, ende = '', grill = '' } = {}) => sh(50, 84, 38) + [...Array(n)].map((_, i) => { const y = 50 + (i - (n - 1) / 2) * (w * 1.25); return l(`M14 ${y - 8}Q50 ${y + 14} 86 ${y - 8}`, c, w, 'filter="url(#v4)"') + (ende ? l(`M${7 - w / 6} ${y - 13}L11 ${y - 9}M${93 + w / 6} ${y - 13}L89 ${y - 9}`, ende, 3) : '') + (grill ? [26, 40, 54, 68].map((x) => l(`M${x} ${y - 3 + (x > 32 && x < 62 ? 3 : 0)}l6 ${w * 0.32}`, grill, 2.4, 'opacity=".65"')).join('') : '') + l(`M20 ${y - 9}Q50 ${y + 8} 78 ${y - 8}`, '#fff', 2, 'opacity=".4"') }).join('')
const aufschnitt = (c, rand, punkte = '') => sh(50, 86, 38) + [[34, 42], [66, 46], [50, 64]].map(([x, y], i) => at(el(0, 0, 25, 21, rand, 0, 'v1') + el(0, 0, 22.6, 18.6, c, 0, 'v2') + punkte, x, y, i * 50)).join('')
const fettaugen = (c) => [[-12, -5], [-3, -11], [8, -7], [13, 3], [3, 1], [-7, 5], [5, 11], [-14, 7], [-3, 13]].map(([x, y], i) => el(x, y, 2.6, 2, c, i * 40)).join('')
const scheiben = (streifen) => sh(50, 86, 40) + [[-8, 30], [4, 46], [-5, 62], [3, 76]].map(([r, y]) => g(streifen(y), { t: `rotate(${r} 50 ${y})` })).join('')
const speckstreifen = (mager, fett) => (y) => p(`M10 ${y - 7}Q30 ${y - 13} 50 ${y - 7}T90 ${y - 7}V${y + 7}Q70 ${y + 13} 50 ${y + 7}T10 ${y + 7}Z`, mager, 'v1') + l(`M12 ${y - 2}Q30 ${y - 8} 50 ${y - 2}T88 ${y - 2}`, fett, 3.4) + l(`M12 ${y + 5}Q30 ${y} 50 ${y + 5}T88 ${y + 5}`, fett, 2.2)
const schinken = (c) => sh(50, 86, 40) + [['M8 44C14 24 40 18 60 24C80 20 94 34 90 48C80 60 60 52 46 60C28 66 8 60 8 44Z', -4, 0], ['M10 60C18 42 42 40 58 46C78 40 94 52 90 66C78 80 58 72 44 78C26 84 10 76 10 60Z', 4, 2]].map(([d, r, y]) => g(p(d, FETT, 'v2') + g(p(d, c, 'v2'), { t: `translate(50 ${50 + y}) scale(.9 .86) translate(-50 -50)` }) + l(r < 0 ? 'M24 38Q40 30 56 36M58 42Q70 36 80 42' : 'M26 62Q42 54 58 60M58 66Q70 62 80 66', FETT, 2, 'opacity=".7"'), { t: `translate(0 ${y})` })).join('')
const bauch = (schwarte, oben = '') => sh(50, 88, 40) + p('M8 40L44 24L92 36L56 54Z', schwarte, 'v2') + [['#f8e0d6', 0, 9], ['#cf5c5a', 9, 8], ['#f8e0d6', 17, 5], ['#c24a4a', 22, 10]].map(([c, o, h]) => p(`M8 ${40 + o}L56 ${54 + o}V${54 + o + h}L8 ${40 + o + h}Z`, c, 'v1') + p(`M92 ${36 + o}L56 ${54 + o}V${54 + o + h}L92 ${36 + o + h}Z`, c, 'v1')).join('') + '<path d="M92 36L56 54V86L92 68Z" fill="#5a1230" opacity=".12"/>' + oben
const keule = (c, haut = true) => sh(50, 88, 34) + g(p('M50 90L44 62H56L54 90C60 92 60 100 53 99C50 103 45 100 46 97C40 97 42 90 50 90Z', '#f4ead8', 'v2') + p('M50 6C74 6 86 26 80 46C76 62 62 72 50 72S24 62 20 46C14 26 26 6 50 6Z', c, 'v7') + (haut ? hl(34, 26, 6, 12, 24, 0.4) : ''), { t: 'rotate(38 50 50) scale(.94) translate(2 0)' })
const haxe = (c, schwarte) => sh(50, 90, 34) + p('M30 32C22 22 34 10 42 16L46 22H56L62 14C72 12 78 24 70 32C84 44 90 62 80 76C70 92 30 92 20 76C10 62 18 42 30 32Z', c, 'v7') + el(50, 20, 9, 6, '#f4ead8', 0, 'v1') + el(50, 20, 4, 2.6, '#d98a7a') + (schwarte ? l('M26 46L70 82M40 38L80 70M74 46L30 82M60 38L20 70', schwarte, 1.8, 'opacity=".6"') : hl(32, 52, 5, 10, 20, 0.35))
const vogel = (c) => sh(50, 88, 42) + p('M12 58C10 38 30 24 52 26C74 26 88 42 88 58C88 76 72 84 50 84S14 76 12 58Z', c, 'v7') + g(p('M60 50C76 40 94 52 90 66C84 76 68 76 60 68C54 62 54 54 60 50Z', c, 'v4') + p('M86 60L98 52C102 52 102 58 98 58C100 62 96 66 92 63Z', '#f4ead8', 'v1')) + p('M24 50C32 42 48 46 50 56C48 66 32 68 26 62Z', c, 'v4') + hl(40, 36, 12, 4, -10, 0.4)
const rippen = (c) => sh(50, 86, 42) + g(p('M8 34C30 26 70 26 92 34V66C70 74 30 74 8 66Z', c, 'rau') + [16, 28, 40, 52, 64, 76].map((x) => `<rect x="${x + 1}" y="18" width="7" height="62" rx="3.4" fill="#f4ead8" filter="url(#v1)"/>`).join('') + p('M8 36C30 28 70 28 92 36V62C70 70 30 70 8 62Z', c, 'v4') + [22.5, 34.5, 46.5, 58.5, 70.5].map((x) => l(`M${x + 3.4} 35Q${x + 1.5} 49 ${x + 3.4} 63`, '#5a1a14', 1.8, 'opacity=".4"')).join(''), { t: 'rotate(-12 50 50)' })
const pulled = (cs) => bowl(p('M12 54C20 38 36 32 50 31C66 32 80 40 88 54C80 64 20 64 12 54Z', cs[2], 'v2') + heap((i) => p('M-16 -2C-8 -8 6 -6 17 -3C14 3 4 1 -2 4C-9 6 -16 4 -16 -2Z', cs[i % cs.length], 'v2') + l('M-10 0Q0 -3 11 -1', '#00000033', 1), { pts: [[50, 32], [38, 40], [62, 40], [28, 49], [50, 47], [72, 49], [20, 53], [38, 56], [62, 56], [80, 53], [44, 42], [57, 44], [50, 55], [33, 50], [68, 52]], shadow: false, rot: 70 }), '#4b4650')
const hack = (cs) => `${sh(50, 82, 38)}${p('M6 62Q50 54 94 62L87 82Q50 90 13 82Z', '#f2f2f5', 'weiss')}${p('M16 64L32 44L50 31L67 44L84 64L50 74Z', cs[0], '')}<g filter="url(#v2)" fill="none" stroke-linecap="round" stroke-width="8">${[[20, 62, 1], [34, 68, 2], [50, 70, 1], [66, 68, 2], [80, 62, 1], [28, 52, 2], [43, 56, 1], [58, 56, 2], [73, 52, 1], [37, 42, 1], [51, 44, 2], [64, 42, 1], [50, 33, 2]].map(([x, y, c]) => `<path stroke="${cs[c]}" d="M${x - 8} ${y + 2}q5-9 9-2t8-3"/>`).join('')}</g><g stroke="#f5c9c0" stroke-width="2" stroke-linecap="round" opacity=".8"><path d="M30 60l4-2M56 64l4 1M46 48l4-2M70 58l3-2M58 38l3 1M22 66l3-1"/></g>`
const roulade = (c) => sh(50, 84, 40) + [[-4, 42], [5, 62]].map(([r, y]) => g(p(`M6 ${y}C8 ${y - 15} 40 ${y - 17} 62 ${y - 14}C86 ${y - 16} 98 ${y - 4} 93 ${y + 5}C86 ${y + 15} 52 ${y + 11} 36 ${y + 14}C14 ${y + 15} 4 ${y + 9} 6 ${y}Z`, c, 'v4') + l(`M18 ${y - 3}Q50 ${y - 10} 82 ${y - 4}M20 ${y + 6}Q52 ${y} 80 ${y + 4}`, '#f2b9b0', 1.8, 'opacity=".6"'), { t: `rotate(${r} 50 ${y})` })).join('')
const leber = (c) => sh(50, 84, 40) + p('M6 50C8 28 34 22 54 28C76 24 96 38 94 54C90 70 72 66 60 72C44 84 8 78 6 50Z', c, 'v7') + l('M52 30Q56 48 46 64', '#00000044', 2) + hl(28, 40, 10, 4, -20, 0.45)
const beinscheibe = (c) => steak(c, { knochen: el(50, 51, 12, 11, '#f4ead8', 0, 'v2') + el(50, 51, 6.5, 6, '#e9b9a0', 0, 'v1') })
const glasur = (c) => bowl(p('M12 54C22 38 36 34 50 33C66 34 78 40 88 54C80 64 20 64 12 54Z', c, 'v4'), '#4b4650')
const knochenM = sh(50, 88, 36) + mini(KNOCHEN, 42, 46, 84) + mini(KNOCHEN, 58, 58, 84, 88)

export const FLEISCH = {
  'hack-gemischt': [hack(['#a92f34', '#b93a3c', '#cf5553']), 'Hackfleisch gemischt', 'Hackfleisch'],
  'hack-rind': [hack(['#8a1f26', '#9c2a2e', '#b43e3e']), 'Rinderhackfleisch', 'Rinderbrust gewolft'],
  'hack-schwein': [hack(['#cf7672', '#dc8682', '#eca29a']), 'Schweinehackfleisch'],
  'haehnchenbrust': [filet('#f5c3ae'), 'Hähnchenbrustfilet', 'Putenbrust'],
  'haehnchenschenkel': [keule('#f0c49a'), 'Hähnchenschenkel'],
  'haehnchenschenkelfilet': [schnitzel('#eeb49c'), 'Hähnchenschenkelfilet'],
  'haehnchenfluegel': [sh(50, 86, 38) + [[36, 44, -20], [64, 58, 24]].map(([x, y, r]) => at(p('M-28 10C-30 -4 -16 -10 -6 -6C0 -18 14 -20 24 -12C32 -6 30 0 22 -2C14 -2 10 4 8 10C2 20 -24 22 -28 10Z', '#efc294', 'v4') + hl(-16, 2, 5, 2.4, -10, 0.4), x, y, r)).join(''), 'Hähnchenflügel'],
  'haehnchen-ganz': [vogel('#f1cda0'), 'Hähnchen ganz'],
  gans: [vogel('#f3dcc0'), 'Gans ganz'],
  entenkeule: [keule('#dcae80'), 'Entenkeule', 'Gänsekeule'],
  entenbrust: [sh(50, 86, 40) + p('M8 54C8 34 34 24 58 28C82 30 96 44 92 58C86 76 58 80 38 78C18 78 8 70 8 54Z', '#a8323a', 'v4') + p('M10 48C14 32 36 24 58 28C80 30 94 42 92 54C72 60 32 62 10 48Z', '#f3dcb4', 'v4') + l('M26 34L50 58M40 29L66 57M56 28L80 54M74 32L52 58M58 29L34 56M42 30L22 50', '#c99e62', 1.6, 'opacity=".8"'), 'Entenbrust'],
  rumpsteak: [steak(ROT), 'Rumpsteak', 'Rinderhüfte'],
  ribeye: [steak('#b8353a') + l('M44 34Q30 50 46 68Q62 66 64 50', '#f8e3da', 3.4, 'opacity=".85"'), 'Ribeye-Steak'],
  rinderfilet: [sh(50, 88, 36) + p('M16 46V66C16 82 84 82 84 66V46Z', '#8f2228', 'v4') + el(50, 46, 34, 20, '#bf3a3e', 0, 'v4') + l('M32 44Q42 38 50 46M54 52Q62 46 72 48', '#e8a09a', 1.8, 'opacity=".7"'), 'Rinderfilet'],
  rinderbraten: [braten('#a62e32'), 'Rinderbraten aus der Keule', 'Rinderschulter', 'Roastbeef'],
  tafelspitz: [braten('#ae3a3a', { netz: false, schwarte: '#f6e6cf' }), 'Tafelspitz', 'Rinderbrust', 'Picanha'],
  suppenfleisch: [beinscheibe('#a83236'), 'Suppenfleisch Rind'],
  rindergulasch: [wuerfel(['#a42c30', '#bf4444', '#85202a'], '#f3cfc4'), 'Rindergulasch', 'Hirschgulasch'],
  schweinegulasch: [wuerfel(['#dc8480', '#eba29a', '#c26a68'], '#fbe6de'), 'Schweinegulasch', 'Kalbsgulasch'],
  gyros: [wuerfel(['#c4703c', '#d98c54', '#a5562a'], '#7a9a3a', el(-4, 2, 1.3, 1, '#4c7a2c') + el(6, 0, 1.3, 1, '#f2d68a')), 'Gyros-Fleisch gewürzt'],
  rinderroulade: [roulade('#b53a3c'), 'Rinderroulade', 'Rinderroulade dünn'],
  rinderleber: [leber('#6e1f28'), 'Rinderleber'],
  kalbsleber: [leber('#9a4240'), 'Kalbsleber'],
  schweineschnitzel: [schnitzel('#ec9c96'), 'Schweineschnitzel', 'Schweineschnitzel klein'],
  kalbsschnitzel: [schnitzel('#f0b0a4'), 'Kalbsschnitzel', 'Kalbsschnitzel klein'],
  schweinekotelett: [kotelett('#e58a86'), 'Schweinekotelett'],
  kalbskotelett: [kotelett('#eda398'), 'Kalbskotelett'],
  lammkotelett: [kotelett('#b94246'), 'Lammkotelett'],
  kasseler: [kotelett('#d9646c', '#f0d2b4'), 'Kasseler Kotelett', 'Kasseler Nacken'],
  schweinenacken: [steak('#dc7472', { marmor: true }) + l('M50 30Q40 46 52 54T46 74', '#fbe9e0', 3.6, 'opacity=".85"'), 'Schweinenacken', 'Schweinebäckchen'],
  schweinefilet: [filet('#e28a86'), 'Schweinefilet'],
  schweinebauch: [bauch('#f3cdb4'), 'Schweinebauch', 'Schweinebauch mit Schwarte'],
  'schweinebauch-scheiben': [scheiben(speckstreifen('#e58a86', '#fbeae0')), 'Schweinebauch dünn geschnitten'],
  'schweinebauch-geraeuchert': [bauch('#9a5a2c'), 'Schweinebauch geräuchert', 'Pancetta', 'Guanciale'],
  schweinebraten: [braten('#dc7e7a', { netz: false, schwarte: '#f0c8a0' }) + l('M18 42l10 -10M30 40l10 -12M44 39l9 -12M58 41l9 -11', '#b98250', 1.8), 'Schweineschulter mit Schwarte', 'Schäufele'],
  kalbsbraten: [braten('#dd8c80'), 'Kalbsbraten'],
  schweinshaxe: [haxe('#eab494', '#b9784c'), 'Schweinshaxe hinten'],
  eisbein: [haxe('#eea4a0', ''), 'Eisbein gepökelt'],
  kalbshaxe: [beinscheibe('#cf6660'), 'Kalbshaxe in Scheiben'],
  lammhaxe: [keule('#b8464a', false), 'Lammhaxe'],
  lammschulter: [braten('#b04044', { schwarte: '#f6e6cf' }), 'Lammschulter', 'Lammkeule ohne Knochen'],
  knochen: [knochenM, 'Rinderknochen', 'Kalbsknochen', 'Lammknochen'],
  markknochen: [sh(50, 88, 36) + [[34, 50], [66, 58]].map(([x, y]) => p(`M${x - 19} ${y - 12}V${y + 18}Q${x} ${y + 32} ${x + 19} ${y + 18}V${y - 12}Z`, '#ecdfc6', 'v4') + el(x, y - 12, 19, 12, '#fbf4e6', 0, 'v1') + el(x, y - 12, 11.5, 7, '#eec0a8', 0, 'v2')).join(''), 'Markknochen'],
  ribs: [rippen('#c8504a'), 'Spareribs', 'Baby Back Ribs'],
  'pulled-pork': [pulled(['#b8683c', '#cf8450', '#9a4e2a']), 'Pulled Pork'],
  'pulled-beef': [pulled(['#7c3c26', '#96502f', '#5f2a1a']), 'Pulled Beef'],
  // Wurst & Schinken
  bacon: [scheiben(speckstreifen('#c04440', '#f9e0d0')), 'Bacon'],
  speckwuerfel: [heap((i) => `<rect x="-9" y="-9" width="18" height="18" rx="2.4" fill="#cc5c56" filter="url(#v2)"/><rect x="-9" y="${i % 2 ? -3 : 3}" width="18" height="5" fill="#fbe6da"/>`, { rot: 180, pts: [[50, 38], [38, 48], [62, 48], [28, 60], [50, 60], [72, 60], [20, 74], [40, 74], [60, 74], [80, 74]] }), 'Speckwürfel'],
  bratwurst: [wurst('#d9a384', { ende: '#c48a6a', grill: '#8a4a24' }), 'Bratwurst'],
  nuernberger: [wurst('#d39a72', { n: 4, w: 11, grill: '#8a4a24' }), 'Nürnberger Rostbratwürstchen'],
  salsiccia: [wurst('#c4625a', { ende: '#a84a44' }), 'Salsiccia'],
  wiener: [wurst('#cf6a42', { n: 3, w: 11, ende: '#b2522e' }), 'Wiener Würstchen'],
  bockwurst: [wurst('#d6805c', { ende: '#b8623e' }), 'Bockwurst'],
  weisswurst: [wurst('#f1ebe0', { ende: '#d9cfbe' }) + [[30, 42], [46, 48], [62, 46], [36, 64], [54, 68], [70, 62]].map(([x, y]) => l(`M${x} ${y}l2.4 1`, '#6f9a4a', 1.8)).join(''), 'Weißwurst', 'Kalbsbrät'],
  mettenden: [wurst('#8f3a2a', { w: 15, ende: '#6e2a1e' }), 'Mettenden', 'Cabanossi'],
  chorizo: [wurst('#b02f1c', { ende: '#8a2012' }) + [[28, 42], [44, 48], [60, 46], [74, 40], [34, 64], [52, 69], [68, 63]].map(([x, y]) => el(x, y, 2, 1.5, '#f4c2a0')).join(''), 'Chorizo'],
  blutwurst: [aufschnitt('#4c1a22', '#2e1016', fettaugen('#f3dcd2')), 'Blutwurst'],
  fleischwurst: [aufschnitt('#f0a8a0', '#c8543c'), 'Fleischwurst'],
  mortadella: [aufschnitt('#f2b2ac', '#e0948c', fettaugen('#fdf1ec') + el(6, -2, 1.8, 1.4, '#8fae4a') + el(-8, -1, 1.8, 1.4, '#8fae4a')), 'Mortadella'],
  salami: [aufschnitt('#a8302e', '#e9dccb', fettaugen('#f8ddd2')), 'Salami'],
  'salami-piccante': [aufschnitt('#c03418', '#8a2012', fettaugen('#f9d2b0')), 'Salami piccante'],
  kochschinken: [schinken('#f0a09c'), 'Kochschinken'],
  rohschinken: [schinken('#b8403e'), 'Parmaschinken', 'Serrano-Schinken', 'Katenschinken'],
  leberkaese: [sh(50, 86, 40) + [[0, 0], [8, 10]].map(([dx, dy]) => p(`M${10 + dx} ${34 + dy}Q${46 + dx} ${24 + dy} ${82 + dx} ${34 + dy}V${62 + dy}Q${46 + dx} ${70 + dy} ${10 + dx} ${62 + dy}Z`, '#f0ac9c', 'v2') + l(`M${11 + dx} ${34 + dy}Q${46 + dx} ${24 + dy} ${81 + dx} ${34 + dy}`, '#a85a2c', 4)).join('') + [[32, 54], [48, 60], [62, 52], [74, 62], [40, 68]].map(([x, y]) => el(x, y, 1.5, 1.1, '#d98a78')).join(''), 'Leberkäse'],
}

// ── Fisch ──
const fischfilet = (c, haut = '', linie = '#ffffff') => sh(50, 84, 42) + p('M4 56C10 38 36 30 60 32C82 32 96 42 96 52C92 66 70 72 48 72C26 76 6 72 4 56Z', c, 'v4') + (haut ? p('M4 58C20 66 60 68 96 53C92 67 70 73 48 73C26 77 7 73 4 58Z', haut, 'v2') : '') + l('M24 42Q30 52 26 64M40 36Q46 50 42 66M56 34Q62 48 58 66M72 34Q78 46 74 62', linie, 1.8, 'opacity=".6"')
const ganzerFisch = (c, bauchf) => sh(50, 82, 42) + p('M4 50C16 26 50 20 74 42L96 28C92 42 92 58 96 72L74 58C50 80 16 74 4 50Z', c, 'v7') + p('M6 53C22 62 50 64 72 56C52 78 18 74 6 53Z', bauchf, 'v1', 'opacity=".8"') + p('M34 28C42 16 56 18 62 32Z', c, 'v2') + el(18, 46, 4, 4, '#fdf8e6') + el(18, 46, 2.2, 2.2, '#222') + l('M28 36Q35 50 28 64', '#00000055', 1.8) + l('M40 42q5 5 0 10M50 40q5 6 0 12M60 42q4 5 0 10', '#00000033', 1.5)
const garnele = (c, kopf = '') => p('M26 -20C6 -34 -26 -22 -28 4C-28 26 -4 34 12 24C4 22 -6 14 -4 2C-2 -8 12 -10 26 -20Z', c, 'v4') + l('M-4 -25Q-4 -14 2 -8M-18 -16Q-12 -8 -5 -4M-27 0Q-16 2 -5 4M-22 18Q-12 14 -3 10', '#00000030', 1.6) + p('M10 24L24 20L20 28L26 34L10 30Z', c, 'v1') + kopf
const muschel = (c, innen) => (() => p('M-15 6C-17 -10 -4 -16 4 -14C14 -12 18 0 14 8C6 15 -10 14 -15 6Z', c, 'v2') + l('M-11 4Q0 -8 12 2M-9 8Q0 0 11 7', innen, 1.2, 'opacity=".7"'))

export const FISCH = {
  'weisses-fischfilet': [fischfilet('#f8f1ea', '', '#d9cdc2'), 'Kabeljaufilet', 'Seelachsfilet'],
  zanderfilet: [fischfilet('#f6ebe2', '#8f9a86', '#d9cdc2'), 'Zanderfilet'],
  doradenfilet: [fischfilet('#f6e2da', '#b9a2a4', '#dcc4ba'), 'Doradenfilet'],
  lachsfilet: [fischfilet('#f5865c', '#a5b0b8', '#fbd2bc'), 'Lachsfilet'],
  thunfischsteak: [steak('#a8323c', { marmor: false, fett: '#8f2430' }) + l('M26 46Q46 38 72 44M24 58Q48 52 78 56', '#d9727a', 2, 'opacity=".6"'), 'Thunfischsteak TK'],
  matjes: [fischfilet('#dcb2a0', '#a9b9c6', '#f4dcd0'), 'Matjesfilet', 'Heringsfilet frisch'],
  rollmops: [sh(50, 88, 36) + [[32, 52], [68, 58]].map(([x, y]) => el(x, y, 23, 21, '#a9b9c6', 0, 'v4') + l(`M${x + 15} ${y}A15 14 0 1 1 ${x} ${y - 13}A11 10 0 1 1 ${x - 8} ${y + 7}`, '#f0d6ca', 5) + el(x, y, 6, 6, '#6f9638', 0, 'v2') + l(`M${x - 28} ${y + 12}L${x + 28} ${y - 12}`, '#d9b070', 2.6)).join(''), 'Rollmops'],
  sardellen: [sh(50, 84, 40) + [[-8, 30], [3, 50], [-5, 70]].map(([r, y]) => at(mini(ganzerFisch('#8fa9bd', '#eef3f6'), 0, 0, 84), 50, y, r).replace('scale(0.84)', 'scale(.84 .46)')).join(''), 'Sardellen frisch'],
  dorade: [ganzerFisch('#b9aeb0', '#f6ecea'), 'Dorade ganz'],
  scholle: [sh(50, 84, 42) + p('M4 50C18 22 56 14 80 42L96 30C93 42 93 58 96 70L80 58C56 86 18 78 4 50Z', '#8f7a5a', 'v7') + l('M14 36C32 12 62 14 78 36M14 64C32 88 62 86 78 64', '#a8926c', 5, 'stroke-dasharray="3 2"') + [[34, 38], [50, 32], [62, 46], [44, 54], [56, 66], [32, 62], [70, 54]].map(([x, y]) => el(x, y, 3.2, 2.8, '#e8752c', 0, 'v1')).join('') + el(17, 44, 3.4, 3.4, '#fdf8e6') + el(17, 44, 1.8, 1.8, '#222') + el(21, 54, 3.4, 3.4, '#fdf8e6') + el(21, 54, 1.8, 1.8, '#222'), 'Scholle küchenfertig'],
  miesmuscheln: [heap(muschel('#2f3a54', '#8a9ac0')), 'Miesmuscheln'],
  venusmuscheln: [heap(muschel('#dcc6a0', '#9a7a4c')), 'Venusmuscheln'],
  garnelen: [sh(50, 88, 36) + [[32, 42, -10], [70, 44, 16], [50, 68, 4]].map(([x, y, r]) => at(garnele('#f2a688'), x, y, r, 0.72)).join(''), 'Garnelen roh TK', 'Garnelen'],
  riesengarnele: [sh(50, 88, 36) + at(garnele('#e8754a', p('M20 -24C32 -32 46 -24 44 -14C38 -8 26 -8 18 -12Z', '#d9603a', 'v2') + el(36, -19, 2.2, 2.2, '#222') + l('M42 -20Q56 -34 50 -48M42 -18Q62 -22 64 -38', '#d9603a', 1.8)), 42, 58, 0, 1.15), 'Riesengarnelen mit Kopf TK'],
  krabben: [heap(() => `<g transform="scale(.42)">${garnele('#eda48c')}</g>`, { pts: [[50, 36], [38, 46], [62, 46], [28, 58], [50, 57], [72, 58], [20, 70], [40, 69], [60, 69], [80, 70], [32, 79], [54, 79], [72, 79]] }), 'Nordseekrabben'],
  pulpo: [sh(50, 88, 38) + l('M44 44C30 60 10 52 12 70C14 80 26 78 24 70M50 46C48 66 34 70 38 84C42 92 52 86 48 80M56 46C62 64 58 74 68 82C78 88 82 76 74 74M60 42C76 54 90 46 90 62C90 72 78 72 80 64', '#a84a5c', 9, 'filter="url(#v2)"') + p('M34 42C26 22 38 8 52 8S78 22 68 42C64 54 38 54 34 42Z', '#b9566a', 'v7') + [[22, 62], [40, 72], [64, 74], [84, 56], [32, 56]].map(([x, y]) => el(x, y, 2, 2, '#f3c6cc', 0, 'v1')).join(''), 'Pulpo gekocht'],
  tintenfischringe: [sh(50, 86, 38) + [[32, 42], [68, 44], [50, 64], [26, 66], [76, 66]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="10" fill="none" stroke="#f6ece6" stroke-width="7" filter="url(#weiss1)" transform="rotate(${i * 30} ${x} ${y})"/>`).join(''), 'Tintenfischringe TK'],
}

// ── Tiefkühl und Eingefrorenes ──
const kugeln = (c, r, extra = '') => heap(() => el(0, 0, r, r, c, 0, 'v2') + hl(-r * 0.35, -r * 0.4, r * 0.3, r * 0.2, -30, 0.55) + extra, { pts: [[50, 38], [40, 47], [60, 47], [31, 57], [50, 56], [69, 57], [22, 68], [41, 66], [59, 66], [78, 68], [32, 77], [50, 77], [68, 77]] })
const himbeere = () => [[0, -8], [-7, -4], [7, -4], [-8, 4], [0, 0], [8, 4], [-4, 9], [4, 9]].map(([x, y]) => el(x, y, 4.8, 4.8, '#d9304a', 0, 'v1')).join('')
const heidel = () => el(0, 0, 10, 10, '#4a5a9c', 0, 'v2') + p('M-4 -3L0 -6L4 -3L3 2H-3Z', '#2c3668', 'v1') + hl(-5, -4, 2, 2)
const brombeere = () => [[0, -8], [-7, -4], [7, -4], [-8, 4], [0, 0], [8, 4], [-4, 9], [4, 9]].map(([x, y]) => el(x, y, 4.8, 4.8, '#4a2450', 0, 'v1')).join('')
const pulledLose = (cs) => heap((i) => p('M-16 -2C-8 -8 6 -6 17 -3C14 3 4 1 -2 4C-9 6 -16 4 -16 -2Z', cs[i % cs.length], 'v2') + l('M-10 0Q0 -3 11 -1', '#00000033', 1), { rot: 90, scale: 1.25, pts: [[50, 30], [34, 38], [66, 38], [22, 50], [50, 46], [78, 50], [34, 60], [64, 60], [20, 68], [50, 70], [80, 68]], shadow: false })
const eintopf = (c, stuecke) => p('M6 40C10 24 34 20 52 22C76 18 94 28 94 46C98 64 84 80 58 78C30 84 6 74 6 56Z', c, 'v4') + [[24, 40], [42, 34], [60, 34], [78, 42], [20, 56], [38, 52], [56, 50], [74, 58], [32, 68], [52, 66], [66, 70]].map(([x, y], i) => at(stuecke[i % stuecke.length], x, y, i * 50, 0.72)).join('')
const scheibenBraten = (c, kruste) => sh(50, 84, 40) + [[26, -8], [42, -3], [58, 3], [74, 8]].map(([x, r]) => g(el(x, 52, 15, 27, kruste, 0, 'v2') + el(x + 1, 52, 12, 23, c, 0, 'v2') + l(`M${x - 4} 42Q${x + 2} 50 ${x - 2} 62`, '#00000033', 1.5), { t: `rotate(${r} ${x} 80)` })).join('')
const spinatBlock = (c) => sh(50, 86, 38) + [[32, 46], [68, 46], [50, 66]].map(([x, y]) => `<rect x="${x - 19}" y="${y - 14}" width="38" height="28" rx="9" fill="${c}" filter="url(#rau)"/>`).join('') + hl(24, 38, 6, 2.6, -8, 0.4)

export const TK = {
  beerenmischung: [heap((i) => [himbeere(), heidel(), brombeere()][i % 3], { rot: 60 }), 'Beerenmischung TK'],
  heidelbeeren: [heap(heidel, { rot: 90 }), 'Heidelbeeren TK', 'Heidelbeeren'],
  himbeeren: [heap(himbeere, { rot: 60 }), 'Himbeeren TK', 'Himbeeren'],
  mango: [sh(50, 88, 38) + p('M10 50C8 28 30 12 50 20C72 24 82 44 74 60C66 78 44 82 28 74C16 70 11 62 10 50Z', '#f2a02c', 'v7') + p('M14 40C18 24 34 16 48 20C38 28 26 32 14 40Z', '#d9482c', 'v4', 'opacity=".7"') + p('M42 66C52 48 82 42 96 56C92 76 66 88 48 80Z', '#f8bb3c', 'v2') + l('M56 56L66 82M68 50L78 76M82 50L88 66M50 66L90 58M52 76L88 68', '#d9861c', 1.6), 'Mango TK', 'Mango'],
  'spinat-tk': [spinatBlock('#3f7f3c'), 'Blattspinat TK'],
  rahmspinat: [spinatBlock('#7fa85c'), 'Rahmspinat TK'],
  erbsen: [kugeln('#6fb544', 8), 'Erbsen TK', 'Erbsen'],
  'erbsen-moehren': [heap((i) => i % 2 ? `<rect x="-8" y="-8" width="16" height="16" rx="3" fill="#f4812a" filter="url(#v2)"/>` : el(0, 0, 9, 9, '#6fb544', 0, 'v2') + hl(-3, -4, 3, 2), { rot: 90 }), 'Erbsen und Möhren TK'],
  pommes: [sh(50, 92, 28) + [[-24, 26], [-16, 34], [-9, 42], [-3, 48], [4, 54], [10, 60], [17, 67], [25, 74]].map(([a, x], i) => at(`<rect x="-4.4" y="${-66 + (i % 3) * 6}" width="8.8" height="62" rx="1.6" fill="${['#f8d05c', '#f2c040', '#fbdc80'][i % 3]}" filter="url(#v1)"/>`, x, 80, a * 0.7)).join('') + p('M20 48Q50 60 80 48L72 90Q50 96 28 90Z', '#dc3a30', 'v4'), 'Pommes frites TK'],
  kroketten: [heap(() => `<rect x="-17" y="-8" width="34" height="16" rx="8" fill="#d9943c" filter="url(#v4)"/>` + [[-9, -2], [0, 3], [8, -3], [-3, -4]].map(([x, y]) => el(x, y, 1.5, 1, '#f6d08a')).join(''), { rot: 140, pts: [[50, 42], [34, 54], [66, 54], [26, 69], [52, 66], [76, 69]] }), 'Kroketten TK'],
  'pulled-pork-vak': [vac(pulledLose(['#b8683c', '#cf8450', '#9a4e2a'])), 'Pulled Pork (vakuumiert)', 'Carolina Pulled Pork (vakuumiert)'],
  'pulled-chicken-vak': [vac(pulledLose(['#e9bf8c', '#f3d2a6', '#d39e64'])), 'Pulled Chicken (vakuumiert)'],
  'ribs-vak': [vac(rippen('#9a3a24')), 'Spareribs (vakuumiert)', 'Baby Back Ribs (vakuumiert)'],
  'burnt-ends-vak': [vac(wuerfel(['#6a2a1a', '#8a3c24', '#4c1c12'], '#d98a5a')), 'Pork Belly Burnt Ends (vakuumiert)', 'Brisket Burnt Ends (vakuumiert)'],
  'brisket-vak': [vac(scheibenBraten('#a5504a', '#3c1e18')), 'Brisket (vakuumiert)', 'Picanha (vakuumiert)'],
  'meatloaf-vak': [vac(scheibenBraten('#9a5a3c', '#6a2c1c')), 'Smoked Meatloaf (vakuumiert)', 'Schichtfleisch (vakuumiert)'],
  'pot-roast-vak': [vac(eintopf('#7a3c20', [S.karotte, S.thun, S.kart])), 'Pot Roast (vakuumiert)'],
  'chili-vak': [vac(eintopf('#a8301c', [S.rbohne, S.mais, S.rbohne, S.pap])), 'Chili con Carne (vakuumiert)'],
  'texas-chili-vak': [vac(eintopf('#8a2414', [S.thun, S.kraut])), 'Texas Chili (vakuumiert)'],
  'cowboy-beans-vak': [vac(eintopf('#9a5226', [S.bohne, S.rbohne])), 'Cowboy Beans (vakuumiert)'],
  'brunswick-vak': [vac(eintopf('#c8602c', [S.mais, S.erbse, S.bohne, S.tom])), 'Brunswick Stew (vakuumiert)'],
  'cornbread-vak': [vac(quader('#f2c44c', '#e6ad36', '#cf9424', el(40, 42, 2, 1.4, '#c98a1e') + el(58, 46, 2, 1.4, '#c98a1e'))), 'Cornbread (vakuumiert)'],
}
