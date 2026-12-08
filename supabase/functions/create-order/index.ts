import { db, esc, isValidPickupDate, money, notifyAdmins, PAYMENT_LABELS, pickupText, totalsText } from '../_shared/common.ts'

const cors = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
  'access-control-allow-methods': 'POST, OPTIONS',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } })

interface Payload {
  customer: { name: string; phone: string }
  delivery: { method: 'pickup' | 'nova-poshta'; pickupDate?: string; city?: string; branch?: string }
  payment?: string
  comment?: string
  items: { productId: string; variantId?: string | null; qty: number }[]
}


function makeNumber() {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  const rnd = Math.floor(Math.random() * 9000 + 1000)
  return `MS-${String(d.getFullYear()).slice(2)}${p(d.getMonth() + 1)}${p(d.getDate())}-${rnd}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'method' }, 405)

  let b: Payload
  try {
    b = await req.json()
  } catch {
    return json({ error: 'bad_json' }, 400)
  }

  const name = String(b.customer?.name ?? '').trim()
  const phone = String(b.customer?.phone ?? '').trim()
  const method = b.delivery?.method
  const items = Array.isArray(b.items) ? b.items : []

  if (name.length < 2 || name.length > 100) return json({ error: 'name' }, 400)
  if (!/^\+380\d{9}$/.test(phone)) return json({ error: 'phone' }, 400)
  if (method !== 'pickup' && method !== 'nova-poshta') return json({ error: 'method' }, 400)
  if (method === 'nova-poshta' && (!b.delivery.city?.trim() || !b.delivery.branch?.trim())) {
    return json({ error: 'np' }, 400)
  }
  if (method === 'pickup' && !isValidPickupDate(b.delivery.pickupDate)) return json({ error: 'pickup' }, 400)
  const payment = String(b.payment ?? '')
  const allowed = method === 'pickup' ? ['cash-on-pickup', 'card-transfer'] : ['cod', 'card-transfer']
  if (!allowed.includes(payment)) return json({ error: 'payment' }, 400)
  if (items.length === 0 || items.length > 100) return json({ error: 'items' }, 400)
  for (const i of items) {
    if (
      typeof i.productId !== 'string' ||
      (i.variantId != null && typeof i.variantId !== 'string') ||
      !Number.isInteger(i.qty) ||
      i.qty < 1 ||
      i.qty > 99
    ) {
      return json({ error: 'items' }, 400)
    }
  }

  // Якщо клієнт увійшов, прив’язуємо замовлення до його кабінету. Токен перевіряє сам Supabase Auth.
  let userId: string | null = null
  const bearer = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (bearer.startsWith('eyJ')) {
    const { data: u } = await db.auth.getUser(bearer)
    userId = u?.user?.id ?? null
  }

  // Ціни беремо з БД, а не з клієнта.
  const ids = items.map((i) => i.productId)
  const { data: prods, error: pe } = await db
    .from('products')
    .select('id,name,note,unit,price,currency,in_stock,is_preorder,is_visible,product_variants(id,label,price)')
    .in('id', ids)
  if (pe) return json({ error: 'db' }, 500)

  const lines = []
  let total = 0 // сума в гривнях
  let totalUsd = 0 // сума в доларах
  const preorderNames: string[] = [] // позиції «Під замовлення» (для позначки в сповіщенні)
  for (const i of items) {
    const p = prods?.find((x) => x.id === i.productId)
    if (!p || !p.is_visible || !p.in_stock) return json({ error: 'unavailable', productId: i.productId }, 409)
    const variants = ((p as { product_variants?: { id: string; label: string; price: number | string }[] }).product_variants ?? [])
    const base = p.note ? `${p.name} ${p.note}` : p.name
    let price = Number(p.price)
    let lineName = base
    if (variants.length > 0) {
      // У товару є фасування: потрібне саме воно, ціну беремо з варіанта.
      const v = variants.find((x) => x.id === i.variantId)
      if (!v) return json({ error: 'unavailable', productId: i.productId }, 409)
      price = Number(v.price)
      lineName = `${base} (${v.label})`
    } else if (i.variantId) {
      return json({ error: 'unavailable', productId: i.productId }, 409)
    }
    const currency = (p as { currency?: string }).currency === 'USD' ? 'USD' : 'UAH'
    if (currency === 'USD') totalUsd += price * i.qty
    else total += price * i.qty
    if ((p as { is_preorder?: boolean }).is_preorder) preorderNames.push(lineName)
    lines.push({
      product_id: p.id,
      name: lineName,
      unit: p.unit,
      price,
      currency,
      qty: i.qty,
    })
  }
  total = Math.round(total * 100) / 100
  totalUsd = Math.round(totalUsd * 100) / 100

  const number = makeNumber()
  const { data: order, error: oe } = await db
    .from('orders')
    .insert({
      number,
      customer_name: name,
      customer_phone: phone,
      delivery_method: method,
      pickup_date: method === 'pickup' ? (b.delivery.pickupDate ?? null) : null,
      np_city: method === 'nova-poshta' ? b.delivery.city!.trim().slice(0, 100) : null,
      np_branch: method === 'nova-poshta' ? b.delivery.branch!.trim().slice(0, 150) : null,
      payment_method: payment,
      user_id: userId,
      comment: b.comment?.trim().slice(0, 500) || null,
      total,
      total_usd: totalUsd,
    })
    .select('id')
    .single()
  if (oe || !order) return json({ error: 'db' }, 500)

  const { error: ie } = await db.from('order_items').insert(lines.map((l) => ({ ...l, order_id: order.id })))
  if (ie) {
    await db.from('orders').delete().eq('id', order.id)
    return json({ error: 'db' }, 500)
  }

  const delivery =
    method === 'pickup'
      ? `Самовивіз (${pickupText(b.delivery.pickupDate!)})`
      : `Нова пошта: ${esc(b.delivery.city!.trim())}, ${esc(b.delivery.branch!.trim())}`
  const text =
    `🛒 <b>Нове замовлення ${number}</b>\n\n` +
    `👤 ${esc(name)}\n📞 ${phone}\n🚚 ${delivery}\n💳 Оплата: ${PAYMENT_LABELS[payment]}\n\n` +
    lines
      .map((l) => `• ${esc(l.name)} × ${l.qty} = ${money(l.price * l.qty, l.currency)}${preorderNames.includes(l.name) ? ' ⏳ під замовлення' : ''}`)
      .join('\n') +
    `\n\n<b>Разом: ${totalsText(total, totalUsd)}</b>` +
    (b.comment?.trim() ? `\n\n💬 ${esc(b.comment.trim().slice(0, 500))}` : '')

  try {
    await notifyAdmins(text)
  } catch (e) {
    console.error('notify failed', e) // замовлення вже збережено
  }

  return json({ number, total, totalUsd })
})
