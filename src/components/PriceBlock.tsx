import type { Product } from '../data/types'
import { siteConfig } from '../config/site'

export function discountPercent(p: Pick<Product, 'price' | 'oldPrice'>): number {
  return p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0
}

interface Props {
  product: Product
  large?: boolean
}

/** Ціна товару. За наявності знижки показує стару ціну закресленою і напис про акцію. */
export default function PriceBlock({ product, large }: Props) {
  const percent = discountPercent(product)
  const fmt = (n: number) => n.toLocaleString('uk-UA')
  return (
    <div className={`price${large ? ' price--large' : ''}${percent ? ' price--sale' : ''}`}>
      {percent > 0 && product.oldPrice && (
        <div className="price__old">
          <s>
            {fmt(product.oldPrice)} {siteConfig.currency}
          </s>
          <span className="price__save">Діє знижка −{percent}%</span>
        </div>
      )}
      <div className="price__now">
        {fmt(product.price)} {siteConfig.currency}
        <small>/{product.unit}</small>
      </div>
    </div>
  )
}
