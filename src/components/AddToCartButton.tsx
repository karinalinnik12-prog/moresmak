import { useEffect, useState } from 'react'
import type { Product } from '../data/types'
import { useCart } from '../cart/CartContext'
import Icon from './Icon'

interface Props {
  product: Product
  className?: string
}

export default function AddToCartButton({ product, className = 'btn btn--navy btn--block' }: Props) {
  const { add } = useCart()
  const [added, setAdded] = useState(false)

  useEffect(() => {
    if (!added) return
    const t = window.setTimeout(() => setAdded(false), 1400)
    return () => window.clearTimeout(t)
  }, [added])

  return (
    <button
      type="button"
      className={className}
      disabled={!product.inStock}
      onClick={() => {
        add(product)
        setAdded(true)
      }}
    >
      <Icon name={added ? 'check' : 'cart'} size={18} /> {added ? 'Додано' : 'Додати в кошик'}
    </button>
  )
}
