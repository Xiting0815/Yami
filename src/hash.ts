/** kurze Prüfsumme (2× FNV-1a 32 Bit) */
export function hashText(s: string): string {
  let a = 0x811c9dc5
  let b = 0x01000193 ^ s.length
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i)
    a = Math.imul(a ^ c, 0x01000193)
    b = Math.imul(b ^ c, 0x5bd1e995) ^ (b >>> 15)
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36)
}

const photoKeys = new Map<string, string>()
/** Prüfsumme eines Fotos (gemerkt: der Abgleich fragt bei jedem Lauf nach allen) */
export function photoKey(image: string): string {
  let k = photoKeys.get(image)
  if (!k) photoKeys.set(image, (k = hashText(image)))
  return k
}
