import type { Product } from '../data/types'

/** Статус наявності: «В наявності», «Під замовлення» або «Немає в наявності» (останній сильніший за решту). */
export default function StockStatus({ product }: { product: Pick<Product, 'inStock' | 'isPreorder'> }) {
  const state = !product.inStock ? 'out' : product.isPreorder ? 'preorder' : 'in'
  const label = state === 'out' ? 'Немає в наявності' : state === 'preorder' ? 'Під замовлення' : 'В наявності'
  return (
    <div className={`card__stock${state === 'out' ? ' is-out' : state === 'preorder' ? ' is-preorder' : ''}`}>
      <i /> {label}
    </div>
  )
}
