// Zeichen-Baukasten für die Zutatenbilder (Ablauf: docs/zutatenbilder.md).
// Zeichenfläche 100 × 100, Licht von oben links, Schatten unten. Farben als Hex.

/** Filter, der eine flache Form weich wölbt: heller Rand oben links, dunkler unten rechts */
const vol = (id, r, s = 1, tex = '', dark = '#5a1230') => `<filter id="${id}" filterUnits="userSpaceOnUse" x="-120" y="-120" width="340" height="340" color-interpolation-filters="sRGB">
<feGaussianBlur in="SourceAlpha" stdDeviation="${r}" result="b"/>
<feOffset in="b" dx="${-r * 0.75}" dy="${-r * 0.95}" result="o1"/><feFlood flood-color="${dark}" flood-opacity="${0.55 * s}"/><feComposite in2="o1" operator="out" result="dk"/>
<feOffset in="b" dx="${r * 0.6}" dy="${r * 0.8}" result="o2"/><feFlood flood-color="#fff" flood-opacity="${0.55 * s}"/><feComposite in2="o2" operator="out" result="li"/>
${tex ? `<feTurbulence type="fractalNoise" baseFrequency="${tex}" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .3 0 0 0 0 .12 0 0 0 0 .05 1.6 0 0 0 -.62" result="t"/>` : '<feFlood flood-opacity="0" result="t"/>'}
<feMerge result="m"><feMergeNode in="SourceGraphic"/><feMergeNode in="t"/><feMergeNode in="li"/><feMergeNode in="dk"/></feMerge><feComposite in="m" in2="SourceAlpha" operator="in"/></filter>`

/** v1–v7: Wölbung klein bis groß · rau/koernig: mit Oberfläche · weiss: für weiße Dinge */
export const DEFS = `<defs>${vol('v1', 1)}${vol('v2', 2)}${vol('v4', 4)}${vol('v7', 7)}${vol('rau', 6, 1, '.16')}${vol('koernig', 3, 0.9, '.5')}${vol('weiss', 4, 0.6, '', '#6b7c96')}${vol('weiss1', 1.5, 0.6, '', '#6b7c96')}
<filter id="sh" x="-40%" y="-100%" width="180%" height="300%"><feGaussianBlur stdDeviation="2.6"/></filter></defs>`

export const sh = (cx, cy, rx, ry = 5) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#4a2540" opacity=".28" filter="url(#sh)"/>`
/** Fläche mit Wölbung */
export const p = (d, fill, f = 'v4', extra = '') => `<path d="${d}" fill="${fill}"${f ? ` filter="url(#${f})"` : ''} ${extra}/>`
/** Linie */
export const l = (d, stroke, w = 1.5, extra = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
export const el = (cx, cy, rx, ry, fill, rot = 0, f = '', extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${rot ? `transform="rotate(${rot} ${cx} ${cy})"` : ''}${f ? ` filter="url(#${f})"` : ''} ${extra}/>`
export const g = (inner, { t = '', f = '', o = '' } = {}) => `<g${t ? ` transform="${t}"` : ''}${f ? ` filter="url(#${f})"` : ''}${o ? ` opacity="${o}"` : ''}>${inner}</g>`
/** Glanzfleck */
export const hl = (cx, cy, rx, ry, rot = 28, o = 0.5) => el(cx, cy, rx, ry, '#fff', rot, '', `opacity="${o}"`)
/** anderes Bild verkleinert einsetzen (x, y = Mitte, s = Größe) – Schatten fällt weg */
export const mini = (svg, x, y, s, rot = 0) => g(svg.replace(/<ellipse[^>]*url\(#sh\)[^>]*\/>/g, ''), { t: `translate(${x} ${y}) rotate(${rot}) scale(${s / 100}) translate(-50 -50)` })

/** fester Zufall, damit Bilder bei jedem Lauf gleich aussehen */
export const rnd = (seed) => { let a = seed * 9301 + 49297; return () => ((a = (a * 16807 + 11) % 2147483647) / 2147483647) }

const HEAP = [[50, 42], [38, 52], [62, 52], [27, 64], [50, 62], [73, 64], [18, 76], [39, 75], [61, 75], [82, 76]]
/** Häufchen: item(i, zufall) zeichnet ein Stück um 0/0 */
export const heap = (item, { scale = 1, pts = HEAP, jitter = 3, rot = 360, shadow = true, seed = 3 } = {}) => {
  const r = rnd(seed)
  return (shadow ? sh(50, 86, 38) : '') + pts.map(([x, y], i) => g(item(i, r), { t: `translate(${(x + (r() - 0.5) * jitter).toFixed(1)} ${(y + (r() - 0.5) * jitter).toFixed(1)}) rotate(${Math.round((r() - 0.5) * rot)}) scale(${scale})` })).join('')
}
/** dichter Haufen aus vielen kleinen Stücken (Körner, Reis, Samen) auf farbigem Hügel */
export const grains = (base, item, { n = 70, seed = 5, scale = 1 } = {}) => {
  const r = rnd(seed); let s = ''
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, y = 42 + t * 40, half = 8 + Math.sqrt(t) * 34
    s += g(item(i, r), { t: `translate(${(50 + (r() * 2 - 1) * half).toFixed(1)} ${(y + r() * 4).toFixed(1)}) rotate(${Math.round(r() * 180)}) scale(${scale})` })
  }
  return sh(50, 86, 42) + p('M50 38C62 38 72 54 88 72C96 82 88 88 50 88S4 82 12 72C28 54 38 38 50 38Z', base, 'v4') + s
}
/** Pulverhäufchen auf kleinem Teller */
export const powder = (color, { grob = false, teller = '#f1eef2', dark = '' } = {}) => sh(50, 86, 38)
  + el(50, 74, 44, 13, teller, 0, 'weiss1') + el(50, 72, 36, 8.5, '#dcd6df')
  + p('M50 28C58 28 66 46 83 69C86 76 70 80 50 80S14 76 17 69C34 46 42 28 50 28Z', color, grob ? 'koernig' : 'v4')
  + (dark ? speck(dark, 46) : '')
const speck = (color, n) => { const r = rnd(8); let s = ''; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, half = 4 + t * 28; s += el((50 + (r() * 2 - 1) * half).toFixed(1), (36 + t * 40).toFixed(1), 1.3, 0.9, color, Math.round(r() * 90)) } return s }
/** Schälchen: content liegt hinter dem vorderen Rand */
export const bowl = (content, color = '#f4f1f4', { rim = '#e1dbe4' } = {}) => sh(50, 90, 30)
  + el(50, 54, 43, 13, rim, 0, 'weiss1') + content
  + p('M7 54C7 78 24 92 50 92S93 78 93 54C90 62 72 67 50 67S10 62 7 54Z', color, color === '#f4f1f4' ? 'weiss' : 'v4')
/** glatte Masse im Schälchen (Quark, Dip, Soße) mit Schwung */
const hell = (c) => parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16) > 690
export const cream = (color, swirl, top = '', bowlColor) => bowl(el(50, 54, 39, 11, color, 0, 'v1') + p('M16 53C24 40 38 44 46 36C54 30 64 38 66 42C76 42 84 48 84 54C78 64 22 64 16 53Z', color, hell(color) ? 'weiss' : 'v4') + l('M34 50C44 54 60 52 64 46C60 42 52 42 48 45', swirl, 2.2, 'opacity=".55"') + top, bowlColor)
/** Flasche. form: 'oel' | 'wein' | 'klein' | 'bier' */
export const bottle = ({ body, cap = '#3b3a36', label = '#fbf6e6', icon = '', form = 'oel', band = '' }) => {
  const F = {
    oel: ['M43 20H57V32C57 38 68 41 68 51V88Q68 94 62 94H38Q32 94 32 88V51C32 41 43 38 43 32Z', 32, 68, 56, 83, [42, 6, 16, 15]],
    wein: ['M44 16H56V36C56 42 65 44 65 54V89Q65 95 59 95H41Q35 95 35 89V54C35 44 44 42 44 36Z', 35, 65, 58, 84, [43, 3, 14, 20]],
    klein: ['M42 30H58V36C58 40 72 42 72 52V86Q72 93 65 93H35Q28 93 28 86V52C28 42 42 40 42 36Z', 28, 72, 55, 84, [39, 15, 22, 16]],
    bier: ['M44 14H56V32C56 40 66 44 66 54V89Q66 95 60 95H40Q34 95 34 89V54C34 44 44 40 44 32Z', 34, 66, 56, 83, [43, 7, 14, 8]],
  }[form]
  const [d, x1, x2, y1, y2, c] = F
  return sh(50, 94, (x2 - x1) / 2 + 3) + p(d, body, 'v4') + `<path d="M${x1 + 4} ${y1 - 3}Q${x1 + 5} ${y1 - 10} ${x1 + 10} ${y1 - 13}V90H${x1 + 4}Z" fill="#fff" opacity=".28"/>`
    + `<rect x="${c[0]}" y="${c[1]}" width="${c[2]}" height="${c[3]}" rx="3" fill="${cap}" filter="url(#v2)"/>`
    + (label ? `<path d="M${x1} ${y1}H${x2}V${y2}H${x1}Z" fill="${label}"/><path d="M${x2 - 8} ${y1}H${x2}V${y2}H${x2 - 8}Z" fill="#5a1230" opacity=".1"/>` : '')
    + (band ? `<path d="M${x1} ${y1}H${x2}v4H${x1}ZM${x1} ${y2 - 4}H${x2}v4H${x1}Z" fill="${band}"/>` : '') + (icon ? mini(icon, 50, (y1 + y2) / 2, 23) : '')
}
/** Schraubglas */
export const jar = ({ content, lid = '#e2574f', label = '#fbf6e6', icon = '', inner = '' }) => sh(50, 92, 30)
  + p('M24 26H76C76 30 82 32 82 40V84Q82 92 74 92H26Q18 92 18 84V40C18 32 24 30 24 26Z', '#dfe9ee', 'weiss1')
  + p('M26 34H74C75 36 78 38 78 43V82Q78 88 72 88H28Q22 88 22 82V43C22 38 25 36 26 34Z', content, 'v4') + inner
  + (label ? `<rect x="22" y="48" width="56" height="30" rx="3" fill="${label}"/><rect x="69" y="48" width="9" height="30" rx="2" fill="#5a1230" opacity=".09"/>` : '')
  + (icon ? mini(icon, 50, 63, 28) : '') + '<path d="M26 42V82" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".4"/>'
  + `<rect x="21" y="12" width="58" height="16" rx="4.5" fill="${lid}" filter="url(#v2)"/>`
/** Konservendose */
export const can = ({ label, icon = '', band = '#ffffff' }) => sh(50, 92, 32)
  + p('M18 22V82C18 89 32 94 50 94S82 89 82 82V22Z', '#c9ced6', 'v4')
  + p('M18 30C24 36 76 36 82 30V78C76 85 24 85 18 78Z', label, 'v4') + `<path d="M18 33C24 39 76 39 82 33V36C76 42 24 42 18 36Z" fill="${band}" opacity=".7"/>`
  + el(50, 21, 32, 9, '#dfe3e9', 0, 'weiss1') + el(50, 21, 26, 6.5, '#b9c0ca') + el(50, 22, 22, 5, '#d3d8df')
  + (icon ? el(50, 61, 18, 18, '#fffaf0') + mini(icon, 50, 61, 27) : '')
/** Papiertüte (Mehl, Zucker …) */
export const bag = ({ color, icon = '', band = '#e2574f' }) => sh(50, 92, 31)
  + p('M22 24L27 14H73L78 24V86Q78 92 72 92H28Q22 92 22 86Z', color, 'v4') + `<path d="M22 24H78" stroke="#5a1230" stroke-width="1.2" opacity=".2"/><path d="M27 14H73L78 24H22Z" fill="#fff" opacity=".35"/>`
  + `<path d="M22 32H78V39H22Z" fill="${band}"/>` + (icon ? el(50, 64, 21, 20, '#fff', 0, '', 'opacity=".75"') + mini(icon, 50, 64, 31) : '')
/** Becher mit Deckelfolie (Joghurt, Sahne …) */
export const cup = ({ color = '#fbfaf7', band = '#5b8fd0', icon = '', lid = '#e9edf3' }) => sh(50, 92, 27)
  + p('M19 26H81L74 86Q73 93 66 93H34Q27 93 26 86Z', color, 'weiss') + `<path d="M21 42H79L75.5 74H24.5Z" fill="${band}"/><path d="M71 42H79L75.5 74H68Z" fill="#5a1230" opacity=".13"/>`
  + (icon ? mini(icon, 50, 58, 27) : '') + p('M15 20Q50 14 85 20L87 27Q50 33 13 27Z', lid, 'weiss1') + l('M84 23L91 18', '#cfd6e0', 3)
/** Papierpäckchen (Backpulver …) */
export const sachet = ({ color, icon = '', top = '#ffffff' }) => sh(50, 90, 28)
  + p('M24 12L29 15L34 12L39 15L44 12L50 15L56 12L61 15L66 12L71 15L76 12V88L71 85L66 88L61 85L56 88L50 85L44 88L39 85L34 88L29 85L24 88Z', color, 'v2')
  + `<path d="M24 24H76V34H24Z" fill="${top}" opacity=".85"/>` + (icon ? el(50, 60, 18, 18, '#fffaf0') + mini(icon, 50, 60, 27) : '')
/** Gewürzglas mit Streudeckel */
export const spice = (color, grob = true) => sh(50, 92, 23) + p('M30 30H70V84Q70 92 62 92H38Q30 92 30 84Z', '#e6edf1', 'weiss1') + p('M33 42H67V83Q67 89 61 89H39Q33 89 33 83Z', color, grob ? 'koernig' : 'v4')
  + '<path d="M36 36V82" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".45"/><rect x="28" y="12" width="44" height="20" rx="5" fill="#4b4650" filter="url(#v2)"/>' + [38, 46, 54, 62].map((x) => el(x, 15.5, 1.6, 1, '#1f1c22')).join('')
/** Vakuumbeutel um ein Bild */
export const vac = (icon) => sh(50, 90, 36) + `<rect x="8" y="14" width="84" height="74" rx="8" fill="#dbe7f0" filter="url(#weiss1)"/>` + mini(icon, 50, 53, 66)
  + '<rect x="8" y="14" width="84" height="74" rx="8" fill="#eaf4fb" opacity=".22"/><path d="M8 24H92" stroke="#9fb6c6" stroke-width="1.6" stroke-dasharray="3 2"/>' + l('M18 34L30 78M80 32L74 50', '#fff', 3, 'opacity=".55"')
/** Blatt von (0,0) nach oben */
export const leaf = (color, { w = 10, h = 30, vein = '#ffffff', f = 'v2', jag = false } = {}) =>
  p(jag ? `M0 0C${-w} ${-h * 0.1} ${-w * 0.5} ${-h * 0.3} ${-w} ${-h * 0.35}C${-w * 1.3} ${-h * 0.55} ${-w * 0.5} ${-h * 0.6} ${-w * 0.8} ${-h * 0.8}Q${-w * 0.3} ${-h * 0.8} 0 ${-h}Q${w * 0.3} ${-h * 0.8} ${w * 0.8} ${-h * 0.8}C${w * 0.5} ${-h * 0.6} ${w * 1.3} ${-h * 0.55} ${w} ${-h * 0.35}C${w * 0.5} ${-h * 0.3} ${w} ${-h * 0.1} 0 0Z`
    : `M0 0C${-w * 1.3} ${-h * 0.3} ${-w} ${-h * 0.8} 0 ${-h}C${w} ${-h * 0.8} ${w * 1.3} ${-h * 0.3} 0 0Z`, color, f) + l(`M0 0V${-h * 0.82}`, vein, 1.1, 'opacity=".45"')
export const at = (inner, x, y, rot = 0, s = 1) => g(inner, { t: `translate(${x} ${y}) rotate(${rot}) scale(${s})` })
