import { useId } from 'react'

/**
 * Gusto-Logo: weißer Topf mit Kraut auf einer Kachel mit dem Verlauf Rot → Lila (wie public/icon.svg).
 * Die PWA-Icons (public/icon-*.png, favicon-32.png, apple-touch-icon.png) rendert scripts/icons.cjs daraus.
 */
export function Logo({ size = 40 }: { size?: number }) {
  const id = useId()
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Gusto" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2543D" />
          <stop offset=".55" stopColor="#BB3B80" />
          <stop offset="1" stopColor="#7438B4" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill={`url(#${id})`} />
      <path d="M24 20c-1-6 2-10 9-11 0 6-3 10-9 11z" fill="#BFF0B4" />
      <path d="M23 20c-1-4-4-6-9-5 1 4 4 6 9 5z" fill="#fff" opacity=".85" />
      <path d="M12 24H36V30A8 8 0 0 1 28 38H20A8 8 0 0 1 12 30Z" fill="#fff" />
      <rect x="9" y="20.5" width="30" height="5" rx="2.5" fill="#fff" />
    </svg>
  )
}

/** Gustos Topf mit Gemüse: wandert beim Einkaufen den Laufweg entlang (ShoppingPath) */
export function ShopPot({ size = 64 }: { size?: number }) {
  const id = useId()
  return (
    <svg className="shop-pot" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#E2543D" />
          <stop offset="1" stopColor="#7C3DBC" />
        </linearGradient>
      </defs>
      {/* Salat, Baguette, Möhre */}
      <path d="M16 46C6 30 16 12 30 16 40 6 54 20 46 46Z" fill="#6CBB5A" />
      <path d="M30 46C27 34 28 26 31 20" fill="none" stroke="#3F8A35" strokeWidth="3" strokeLinecap="round" />
      <rect x="42" y="2" width="17" height="52" rx="8.5" fill="#E3A457" transform="rotate(8 50 28)" />
      <path d="M48 14l9 4M47 25l9 4" stroke="#B87A32" strokeWidth="3" strokeLinecap="round" />
      <path d="M76 14c4-6 9-8 13-7-1 5-4 8-9 11 5-2 9-2 12 1-4 4-9 4-15 2z" fill="#4FA044" />
      <path d="M64 50L72 18C76 15 83 19 82 24L74 50Z" fill="#F08A2C" />
      {/* Topf */}
      <rect x="1" y="55" width="14" height="9" rx="4.5" fill="#A53268" />
      <rect x="85" y="55" width="14" height="9" rx="4.5" fill="#A53268" />
      <path d="M12 46H88V76A22 22 0 0 1 66 98H34A22 22 0 0 1 12 76Z" fill={`url(#${id})`} />
      <rect x="7" y="40" width="86" height="12" rx="6" fill="#C9455A" />
      <path d="M22 62H58" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".4" />
    </svg>
  )
}
