import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import Breadcrumbs from '../components/Breadcrumbs'
import Icon from '../components/Icon'
import { useAuth } from '../auth/AuthContext'
import { useFavorites } from '../favorites/FavoritesContext'
import { paymentLabels, type PaymentMethod } from '../data/orders'
import { getProductsSync } from '../data/repository'
import { supabase } from '../data/supabase'
import { formatMoney, formatTotals, pickupLabel } from '../utils/format'
import { siteConfig } from '../config/site'

interface OrderItemRow {
  name: string
  unit: string
  price: number | string
  qty: number
  product_id: string | null
  currency: string | null
}

interface OrderRow {
  id: string
  number: string
  created_at: string
  delivery_method: 'pickup' | 'nova-poshta'
  pickup_date: string | null
  np_city: string | null
  np_branch: string | null
  payment_method: string | null
  comment: string | null
  total: number | string
  total_usd: number | string | null
  order_items: OrderItemRow[]
}

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('uk-UA', { timeZone: 'Europe/Kyiv', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })

/** Мініатюра товару із замовлення: фото з каталогу або емодзі, якщо товар уже видалено. */
function Thumb({ image, emoji, label }: { image?: string; emoji?: string; label: string }) {
  return (
    <span className="thumb" title={label}>
      {image ? <img src={image} alt="" loading="lazy" /> : <span aria-hidden="true">{emoji ?? '🛒'}</span>}
    </span>
  )
}

export default function Account() {
  const { user, loading, displayName, signOut } = useAuth()
  const [orders, setOrders] = useState<OrderRow[] | null>(null)
  const [error, setError] = useState(false)

  // Фото й емодзі товарів беремо з каталогу за ідентифікатором товару.
  const productsById = useMemo(() => new Map(getProductsSync().map((p) => [p.id, p])), [])
  const { ids: favIds } = useFavorites()
  // Обрані товари, які ще є в каталозі.
  const favProducts = favIds.map((id) => productsById.get(id)).filter((p): p is NonNullable<typeof p> => Boolean(p))

  useEffect(() => {
    if (!user || !supabase) return
    let alive = true
    supabase
      .from('orders')
      .select(
        'id,number,created_at,delivery_method,pickup_date,np_city,np_branch,payment_method,comment,total,total_usd,order_items(name,unit,price,qty,product_id,currency)',
      )
      .order('created_at', { ascending: false })
      .then(({ data, error: err }) => {
        if (!alive) return
        if (err) setError(true)
        else setOrders((data ?? []) as unknown as OrderRow[])
      })
    return () => {
      alive = false
    }
  }, [user])

  if (loading) return null
  if (!user) return <Navigate to="/login" replace />

  const phone = String(user.user_metadata?.phone ?? '')
  const thumbOf = (i: OrderItemRow) => {
    const p = i.product_id ? productsById.get(i.product_id) : undefined
    return { image: p?.imageUrl, emoji: p?.emoji }
  }

  return (
    <div className="container account">
      <Breadcrumbs items={[{ label: 'Кабінет' }]} />
      <h1 className="catalog__title">Кабінет</h1>

      <div className="panel account__profile">
        <div className="account__who">
          <span className="account__avatar" aria-hidden="true">
            <Icon name="user" size={30} />
          </span>
          <div>
            <strong>{displayName}</strong>
            <div>{user.email}</div>
            {phone && <div>{phone}</div>}
          </div>
        </div>
        <button type="button" className="btn btn--navy" onClick={() => signOut()}>
          <Icon name="logout" size={16} /> Вийти
        </button>
      </div>

      <h2 className="account__title">Обране</h2>
      {favProducts.length === 0 ? (
        <div className="panel">
          <p>Натисніть серце на товарі, щоб додати його в обране. Воно збережеться в кабінеті й буде на будь-якому вашому пристрої.</p>
          <Link to="/catalog" className="btn btn--navy">
            Перейти до каталогу
          </Link>
        </div>
      ) : (
        <Link to="/favorites" className="panel account__favs">
          <span className="account__thumbs">
            {favProducts.slice(0, 6).map((p) => (
              <Thumb key={p.id} image={p.imageUrl} emoji={p.emoji} label={p.name} />
            ))}
            {favProducts.length > 6 && <span className="thumb thumb--more">+{favProducts.length - 6}</span>}
          </span>
          <span className="account__meta">
            <strong>Обрані товари: {favProducts.length}</strong>
            <span>Усі обрані</span>
          </span>
          <Icon name="chevronRight" size={20} />
        </Link>
      )}

      <h2 className="account__title">Історія замовлень</h2>
      {error ? (
        <p className="field__error" role="alert">
          Не вдалося завантажити замовлення. Оновіть сторінку або спробуйте пізніше.
        </p>
      ) : orders === null ? (
        <p>Завантажуємо…</p>
      ) : orders.length === 0 ? (
        <div className="panel">
          <p>Замовлень поки немає. Нові замовлення, зроблені після входу, з’являться тут.</p>
          <Link to="/catalog" className="btn btn--navy">
            Перейти до каталогу
          </Link>
        </div>
      ) : (
        <div className="account__orders">
          {orders.map((o) => {
            const shown = o.order_items.slice(0, 4)
            const rest = o.order_items.length - shown.length
            return (
              <details key={o.id} className="panel account__order">
                <summary>
                  <span className="account__thumbs">
                    {shown.map((i, idx) => (
                      <Thumb key={idx} {...thumbOf(i)} label={i.name} />
                    ))}
                    {rest > 0 && <span className="thumb thumb--more">+{rest}</span>}
                  </span>
                  <span className="account__meta">
                    <span className="account__num">{o.number}</span>
                    <span>{formatDateTime(o.created_at)}</span>
                  </span>
                  <strong>{formatTotals(Number(o.total), Number(o.total_usd ?? 0))}</strong>
                </summary>
                <p>
                  {o.delivery_method === 'pickup'
                    ? `Самовивіз: ${siteConfig.address}${o.pickup_date ? `, ${pickupLabel(o.pickup_date)}` : ''}`
                    : `Нова пошта: ${o.np_city ?? ''}, ${o.np_branch ?? ''}`}
                </p>
                {o.payment_method && <p>Оплата: {paymentLabels[o.payment_method as PaymentMethod] ?? o.payment_method}</p>}
                <ul className="account__items">
                  {o.order_items.map((i, idx) => (
                    <li key={idx}>
                      <Thumb {...thumbOf(i)} label={i.name} />
                      <span className="account__item-name">
                        {i.name} <small>× {i.qty}</small>
                      </span>
                      <strong>{formatMoney(Number(i.price) * i.qty, i.currency ?? 'UAH')}</strong>
                    </li>
                  ))}
                </ul>
                {o.comment && <p>Коментар: {o.comment}</p>}
              </details>
            )
          })}
        </div>
      )}
    </div>
  )
}
