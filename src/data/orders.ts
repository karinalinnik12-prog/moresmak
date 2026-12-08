import type { CartLine } from '../cart/CartContext'
import { isSupabaseConfigured, sbFunction, supabase } from './supabase'

export type DeliveryMethod = 'pickup' | 'nova-poshta'
export type PaymentMethod = 'cash-on-pickup' | 'cod' | 'card-transfer'

export const paymentLabels: Record<PaymentMethod, string> = {
  'cash-on-pickup': 'Готівкою або карткою при самовивозі',
  cod: 'Накладений платіж (оплата у відділенні)',
  'card-transfer': 'Переказ на картку',
}

export interface OrderItem {
  productId: string
  variantId?: string
  currency?: 'UAH' | 'USD'
  name: string
  unit: string
  price: number
  qty: number
}

export interface Order {
  number: string
  createdAt: string
  customer: { name: string; phone: string }
  delivery: {
    method: DeliveryMethod
    pickupDate?: string // ISO-дата самовивозу (вівторок або п’ятниця)
    city?: string
    branch?: string
  }
  payment?: PaymentMethod
  comment?: string
  items: OrderItem[]
  total: number // сума в гривнях
  totalUsd?: number // сума в доларах (для товарів у $)
}

export type NewOrder = Omit<Order, 'number' | 'createdAt'>

const STORAGE_KEY = 'more-i-smak.orders.v1'

function readAll(): Order[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Order[]) : []
  } catch {
    return []
  }
}

export function toOrderItems(lines: CartLine[]): OrderItem[] {
  return lines.map((l) => {
    const base = l.product.note ? `${l.product.name} ${l.product.note}` : l.product.name
    return {
      productId: l.product.id,
      variantId: l.variant?.id,
      name: l.variant ? `${base} (${l.variant.label})` : base,
      currency: l.product.currency,
      unit: l.product.unit,
      price: l.unitPrice,
      qty: l.qty,
    }
  })
}

function makeNumber(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  const rnd = Math.floor(Math.random() * 900 + 100)
  return `MS-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${rnd}`
}

/**
 * Єдина точка збереження замовлення. Зараз пише в localStorage.
 * На етапі 5 реалізація буде замінена на запис у Supabase
 * (таблиці orders / order_items) з сповіщенням у Telegram.
 */
export async function submitOrder(data: NewOrder): Promise<Order> {
  let number = makeNumber()
  let total = data.total
  let totalUsd = data.totalUsd ?? 0
  if (isSupabaseConfigured) {
    // Сервер сам перераховує ціни з БД, зберігає замовлення і сповіщає в Telegram.
    // Якщо клієнт увійшов, передаємо його токен: замовлення потрапить в історію кабінету.
    const session = supabase ? (await supabase.auth.getSession()).data.session : null
    const res = await sbFunction<{ number: string; total: number; totalUsd?: number }>(
      'create-order',
      {
        customer: data.customer,
        delivery: data.delivery,
        payment: data.payment,
        comment: data.comment,
        items: data.items.map((i) => ({ productId: i.productId, variantId: i.variantId, qty: i.qty })),
      },
      session?.access_token,
    )
    number = res.number
    total = res.total
    totalUsd = res.totalUsd ?? 0
  }
  // Локальна копія потрібна лише для сторінки підтвердження.
  const order: Order = { ...data, total, totalUsd, number, createdAt: new Date().toISOString() }
  const all = readAll()
  all.push(order)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all.slice(-20)))
  return order
}

export async function getOrder(number: string): Promise<Order | undefined> {
  return readAll().find((o) => o.number === number)
}
