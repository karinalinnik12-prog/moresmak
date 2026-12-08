import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getProductsSync } from '../data/repository'
import type { Product } from '../data/types'

const STORAGE_KEY = 'more-i-smak.cart.v1'
const MAX_QTY = 99

interface StoredItem {
  productId: string
  qty: number
}

export interface CartLine {
  product: Product
  qty: number
  total: number
}

interface CartApi {
  lines: CartLine[]
  count: number
  total: number
  add: (product: Product, qty?: number) => void
  setQty: (productId: string, qty: number) => void
  remove: (productId: string) => void
  clear: () => void
}

const CartContext = createContext<CartApi | null>(null)

function load(): StoredItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (i): i is StoredItem => typeof i?.productId === 'string' && Number.isInteger(i?.qty) && i.qty > 0,
    )
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<StoredItem[]>(load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      /* сховище недоступне — кошик живе лише в пам’яті */
    }
  }, [items])

  const add = useCallback((product: Product, qty = 1) => {
    setItems((prev) => {
      const found = prev.find((i) => i.productId === product.id)
      if (found) {
        return prev.map((i) => (i.productId === product.id ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i))
      }
      return [...prev, { productId: product.id, qty: Math.min(MAX_QTY, qty) }]
    })
  }, [])

  const setQty = useCallback((productId: string, qty: number) => {
    setItems((prev) =>
      qty <= 0
        ? prev.filter((i) => i.productId !== productId)
        : prev.map((i) => (i.productId === productId ? { ...i, qty: Math.min(MAX_QTY, qty) } : i)),
    )
  }, [])

  const remove = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo<CartApi>(() => {
    const products = getProductsSync()
    // Товари, яких уже немає в каталозі або немає в наявності, у кошик не потрапляють.
    const lines: CartLine[] = items.flatMap((i) => {
      const product = products.find((p) => p.id === i.productId)
      return product ? [{ product, qty: i.qty, total: product.price * i.qty }] : []
    })
    return {
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      total: lines.reduce((s, l) => s + l.total, 0),
      add,
      setQty,
      remove,
      clear,
    }
  }, [items, add, setQty, remove, clear])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart(): CartApi {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart має використовуватися всередині CartProvider')
  return ctx
}
