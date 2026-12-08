import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { isSupabaseConfigured, startedAsRecovery, supabase } from '../data/supabase'

export interface AuthResult {
  error?: string
  /** Реєстрація пройшла, але потрібне підтвердження пошти. */
  confirm?: boolean
}

interface AuthApi {
  user: User | null
  loading: boolean
  configured: boolean
  /** Клієнт перейшов за посиланням для відновлення пароля. */
  recovery: boolean
  displayName: string
  signUp: (data: { name: string; phone: string; email: string; password: string }) => Promise<AuthResult>
  signIn: (email: string, password: string) => Promise<AuthResult>
  signOut: () => Promise<void>
  sendReset: (email: string) => Promise<AuthResult>
  setPassword: (password: string) => Promise<AuthResult>
}

const AuthContext = createContext<AuthApi | null>(null)

/** Зрозумілі українські повідомлення замість технічних помилок. */
function humanize(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login')) return 'Невірний email або пароль.'
  if (m.includes('already registered') || m.includes('already been registered')) return 'Цей email уже зареєстровано. Увійдіть або відновіть пароль.'
  if (m.includes('password') && (m.includes('least') || m.includes('weak') || m.includes('short'))) return 'Пароль занадто простий. Використайте щонайменше 8 символів.'
  if (m.includes('rate limit') || m.includes('too many') || m.includes('seconds')) return 'Забагато спроб. Зачекайте трохи й спробуйте ще раз.'
  if (m.includes('email') && m.includes('invalid')) return 'Перевірте адресу електронної пошти.'
  if (m.includes('not confirmed')) return 'Підтвердіть пошту за листом, який ми надіслали.'
  return 'Не вдалося виконати дію. Спробуйте ще раз.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(Boolean(supabase))
  const [recovery, setRecovery] = useState(startedAsRecovery)

  useEffect(() => {
    if (!supabase) return
    let alive = true
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      setUser(data.session?.user ?? null)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (event === 'SIGNED_OUT') setRecovery(false)
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const signUp = useCallback<AuthApi['signUp']>(async ({ name, phone, email, password }) => {
    if (!supabase) return { error: 'Реєстрація тимчасово недоступна.' }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: name.trim(), phone: phone.trim() } },
    })
    if (error) return { error: humanize(error.message) }
    return data.session ? {} : { confirm: true }
  }, [])

  const signIn = useCallback<AuthApi['signIn']>(async (email, password) => {
    if (!supabase) return { error: 'Вхід тимчасово недоступний.' }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    return error ? { error: humanize(error.message) } : {}
  }, [])

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut()
  }, [])

  const sendReset = useCallback<AuthApi['sendReset']>(async (email) => {
    if (!supabase) return { error: 'Відновлення тимчасово недоступне.' }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    return error ? { error: humanize(error.message) } : {}
  }, [])

  const setPassword = useCallback<AuthApi['setPassword']>(async (password) => {
    if (!supabase) return { error: 'Зміна пароля тимчасово недоступна.' }
    const { error } = await supabase.auth.updateUser({ password })
    if (!error) setRecovery(false)
    return error ? { error: humanize(error.message) } : {}
  }, [])

  const value = useMemo<AuthApi>(
    () => ({
      user,
      loading,
      configured: isSupabaseConfigured,
      recovery,
      displayName: String(user?.user_metadata?.name ?? '').trim() || user?.email?.split('@')[0] || '',
      signUp,
      signIn,
      signOut,
      sendReset,
      setPassword,
    }),
    [user, loading, recovery, signUp, signIn, signOut, sendReset, setPassword],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthApi {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth має використовуватися всередині AuthProvider')
  return ctx
}
