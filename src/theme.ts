/** Darstellung: „Wie Handy“ (system) · Hell · Dunkel. Setzt data-theme/color-scheme auf <html> und die Farbe der Statusleiste. */
export type Appearance = 'system' | 'light' | 'dark'

export const APPEARANCES: { value: Appearance; label: string }[] = [
  { value: 'system', label: 'Wie Handy' },
  { value: 'light', label: 'Hell' },
  { value: 'dark', label: 'Dunkel' },
]

/** Statusleisten-Farbe = Hintergrund der Kopfzeile (hell `--bg`, dunkel Schwarz) */
const BAR = { light: '#fff8f2', dark: '#000000' }

export function isAppearance(x: unknown): x is Appearance {
  return x === 'system' || x === 'light' || x === 'dark'
}

export function applyAppearance(a: Appearance) {
  const root = document.documentElement
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')
  const resolved = a === 'system' ? (darkQuery.matches ? 'dark' : 'light') : a
  root.dataset.theme = resolved
  root.style.colorScheme = resolved
  // „Wie Handy“: beide Meta-Tags mit media wie in index.html; manuell: beide auf die gewählte Farbe
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
  metas.forEach((m) => {
    const dark = m.media.includes('dark')
    m.content = a === 'system' ? (dark ? BAR.dark : BAR.light) : BAR[a]
  })
}
