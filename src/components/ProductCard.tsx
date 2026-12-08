import { Link } from 'react-router-dom'
import { useFavorites } from '../favorites/FavoritesContext'
import type { Product } from '../data/types'
import Icon from './Icon'
import AddToCartButton from './AddToCartButton'
import StockStatus from './StockStatus'
import PriceBlock, { discountPercent } from './PriceBlock'

interface Props {
  product: Product
}

export default function ProductCard({ product }: Props) {
  const { has, toggle } = useFavorites()
  const liked = has(product.id)
  const percent = discountPercent(product)
  return (
    <article className={`card${percent > 0 ? ' card--sale' : ''}${product.isDeal ? ' card--deal' : ''}`}>
      {percent > 0 ? (
        <span className="card__badge card__badge--sale">Акція −{percent}%</span>
      ) : product.isDeal ? (
        <span className="card__badge card__badge--deal">Ціна тижня</span>
      ) : (
        product.isNew && <span className="card__badge">Новинка</span>
      )}
      <button
        type="button"
        className={`card__like${liked ? ' is-active' : ''}`}
        aria-label={liked ? 'Прибрати з обраного' : 'Додати в обране'}
        aria-pressed={liked}
        onClick={() => toggle(product.id)}
      >
        <Icon name="heart" size={20} />
      </button>
      <Link to={`/product/${product.slug}`} className="card__img" aria-hidden="true" tabIndex={-1}>
        {product.imageUrl ? <img src={product.imageUrl} alt="" loading="lazy" decoding="async" /> : <span>{product.emoji}</span>}
      </Link>
      <h3 className="card__name">
        <Link to={`/product/${product.slug}`}>
          {product.name}
          {product.note && <span className="card__note"> {product.note}</span>}
        </Link>
      </h3>
      <PriceBlock product={product} />
      <StockStatus product={product} />
      <AddToCartButton product={product} chooseVariantLink />
    </article>
  )
}
