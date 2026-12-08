import { Link } from 'react-router-dom'
import Breadcrumbs from '../components/Breadcrumbs'
import Icon from '../components/Icon'
import { useCart } from '../cart/CartContext'
import { formatMoney, formatTotals } from '../utils/format'

export default function Cart() {
  const { lines, count, totals, setQty, remove, clear } = useCart()

  return (
    <div className="container cart">
      <Breadcrumbs items={[{ label: 'Кошик' }]} />
      <h1 className="catalog__title">Кошик</h1>

      {lines.length === 0 ? (
        <div className="empty">
          <div className="empty__emoji" aria-hidden="true">
            🛒
          </div>
          <h2>Кошик порожній</h2>
          <p>Додайте товари з каталогу, щоб оформити замовлення.</p>
          <Link to="/catalog" className="btn btn--navy">
            Перейти до каталогу
          </Link>
        </div>
      ) : (
        <div className="cart__layout">
          <ul className="cart__list">
            {lines.map(({ key, product, variant, unitPrice, qty, total: lineTotal }) => (
              <li key={key} className="cart__line">
                <Link to={`/product/${product.slug}`} className="cart__img" aria-hidden="true" tabIndex={-1}>
                  {product.imageUrl ? <img src={product.imageUrl} alt="" loading="lazy" decoding="async" /> : <span>{product.emoji}</span>}
                </Link>
                <div className="cart__info">
                  <Link to={`/product/${product.slug}`} className="cart__name">
                    {product.name}
                    {product.note && <span className="card__note"> {product.note}</span>}
                    {variant && <span className="card__note"> ({variant.label})</span>}
                  </Link>
                  {product.isPreorder && <div className="card__stock is-preorder"><i /> Під замовлення</div>}
                  <div className="cart__unit">
                    {formatMoney(unitPrice, product.currency)} / {variant ? variant.label : product.unit}
                  </div>
                </div>
                <div className="stepper" role="group" aria-label={`Кількість: ${product.name}`}>
                  <button type="button" onClick={() => setQty(key, qty - 1)} aria-label="Зменшити кількість">
                    −
                  </button>
                  <span aria-live="polite">{qty}</span>
                  <button type="button" onClick={() => setQty(key, qty + 1)} aria-label="Збільшити кількість">
                    +
                  </button>
                </div>
                <div className="cart__sum">{formatMoney(lineTotal, product.currency)}</div>
                <button type="button" className="cart__remove" aria-label={`Видалити: ${product.name}`} onClick={() => remove(key)}>
                  <Icon name="close" size={18} />
                </button>
              </li>
            ))}
          </ul>

          <aside className="summary">
            <h2>Разом</h2>
            <div className="summary__row">
              <span>Товарів</span>
              <strong>{count}</strong>
            </div>
            <div className="summary__row summary__row--total">
              <span>До сплати</span>
              <strong>{formatTotals(totals.uah, totals.usd)}</strong>
            </div>
            <Link to="/checkout" className="btn btn--orange btn--wide">
              Оформити замовлення <Icon name="arrowRight" size={16} />
            </Link>
            <button type="button" className="summary__clear" onClick={clear}>
              Очистити кошик
            </button>
          </aside>
        </div>
      )}
    </div>
  )
}
