import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../data/types'
import { useCart } from '../cart/CartContext'
import Icon from './Icon'

interface Props {
  product: Product
  className?: string
  /** Обране фасування. */
  variantId?: string
  /** На картці каталогу для товару з фасуванням замість додавання відкриваємо сторінку товару. */
  chooseVariantLink?: boolean
}

export default function AddToCartButton({ product, className = 'btn btn--navy btn--block', variantId, chooseVariantLink }: Props) {
  const { add } = useCart()
  const [added, setAdded] = useState(false)

  useEffect(() => {
    if (!added) return
    const t = window.setTimeout(() => setAdded(false), 1400)
    return () => window.clearTimeout(t)
  }, [added])

  const hasVariants = Boolean(product.variants?.length)

  if (hasVariants && chooseVariantLink && product.inStock) {
    return (
      <Link to={`/product/${product.slug}`} className={className}>
        Обрати фасування
      </Link>
    )
  }

  return (
    <button
      type="button"
      className={className}
      disabled={!product.inStock || (hasVariants && !variantId)}
      onClick={() => {
        add(product, 1, variantId)
        setAdded(true)
      }}
    >
      <Icon name={added ? 'check' : 'cart'} size={18} /> {added ? 'Додано' : 'Додати в кошик'}
    </button>
  )
}
