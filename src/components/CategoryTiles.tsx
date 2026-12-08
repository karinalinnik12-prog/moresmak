import { Link } from 'react-router-dom'
import { getCategoriesSync } from '../data/repository'

export default function CategoryTiles() {
  const categories = getCategoriesSync()
  return (
    <section className="container tiles" aria-label="Категорії товарів">
      {categories.map((c) => (
        <Link key={c.id} to={`/category/${c.slug}`} className="tile">
          <span className="tile__img" aria-hidden="true">
            {c.imageUrl ? <img src={c.imageUrl} alt="" loading="lazy" decoding="async" /> : c.emoji}
          </span>
          <span className="tile__name">{c.name}</span>
        </Link>
      ))}
    </section>
  )
}
