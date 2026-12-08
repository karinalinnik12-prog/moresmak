import { siteConfig } from '../config/site'

export const formatPrice = (n: number) => `${n.toLocaleString('uk-UA')} ${siteConfig.currency}`

const months = [
  'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
  'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня',
]

export const formatDateUk = (d: Date) => `${d.getDate()} ${months[d.getMonth()]}`

/** «2026-12-08» → «8 грудня». */
export const formatIsoUk = (iso: string) => `${Number(iso.slice(8, 10))} ${months[Number(iso.slice(5, 7)) - 1]}`

/** Дні самовивозу: вівторок і п’ятниця. Номер дня тижня як у Date.getDay(). */
const PICKUP_DAYS: Record<number, { name: string; endHour: number; time: string }> = {
  2: { name: 'вівторок', endHour: 18, time: '15:00–18:00' },
  5: { name: 'п’ятниця', endHour: 18, time: '13:00–18:00' },
}

export interface PickupOption {
  iso: string // YYYY-MM-DD
  weekday: string
  time: string
}

/** Підпис дня самовивозу за датою: «вівторок, 8 грудня, 15:00–18:00». */
export function pickupLabel(iso: string): string {
  const dow = new Date(`${iso}T12:00:00Z`).getUTCDay()
  const day = PICKUP_DAYS[dow]
  return day ? `${day.name}, ${formatIsoUk(iso)}, ${day.time}` : formatIsoUk(iso)
}

/** Поточна дата й година за київським часом. */
function kyivNow(now: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Kyiv',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  }).formatToParts(now)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  const hour = get('hour') % 24
  return { y: get('year'), m: get('month'), d: get('day'), hour }
}

/**
 * Найближчі дні самовивозу (вівторок і п’ятниця) за київським часом.
 * Якщо сьогодні день самовивозу й вікно ще не закінчилось (до 18:00), сьогодні теж доступний.
 */
export function pickupOptions(now = new Date()): PickupOption[] {
  const { y, m, d, hour } = kyivNow(now)
  const base = Date.UTC(y, m - 1, d, 12)
  const result: PickupOption[] = []
  for (const key of Object.keys(PICKUP_DAYS)) {
    const dow = Number(key)
    const info = PICKUP_DAYS[dow]
    const today = new Date(base).getUTCDay()
    let diff = (dow - today + 7) % 7
    if (diff === 0 && hour >= info.endHour) diff = 7
    result.push({ iso: new Date(base + diff * 86_400_000).toISOString().slice(0, 10), weekday: info.name, time: info.time })
  }
  return result.sort((a, b) => a.iso.localeCompare(b.iso))
}

const SYMBOL: Record<string, string> = { UAH: '₴', USD: '$' }

/** Символ валюти: ₴ або $. */
export const currencySymbol = (currency: string) => SYMBOL[currency] ?? '₴'

/** Сума з символом валюти: «1 200 ₴» або «15 $». */
export const formatMoney = (n: number, currency: string = 'UAH') => `${n.toLocaleString('uk-UA')} ${currencySymbol(currency)}`

/** Підсумок замовлення, у якому можуть бути товари в двох валютах: «1 200 ₴ + 15 $». */
export function formatTotals(uah: number, usd = 0): string {
  const parts: string[] = []
  if (uah > 0 || usd <= 0) parts.push(formatMoney(uah, 'UAH'))
  if (usd > 0) parts.push(formatMoney(usd, 'USD'))
  return parts.join(' + ')
}
