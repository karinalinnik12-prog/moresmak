import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useCart } from '../cart/CartContext'
import Logo from './Logo'
import Icon from './Icon'
import MobileMenu from './MobileMenu'

export default function Header() {
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const { count } = useCart()
  const [params] = useSearchParams()
  const urlQuery = params.get('q') ?? ''

  // Поле пошуку відображає поточний запит з адреси сторінки.
  useEffect(() => setQuery(urlQuery), [urlQuery])

  const closeMenu = useCallback(() => setMenuOpen(false), [])

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `/catalog?q=${encodeURIComponent(q)}` : '/catalog')
  }

  return (
    <header className="header">
      <div className="container header__inner">
        <button
          type="button"
          className="header__burger"
          aria-label="Відкрити меню"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        >
          <Icon name="menu" size={24} />
        </button>
        <Logo showSlogan />
        <form className="search" role="search" onSubmit={onSubmit}>
          <Icon name="search" size={20} className="search__icon" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Що бажаєте знайти?"
            aria-label="Пошук товарів"
          />
        </form>
        <div className="header__actions">
          <button className="action action--fav" type="button">
            <Icon name="heart" size={26} />
            <span>Обране</span>
          </button>
          <button className="action action--user" type="button">
            <Icon name="user" size={26} />
            <span>Вхід</span>
          </button>
          <Link to="/cart" className="action action--cart" aria-label={`Кошик, товарів: ${count}`}>
            <Icon name="cart" size={26} />
            {count > 0 && <span className="action__badge">{count}</span>}
            <span>Кошик</span>
          </Link>
        </div>
      </div>
      <MobileMenu open={menuOpen} onClose={closeMenu} />
    </header>
  )
}
