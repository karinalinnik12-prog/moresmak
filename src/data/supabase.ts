// Мінімальний клієнт PostgREST / Edge Functions без зовнішніх залежностей.
// Використовується лише публічний anon-ключ. Секрети (токен бота, service role)
// на фронтенді відсутні.

const URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '')
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(URL && KEY)

// Нові ключі формату sb_publishable_… не є JWT: їх передають лише в apikey.
// Старий anon-ключ (JWT, eyJ…) додатково йде в Authorization.
const headers = (): Record<string, string> =>
  KEY!.startsWith('eyJ') ? { apikey: KEY!, Authorization: `Bearer ${KEY}` } : { apikey: KEY! }

export async function sbSelect<T>(path: string): Promise<T> {
  const res = await fetch(`${URL}/rest/v1/${path}`, { headers: headers() })
  if (!res.ok) throw new Error(`Supabase ${res.status}`)
  return (await res.json()) as T
}

export async function sbFunction<T>(name: string, body: unknown): Promise<T> {
  const res = await fetch(`${URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: { ...headers(), 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Function ${name}: ${res.status}`)
  return (await res.json()) as T
}
