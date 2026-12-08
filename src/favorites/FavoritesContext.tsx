import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/AuthContext'
import { supabase } from '../data/supabase'

const STORAGE_KEY = 'more-i-smak.favorites.v1'

interface FavoritesApi {
  ids: string[]
  count: number
  has: (productId: string) => boolean
  toggle: (productId: string) => void
}

const FavoritesContext = createContext<FavoritesApi | null>(null)

function load(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

/**
 * Обране. Гість: зберігається в браузері. Після входу: зберігається в кабінеті (база), тож
 * однакове на всіх пристроях. При вході обране з браузера об’єднується з обраним у кабінеті.
 */
export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [ids, setIds] = useState<string[]>(load)
  const wasLoggedIn = useRef(false)
  const localRef = useRef(ids)
  localRef.current = ids

  // Копія в браузері (кеш для гостя).
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
    } catch {
      /* сховище недоступне: обране живе лише в пам’яті */
    }
  }, [ids])

  // Вхід: об’єднуємо з обраним у кабінеті. Вихід: очищаємо обране в браузері (спільні комп’ютери).
  useEffect(() => {
    if (!userId) {
      if (wasLoggedIn.current) {
        wasLoggedIn.current = false
        setIds([])
      }
      return
    }
    wasLoggedIn.current = true
    if (!supabase) return
    let alive = true
    supabase
      .from('favorites')
      .select('product_id')
      .then(async ({ data, error }) => {
        if (!alive || error) return
        const server = (data ?? []).map((r) => r.product_id as string)
        const local = localRef.current
        const merged = Array.from(new Set([...server, ...local]))
        setIds(merged)
        const missing = local.filter((id) => !server.includes(id))
        if (missing.length > 0) {
          await supabase!.from('favorites').upsert(missing.map((product_id) => ({ user_id: userId, product_id })), { onConflict: 'user_id,product_id' })
        }
      })
    return () => {
      alive = false
    }
  }, [userId])

  const toggle = useCallback(
    (productId: string) => {
      const adding = !localRef.current.includes(productId)
      setIds((prev) => (prev.includes(productId) ? prev.filter((i) => i !== productId) : [...prev, productId]))
      if (!userId || !supabase) return
      const request = adding
        ? supabase.from('favorites').upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id' })
        : supabase.from('favorites').delete().eq('user_id', userId).eq('product_id', productId)
      request.then(({ error }) => {
        if (error) console.error('Не вдалося зберегти обране', error.message)
      })
    },
    [userId],
  )

  const value = useMemo<FavoritesApi>(
    () => ({ ids, count: ids.length, has: (id) => ids.includes(id), toggle }),
    [ids, toggle],
  )
  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFavorites(): FavoritesApi {
  const ctx = useContext(FavoritesContext)
  if (!ctx) throw new Error('useFavorites має використовуватися всередині FavoritesProvider')
  return ctx
}
