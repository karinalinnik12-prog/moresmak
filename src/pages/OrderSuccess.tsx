import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Icon from '../components/Icon'
import { siteConfig } from '../config/site'
import { getOrder, paymentLabels, type Order } from '../data/orders'
import { formatMoney, formatTotals, pickupLabel } from '../utils/format'
import Stub from './Stub'

export default function OrderSuccess() {
  const { number } = useParams()
  const [order, setOrder] = useState<Order | undefined>()
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!number) return
    let alive = true
    getOrder(number).then((o) => {
      if (alive) {
        setOrder(o)
        setLoaded(true)
      }
    })
    return () => {
      alive = false
    }
  }, [number])

  if (!loaded) return null
  if (!order) return <Stub />

  const d = order.delivery
  return (
    <div className="container success">
      <div className="success__badge" aria-hidden="true">
        <Icon name="check" size={36} />
      </div>
      <h1>Дякуємо за замовлення!</h1>
      <p className="success__num">
        Номер замовлення: <strong>{order.number}</strong>
      </p>
      <p className="success__text">Ми зв’яжемося з вами за номером {order.customer.phone}, щоб підтвердити замовлення.</p>

      <div className="panel success__panel">
        <h2>Отримання</h2>
        {d.method === 'pickup' ? (
          <p>
            Самовивіз: {siteConfig.address}
            {d.pickupDate && `, ${pickupLabel(d.pickupDate)}`}
          </p>
        ) : (
          <p>
            Нова пошта: {d.city}, {d.branch}
          </p>
        )}
        {order.payment && (
          <>
            <h2>Оплата</h2>
            <p>{paymentLabels[order.payment]}</p>
          </>
        )}
        <h2>Склад замовлення</h2>
        <ul className="summary__items">
          {order.items.map((i, idx) => (
            <li key={`${i.productId}:${i.variantId ?? ''}:${idx}`}>
              <span>
                {i.name} <small>× {i.qty}</small>
              </span>
              <strong>{formatMoney(i.price * i.qty, i.currency)}</strong>
            </li>
          ))}
        </ul>
        <div className="summary__row summary__row--total">
          <span>Разом</span>
          <strong>{formatTotals(order.total, order.totalUsd)}</strong>
        </div>
      </div>

      <Link to="/" className="btn btn--navy">
        Повернутися на головну
      </Link>
    </div>
  )
}
