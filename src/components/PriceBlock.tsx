import type { Product, ProductVariant } from '../data/types'
import { currencySymbol } from '../utils/format'

/** Відсоток знижки. Для товарів з фасуванням знижка не діє. */
export function discountPercent(p: Pick<Product, 'price' | 'oldPrice' | 'variants'>): number {
  if (p.variants?.length) return 0
  return p.oldPrice && p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0
}

interface Props {
  product: Product
  large?: boolean
  /** Обране фасування (сторінка товару). Без нього для товарів з фасуванням показується «від X». */
  variant?: ProductVariant
}

/** Ціна товару. За наявності знижки показує стару ціну закресленою і напис про акцію. */
export default function PriceBlock({ product, large, variant }: Props) {
  const fmt = (n: number) => n.toLocaleString('uk-UA')
  const sym = currencySymbol(product.currency)

  if (product.variants?.length) {
    return (
      <div className={`price${large ? ' price--large' : ''}`}>
        <div className="price__now">
          {variant ? (
            <>
              {fmt(variant.price)} {sym}
              <small>/{variant.label}</small>
            </>
          ) : (
            <>
              від {fmt(product.price)} {sym}
            </>
          )}
        </div>
      </div>
    )
  }

  const percent = discountPercent(product)
  return (
    <div className={`price${large ? ' price--large' : ''}${percent ? ' price--sale' : ''}`}>
      {percent > 0 && product.oldPrice && (
        <div className="price__old">
          <s>
            {fmt(product.oldPrice)} {sym}
          </s>
          <span className="price__save">Діє знижка −{percent}%</span>
        </div>
      )}
      <div className="price__now">
        {fmt(product.price)} {sym}
        <small>/{product.unit}</small>
      </div>
    </div>
  )
}
