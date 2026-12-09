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
  // «Ціна тижня»: ціна помаранчева (колір значка), навіть якщо діє знижка.
  const deal = product.isDeal ? ' price--deal' : ''

  if (product.variants?.length) {
    // Одне фасування показуємо як звичайну ціну, без «від».
    const shown = variant ?? (product.variants.length === 1 ? product.variants[0] : undefined)
    return (
      <div className={`price${large ? ' price--large' : ''}${deal}`}>
        <div className="price__now">
          {shown ? (
            <>
              {fmt(shown.price)} {sym}
              <small>/{shown.label}</small>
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
    <div className={`price${large ? ' price--large' : ''}${percent ? ' price--sale' : ''}${deal}`}>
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
