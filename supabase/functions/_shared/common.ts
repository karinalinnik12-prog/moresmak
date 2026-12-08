import { createClient } from 'npm:@supabase/supabase-js@2'

export const db = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  { auth: { persistSession: false } },
)

const TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? ''

// deno-lint-ignore no-explicit-any
export async function tg(method: string, body: Record<string, any> = {}) {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  return await res.json()
}

/** Способи оплати замовлення (для повідомлень адмінам). */
export const PAYMENT_LABELS: Record<string, string> = {
  'cash-on-pickup': 'Готівкою або карткою при самовивозі',
  cod: 'Накладений платіж (оплата у відділенні)',
  'card-transfer': 'Переказ на картку (реквізити надіслати клієнту)',
}

/** Дні самовивозу: 2 — вівторок, 5 — п’ятниця (як у Date.getUTCDay). */
const PICKUP_DAYS: Record<number, { name: string; time: string }> = {
  2: { name: 'вівторок', time: '15:00–18:00' },
  5: { name: 'п’ятниця', time: '13:00–18:00' },
}

/** Сьогоднішня дата за київським часом, YYYY-MM-DD. */
export const kyivToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv' }).format(new Date())

/** Дата самовивозу припустима: формат YYYY-MM-DD, вівторок або п’ятниця, не в минулому. */
export function isValidPickupDate(iso: unknown): iso is string {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false
  const d = new Date(`${iso}T12:00:00Z`)
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso) return false
  return d.getUTCDay() in PICKUP_DAYS && iso >= kyivToday()
}

/** «вівторок 15:00–18:00, 08.12.2026» для повідомлень адмінам. */
export function pickupText(iso: string): string {
  const p = PICKUP_DAYS[new Date(`${iso}T12:00:00Z`).getUTCDay()]
  const [y, m, d] = iso.split('-')
  return `${p ? `${p.name} ${p.time}, ` : ''}${d}.${m}.${y}`
}

/** «1200 ₴» або «15 $». */
export const money = (n: number, currency: string = 'UAH') => `${n} ${currency === 'USD' ? '$' : '₴'}`

/** Підсумок з двох валют: «1200 ₴ + 15 $». */
export function totalsText(uah: number, usd = 0): string {
  const parts: string[] = []
  if (uah > 0 || usd <= 0) parts.push(money(uah, 'UAH'))
  if (usd > 0) parts.push(money(usd, 'USD'))
  return parts.join(' + ')
}

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Надіслати повідомлення всім адміністраторам бота. */
export async function notifyAdmins(text: string) {
  const { data } = await db.from('bot_admins').select('chat_id')
  await Promise.all(
    (data ?? []).map((a: { chat_id: number }) =>
      tg('sendMessage', { chat_id: a.chat_id, text, parse_mode: 'HTML' }),
    ),
  )
}

export async function downloadTelegramFile(fileId: string): Promise<Uint8Array> {
  const info = await tg('getFile', { file_id: fileId })
  const path = info?.result?.file_path
  if (!path) throw new Error('getFile failed')
  const res = await fetch(`https://api.telegram.org/file/bot${TOKEN}/${path}`)
  return new Uint8Array(await res.arrayBuffer())
}
