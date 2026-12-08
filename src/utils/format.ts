import { siteConfig } from '../config/site'

export const formatPrice = (n: number) => `${n.toLocaleString('uk-UA')} ${siteConfig.currency}`

const months = [
  'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
  'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня',
]

/** Найближча п’ятниця (сьогодні, якщо сьогодні п’ятниця). */
export function nextFriday(from = new Date()): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const diff = (5 - d.getDay() + 7) % 7
  d.setDate(d.getDate() + diff)
  return d
}

export const formatDateUk = (d: Date) => `${d.getDate()} ${months[d.getMonth()]}`
