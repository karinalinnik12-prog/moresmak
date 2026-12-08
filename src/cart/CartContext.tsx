import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getProductsSync } from '../data/repository'
import type { Product, ProductVariant } from '../data/types'

const STORAGE_KEY = 'more-i-smak.cart.v1'
const MAX_QTY = 99

interface StoredItem {
  productId: string
  variantId?: string // фасування; відсутнє для товарів без фасування
  qty: number
}

export interface CartLine {
  /** Унікальний ключ позиції: товар + фасування. */
  key: string
  product: Product
  variant?: ProductVariant
  qty: number
  /** Ціна за одну одиницю (упаковку) з урахуванням фасування. */
  unitPrice: number
  total: number
}

interface CartApi {
  lines: CartLine[]
  count: number
  /** Підсумок окремо в гривнях і в доларах (товари можуть мати різну валюту). */
  totals: { uah: number; usd: number }
  add: (product: Product, qty?: number, variantId?: string) => void
  setQty: (key: string, qty: number) => void
  remove: (key: string) => void
  clear: () => void
}

const CartContext = createContext<CartApi | null>(null)

const keyOf = (i: { productId: string; variantId?: string }) => `${i.productId}:${i.variantId ?? ''}`

function load(): StoredItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (i): i is StoredItem =>
        typeof i?.productId === 'string' &&
        Number.isInteger(i?.qty) &&
        i.qty > 0 &&
        (i.variantId === undefined || typeof i.variantId === 'string'),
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

  const add = useCallback((product: Product, qty = 1, variantId?: string) => {
    const item = { productId: product.id, variantId }
    setItems((prev) => {
      const found = prev.find((i) => keyOf(i) === keyOf(item))
      if (found) {
        return prev.map((i) => (keyOf(i) === keyOf(item) ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i))
      }
      return [...prev, { ...item, qty: Math.min(MAX_QTY, qty) }]
    })
  }, [])

  const setQty = useCallback((key: string, qty: number) => {
    setItems((prev) =>
      qty <= 0
        ? prev.filter((i) => keyOf(i) !== key)
        : prev.map((i) => (keyOf(i) === key ? { ...i, qty: Math.min(MAX_QTY, qty) } : i)),
    )
  }, [])

  const remove = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => keyOf(i) !== key))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo<CartApi>(() => {
    const products = getProductsSync()
    // Позиції, яких уже немає в каталозі (або змінилось фасування), у кошик не потрапляють.
    const lines: CartLine[] = items.flatMap((i) => {
      const product = products.find((p) => p.id === i.productId)
      if (!product) return []
      const hasVariants = Boolean(product.variants?.length)
      const variant = i.variantId ? product.variants?.find((v) => v.id === i.variantId) : undefined
      if (hasVariants !== Boolean(variant)) return []
      const unitPrice = variant ? variant.price : product.price
      return [{ key: keyOf(i), product, variant, qty: i.qty, unitPrice, total: unitPrice * i.qty }]
    })
    return {
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      totals: {
        uah: lines.filter((l) => l.product.currency !== 'USD').reduce((s, l) => s + l.total, 0),
        usd: lines.filter((l) => l.product.currency === 'USD').reduce((s, l) => s + l.total, 0),
      },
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
