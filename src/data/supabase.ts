// Клієнт Supabase. Використовується лише публічний anon-ключ. Секрети (токен бота,
// service role) на фронтенді відсутні.
import { createClient } from '@supabase/supabase-js'

const URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '')
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(URL && KEY)

/** Сторінку відкрито за посиланням «відновити пароль». Запам’ятовуємо до того, як клієнт очистить адресу. */
export const startedAsRecovery =
  typeof window !== 'undefined' && /type=recovery/.test(window.location.hash + window.location.search)

/** Клієнт для входу, реєстрації та кабінету. null, якщо Supabase не налаштований. */
export const supabase = isSupabaseConfigured
  ? createClient(URL!, KEY!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null

// Нові ключі формату sb_publishable_… не є JWT: їх передають лише в apikey.
// Старий anon-ключ (JWT, eyJ…) додатково йде в Authorization.
const headers = (): Record<string, string> =>
  KEY!.startsWith('eyJ') ? { apikey: KEY!, Authorization: `Bearer ${KEY}` } : { apikey: KEY! }

export async function sbSelect<T>(path: string): Promise<T> {
  const res = await fetch(`${URL}/rest/v1/${path}`, { headers: headers() })
  if (!res.ok) throw new Error(`Supabase ${res.status}`)
  return (await res.json()) as T
}

/** Виклик Edge Function. Якщо клієнт увійшов, передаємо його токен, щоб замовлення потрапило в кабінет. */
export async function sbFunction<T>(name: string, body: unknown, accessToken?: string): Promise<T> {
  const res = await fetch(`${URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: {
      ...headers(),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(`Function ${name}: ${res.status}`)
  return (await res.json()) as T
}
