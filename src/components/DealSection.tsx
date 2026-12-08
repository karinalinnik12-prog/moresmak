import type { Product } from '../data/types'
import ProductCard from './ProductCard'

/** Окремий блок «Ціна тижня». Не показується, якщо жоден товар не позначений. */
export default function DealSection({ products }: { products: Product[] }) {
  if (products.length === 0) return null
  return (
    <section className="container deal" aria-labelledby="deal-title">
      <div className="deal__box">
        <div className="deal__head">
          <h2 id="deal-title" className="deal__title">
            <span aria-hidden="true">⭐</span> Ціна тижня
          </h2>
          <p className="deal__sub">Вигідна пропозиція цього тижня</p>
        </div>
        <div className="grid deal__grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  )
}
