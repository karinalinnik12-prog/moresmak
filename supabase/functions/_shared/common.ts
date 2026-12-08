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
