import { Link } from 'react-router-dom'
import { getCategoriesSync } from '../data/repository'
import Icon from './Icon'

export default function NavBar() {
  const categories = getCategoriesSync()
  return (
    <nav className="navbar" aria-label="Категорії">
      <div className="container navbar__inner">
        <Link to="/catalog" className="navbar__catalog">
          <Icon name="menu" size={22} />
          <span>Каталог товарів</span>
          <Icon name="chevronDown" size={16} />
        </Link>
        <ul className="navbar__list">
          {categories.map((c) => (
            <li key={c.id}>
              <Link to={`/category/${c.slug}`} className="navbar__link">
                <span className="navbar__emoji" aria-hidden="true">
                  {c.emoji}
                </span>
                <span>{c.menuName}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}
