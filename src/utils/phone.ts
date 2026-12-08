/** Приймає 0XXXXXXXXX або 380XXXXXXXXX (з пробілами, дужками, дефісами). Повертає +380XXXXXXXXX. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, '')
  if (/^380\d{9}$/.test(digits)) return `+${digits}`
  if (/^0\d{9}$/.test(digits)) return `+38${digits}`
  return null
}
