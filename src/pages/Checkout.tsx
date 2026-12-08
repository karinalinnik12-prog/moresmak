import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import Breadcrumbs from '../components/Breadcrumbs'
import Icon from '../components/Icon'
import { useCart } from '../cart/CartContext'
import { siteConfig } from '../config/site'
import Combobox from '../components/Combobox'
import { getBranches, searchCities, type NpOption } from '../data/novaposhta'
import { paymentLabels, submitOrder, toOrderItems, type DeliveryMethod, type PaymentMethod } from '../data/orders'
import { formatIsoUk, formatMoney, formatTotals, pickupOptions } from '../utils/format'
import { normalizePhone } from '../utils/phone'
import { useAuth } from '../auth/AuthContext'

interface Errors {
  name?: string
  phone?: string
  city?: string
  branch?: string
}

export default function Checkout() {
  const { lines, totals, clear } = useCart()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [method, setMethod] = useState<DeliveryMethod>('pickup')
  const [payment, setPayment] = useState<PaymentMethod>('cash-on-pickup')
  const [city, setCity] = useState('')
  const [cityOpt, setCityOpt] = useState<NpOption | null>(null)
  const [cityOptions, setCityOptions] = useState<NpOption[]>([])
  const [cityLoading, setCityLoading] = useState(false)
  const [branch, setBranch] = useState('')
  const [branchOpt, setBranchOpt] = useState<NpOption | null>(null)
  const [branches, setBranches] = useState<NpOption[]>([])
  const [branchLoading, setBranchLoading] = useState(false)
  // Якщо API Нової пошти недоступне, поля лишаються текстовими.
  const [npDown, setNpDown] = useState(false)
  const [comment, setComment] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const pickups = pickupOptions()
  const [pickupIso, setPickupIso] = useState(pickups[0].iso)
  const { user } = useAuth()

  // Залогінений клієнт: підставляємо ім’я й телефон з профілю (лише в порожні поля).
  useEffect(() => {
    if (!user) return
    const meta = user.user_metadata ?? {}
    setName((v) => v || String(meta.name ?? ''))
    setPhone((v) => v || String(meta.phone ?? ''))
  }, [user])

  // Варіанти оплати залежать від способу отримання; при зміні отримання оплата скидається на типову.
  const paymentOptions: PaymentMethod[] = method === 'pickup' ? ['cash-on-pickup', 'card-transfer'] : ['cod', 'card-transfer']
  const chooseMethod = (m: DeliveryMethod) => {
    setMethod(m)
    setPayment(m === 'pickup' ? 'cash-on-pickup' : 'cod')
  }

  // Підказки міст: пошук після 2+ символів із невеликою затримкою.
  useEffect(() => {
    if (method !== 'nova-poshta' || npDown || cityOpt || city.trim().length < 2) {
      setCityOptions([])
      return
    }
    let alive = true
    setCityLoading(true)
    const t = window.setTimeout(() => {
      searchCities(city.trim())
        .then((o) => alive && setCityOptions(o))
        .catch(() => alive && setNpDown(true))
        .finally(() => alive && setCityLoading(false))
    }, 300)
    return () => {
      alive = false
      window.clearTimeout(t)
    }
  }, [city, cityOpt, method, npDown])

  // Після вибору міста завантажуємо всі його відділення й поштомати.
  useEffect(() => {
    if (!cityOpt) {
      setBranches([])
      return
    }
    let alive = true
    setBranchLoading(true)
    getBranches(cityOpt.id)
      .then((o) => alive && setBranches(o))
      .catch(() => alive && setNpDown(true))
      .finally(() => alive && setBranchLoading(false))
    return () => {
      alive = false
    }
  }, [cityOpt])

  const branchQuery = branchOpt ? '' : branch.trim().toLocaleLowerCase('uk')
  const branchOptions = branches.filter((b) => !branchQuery || b.label.toLocaleLowerCase('uk').includes(branchQuery)).slice(0, 80)

  if (lines.length === 0 && !busy) return <Navigate to="/cart" replace />

  const validate = (): Errors => {
    const e: Errors = {}
    if (name.trim().length < 2) e.name = 'Вкажіть ім’я'
    if (!normalizePhone(phone)) e.phone = 'Введіть номер у форматі 0XX XXX XX XX'
    if (method === 'nova-poshta') {
      if (npDown) {
        if (city.trim().length < 2) e.city = 'Вкажіть місто'
        if (branch.trim().length < 1) e.branch = 'Вкажіть відділення або поштомат'
      } else {
        if (!cityOpt) e.city = 'Оберіть місто зі списку'
        else if (!branchOpt) e.branch = 'Оберіть відділення зі списку'
      }
    }
    return e
  }

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault()
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length > 0) return

    setBusy(true)
    setFailed(false)
    try {
      const order = await submitOrder({
        customer: { name: name.trim(), phone: normalizePhone(phone)! },
        delivery:
          method === 'pickup'
            ? { method, pickupDate: pickupIso }
            : { method, city: (cityOpt?.label ?? city).trim(), branch: (branchOpt?.label ?? branch).trim() },
        payment,
        comment: comment.trim() || undefined,
        items: toOrderItems(lines),
        total: totals.uah,
        totalUsd: totals.usd,
      })
      clear()
      navigate(`/order/${order.number}`, { replace: true })
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <div className="container checkout">
      <Breadcrumbs items={[{ label: 'Кошик', to: '/cart' }, { label: 'Оформлення замовлення' }]} />
      <h1 className="catalog__title">Оформлення замовлення</h1>

      <form className="cart__layout" onSubmit={onSubmit} noValidate>
        <div className="checkout__form">
          <fieldset className="panel">
            <legend>Контактні дані</legend>
            <label className="field">
              <span>Ім’я *</span>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setErrors((p) => ({ ...p, name: undefined }))
                }}
                autoComplete="name"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'err-name' : undefined}
              />
              {errors.name && (
                <em id="err-name" className="field__error">
                  {errors.name}
                </em>
              )}
            </label>
            <label className="field">
              <span>Телефон *</span>
              <input
                type="tel"
                inputMode="tel"
                placeholder="0XX XXX XX XX"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value)
                  setErrors((p) => ({ ...p, phone: undefined }))
                }}
                autoComplete="tel"
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? 'err-phone' : undefined}
              />
              {errors.phone && (
                <em id="err-phone" className="field__error">
                  {errors.phone}
                </em>
              )}
            </label>
          </fieldset>

          <fieldset className="panel">
            <legend>Отримання</legend>
            <label className={`option${method === 'pickup' ? ' is-active' : ''}`}>
              <input type="radio" name="method" checked={method === 'pickup'} onChange={() => chooseMethod('pickup')} />
              <span>
                <strong>Самовивіз (вівторок і п’ятниця)</strong>
                <small>{siteConfig.address}</small>
              </span>
            </label>
            {method === 'pickup' && (
              <div className="checkout__np">
                {pickups.map((p) => (
                  <label key={p.iso} className={`option${pickupIso === p.iso ? ' is-active' : ''}`}>
                    <input type="radio" name="pickupDay" checked={pickupIso === p.iso} onChange={() => setPickupIso(p.iso)} />
                    <span>
                      <strong>
                        {p.weekday}, {formatIsoUk(p.iso)}
                      </strong>
                      <small>{p.time}</small>
                    </span>
                  </label>
                ))}
              </div>
            )}
            <label className={`option${method === 'nova-poshta' ? ' is-active' : ''}`}>
              <input
                type="radio"
                name="method"
                checked={method === 'nova-poshta'}
                onChange={() => chooseMethod('nova-poshta')}
              />
              <span>
                <strong>Доставка Новою поштою</strong>
                <small>По всій Україні, у відділення або поштомат</small>
              </span>
            </label>

            {method === 'nova-poshta' && !npDown && (
              <div className="checkout__np">
                <Combobox
                  label="Місто *"
                  placeholder="Почніть вводити назву міста"
                  value={city}
                  options={cityOptions}
                  loading={cityLoading}
                  error={errors.city}
                  hint={city.trim().length < 2 ? 'Введіть щонайменше 2 літери' : 'Нічого не знайдено'}
                  autoComplete="off"
                  onInput={(text) => {
                    setCity(text)
                    setCityOpt(null)
                    setBranch('')
                    setBranchOpt(null)
                    setErrors((p) => ({ ...p, city: undefined }))
                  }}
                  onSelect={(o) => {
                    setCity(o.label)
                    setCityOpt(o)
                    setBranch('')
                    setBranchOpt(null)
                    setErrors((p) => ({ ...p, city: undefined }))
                  }}
                />
                <Combobox
                  label="Відділення або поштомат *"
                  placeholder={cityOpt ? 'Оберіть або введіть номер' : 'Спочатку оберіть місто'}
                  value={branch}
                  options={branchOptions}
                  loading={branchLoading}
                  disabled={!cityOpt}
                  error={errors.branch}
                  hint="Нічого не знайдено"
                  onInput={(text) => {
                    setBranch(text)
                    setBranchOpt(null)
                    setErrors((p) => ({ ...p, branch: undefined }))
                  }}
                  onSelect={(o) => {
                    setBranch(o.label)
                    setBranchOpt(o)
                    setErrors((p) => ({ ...p, branch: undefined }))
                  }}
                />
              </div>
            )}
            {method === 'nova-poshta' && npDown && (
              <div className="checkout__np">
                <label className="field">
                  <span>Місто *</span>
                  <input
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value)
                      setErrors((p) => ({ ...p, city: undefined }))
                    }}
                    autoComplete="address-level2"
                    aria-invalid={!!errors.city}
                  />
                  {errors.city && <em className="field__error">{errors.city}</em>}
                </label>
                <label className="field">
                  <span>Відділення або поштомат *</span>
                  <input
                    placeholder="Напр., Відділення №12"
                    value={branch}
                    onChange={(e) => {
                      setBranch(e.target.value)
                      setErrors((p) => ({ ...p, branch: undefined }))
                    }}
                    aria-invalid={!!errors.branch}
                  />
                  {errors.branch && <em className="field__error">{errors.branch}</em>}
                </label>
              </div>
            )}
          </fieldset>

          <fieldset className="panel">
            <legend>Оплата</legend>
            {paymentOptions.map((p) => (
              <label key={p} className={`option${payment === p ? ' is-active' : ''}`}>
                <input type="radio" name="payment" checked={payment === p} onChange={() => setPayment(p)} />
                <span>
                  <strong>{paymentLabels[p]}</strong>
                  {p === 'card-transfer' && <small>Реквізити надішле менеджер після підтвердження замовлення</small>}
                </span>
              </label>
            ))}
          </fieldset>

          <fieldset className="panel">
            <legend>Коментар</legend>
            <label className="field">
              <span className="sr-only">Коментар до замовлення</span>
              <textarea
                rows={3}
                placeholder="Побажання до замовлення (необов’язково)"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={500}
              />
            </label>
          </fieldset>
        </div>

        <aside className="summary">
          <h2>Ваше замовлення</h2>
          <ul className="summary__items">
            {lines.map(({ key, product, variant, qty, total: lineTotal }) => (
              <li key={key}>
                <span>
                  {product.name}
                  {variant ? ` (${variant.label})` : ''} <small>× {qty}</small>
                </span>
                <strong>{formatMoney(lineTotal, product.currency)}</strong>
              </li>
            ))}
          </ul>
          <div className="summary__row summary__row--total">
            <span>До сплати</span>
            <strong>{formatTotals(totals.uah, totals.usd)}</strong>
          </div>
          {failed && (
            <p className="field__error" role="alert">
              Не вдалося оформити замовлення. Спробуйте ще раз.
            </p>
          )}
          <button type="submit" className="btn btn--orange btn--wide" disabled={busy}>
            {busy ? 'Оформлюємо…' : 'Підтвердити замовлення'} <Icon name="arrowRight" size={16} />
          </button>
          <Link to="/cart" className="summary__clear">
            Повернутися до кошика
          </Link>
        </aside>
      </form>
    </div>
  )
}
