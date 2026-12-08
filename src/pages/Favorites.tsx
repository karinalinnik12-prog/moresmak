import { Link } from 'react-router-dom'
import Breadcrumbs from '../components/Breadcrumbs'
import ProductCard from '../components/ProductCard'
import { useFavorites } from '../favorites/FavoritesContext'
import { getProductsSync } from '../data/repository'

export default function Favorites() {
  const { ids } = useFavorites()
  // Товари, яких уже немає в каталозі, у списку не показуємо.
  const products = getProductsSync().filter((p) => ids.includes(p.id))

  return (
    <div className="container">
      <Breadcrumbs items={[{ label: 'Обране' }]} />
      <h1 className="catalog__title">Обране</h1>
      {products.length === 0 ? (
        <div className="stub">
          <p>Тут з’являться товари, які ви позначите серцем.</p>
          <Link to="/catalog" className="btn btn--navy">
            Перейти до каталогу
          </Link>
        </div>
      ) : (
        <div className="grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}
