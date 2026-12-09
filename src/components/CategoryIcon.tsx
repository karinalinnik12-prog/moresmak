import type { ReactNode } from 'react'

/** Сніжинка: 6 променів із відгалуженнями (обчислюємо координати, щоб вона була симетричною). */
function snowflake(): ReactNode {
  const c = 16
  const arms = [0, 60, 120, 180, 240, 300].map((deg) => (deg * Math.PI) / 180)
  const p = (r: number, a: number) => [c + r * Math.cos(a), c + r * Math.sin(a)]
  const f = (n: number) => n.toFixed(2)
  const d = arms
    .map((a) => {
      const [x1, y1] = p(12, a)
      const [bx, by] = p(7.5, a)
      const [l1x, l1y] = [bx + 4 * Math.cos(a + Math.PI / 4), by + 4 * Math.sin(a + Math.PI / 4)]
      const [l2x, l2y] = [bx + 4 * Math.cos(a - Math.PI / 4), by + 4 * Math.sin(a - Math.PI / 4)]
      return `M${c} ${c}L${f(x1)} ${f(y1)}M${f(bx)} ${f(by)}L${f(l1x)} ${f(l1y)}M${f(bx)} ${f(by)}L${f(l2x)} ${f(l2y)}`
    })
    .join('')
  return <path d={d} />
}

/** Білі лінійні іконки категорій у стилі меню. Ключ: slug категорії. */
const icons: Record<string, ReactNode> = {
  // Морепродукти: креветка збоку (голова зліва, вусики назад, хвіст підвернутий)
  moreprodukty: (
    <>
      <path d="M8.5 12.8C14 9.2 22.6 9.4 26.6 14.6C29.4 18.4 27 23.6 22 25.4" />
      <path d="M10 17.6C14.4 15.2 19.8 15.2 22.4 18C24 19.8 23.2 22 20.8 22.6" />
      <path d="M8.5 12.8L4.2 14.8L10 17.6" />
      <path d="M20.8 22.6L17.4 23.6L14.4 22L14.8 27L17.6 25.9L22 25.4" />
      <path d="M14.2 11L14.8 15.9M19 10.3L18.8 15.4M23.6 11.8L21.6 16.5M26.6 18.4L23 19.6" />
      <path d="M7.6 13.4C9 8.4 13.6 5.6 20 5.2M6.6 14C6.2 9.4 9.4 6.2 13.8 4.8" />
      <path d="M11.2 17.4L9.6 21.2M13.6 16.6L12.6 20.6M16.2 16.1L15.8 19.8" />
      <circle cx="9.2" cy="14.4" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  // Ікра: піала з кульками
  ikra: (
    <>
      <path d="M4.500 18.500h23c0 5.500-5 9-11.500 9s-11.500-3.500-11.500-9z" />
      <circle cx="10.500" cy="14.500" r="2" />
      <circle cx="16" cy="12.500" r="2" />
      <circle cx="21.500" cy="14.500" r="2" />
      <circle cx="13.200" cy="9.500" r="1.700" />
      <circle cx="18.800" cy="9.500" r="1.700" />
    </>
  ),
  // Риба
  ryba: (
    <>
      <path d="M3.500 16c3.500-6 10-8 15.500-4.500L26 8.500v15l-7-3.500C13.500 23.500 7 22 3.500 16z" />
      <circle cx="9.500" cy="14.200" r="0.900" fill="currentColor" />
      <path d="M15 12.500c1 2.200 1 4.800 0 7" />
    </>
  ),
  // Напівфабрикати: сніжинка
  napivfabrykaty: snowflake(),
  // Ковбаси
  kovbasy: (
    <g transform="rotate(-35 16 16)">
      <rect x="3" y="10.500" width="26" height="11" rx="5.500" />
      <path d="M9 10.500v11M23 10.500v11" />
      <path d="M2 16h2M28 16h2" />
    </g>
  ),
  // Молочні продукти: широкий шматок сиру з хвилястим краєм і дірками
  syry: (
    <>
      <path d="M4.5 15L23.5 5.8L28 15" />
      <path d="M4.5 15H28V25.5H4.5C6.3 24.3 6.3 22.5 4.5 21.2C2.9 20 3 17.6 4.5 15z" />
      <circle cx="11.2" cy="19.6" r="1.7" />
      <circle cx="18.2" cy="19.4" r="1.7" />
      <path d="M13.6 25.5a1.7 1.7 0 0 1 3.4 0" />
      <circle cx="22.8" cy="11" r="0.9" />
    </>
  ),
  // Соуси та олія: пляшка з кришечкою й гілочкою оливи всередині
  'sousy-olii': (
    <>
      <rect x="13.2" y="2.8" width="5.6" height="3.2" rx="0.8" />
      <path d="M14.2 6v3.4L10.8 13.6V26.6a2 2 0 0 0 2 2h6.4a2 2 0 0 0 2-2V13.6L17.8 9.4V6" />
      <path d="M15.6 26C15.6 22.4 16.6 19.4 18.6 17.4" />
      <path d="M15.8 22.4c-2.4 0.2-3.6-1.6-3.4-3.4 1.9-0.1 3.3 1.2 3.4 3.4z" />
      <path d="M16.9 19.4c0-2.2 1.4-3.3 3-3.3 0.1 1.8-1.1 3.2-3 3.3z" />
    </>
  ),
  // Бакалія: широка банка з кришкою й віконцем, усередині оливки
  bakaliia: (
    <>
      <rect x="7.5" y="5" width="17" height="4.2" rx="1.2" />
      <path d="M9.2 9.2v2.2h13.6V9.2" />
      <path d="M8.4 11.4h15.2a2 2 0 0 1 2 2V25.4a3 3 0 0 1-3 3H9.4a3 3 0 0 1-3-3V13.4a2 2 0 0 1 2-2z" />
      <rect x="10" y="15.2" width="12" height="9" rx="1.6" />
      <ellipse cx="14" cy="19.4" rx="2" ry="1.3" transform="rotate(-25 14 19.4)" />
      <ellipse cx="18.2" cy="20.6" rx="2" ry="1.3" transform="rotate(20 18.2 20.6)" />
    </>
  ),
  // Інше: подарунок
  inshe: (
    <>
      <path d="M5 14.500h22v13H5z" />
      <path d="M4 10.500h24v4H4z" />
      <path d="M16 10.500v17" />
      <path d="M16 10.500C12 10.500 9 8.500 9 6.500S12 3.500 16 10.500zM16 10.500c4 0 7-2 7-4s-3-3-7 4z" />
    </>
  ),
}

interface Props {
  slug: string
  /** Якщо іконки для категорії немає, показуємо емодзі. */
  fallback?: string
  size?: number
}

export function hasCategoryIcon(slug: string): boolean {
  return slug in icons
}

export default function CategoryIcon({ slug, fallback, size = 30 }: Props) {
  const icon = icons[slug]
  if (!icon) return <span className="navbar__emoji" aria-hidden="true">{fallback}</span>
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icon}
    </svg>
  )
}
