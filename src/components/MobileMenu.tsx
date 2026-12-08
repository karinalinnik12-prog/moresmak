import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { getCategoriesSync } from '../data/repository'
import { siteConfig } from '../config/site'
import { useAuth } from '../auth/AuthContext'
import Logo from './Logo'
import Icon from './Icon'

interface Props {
  open: boolean
  onClose: () => void
}

export default function MobileMenu({ open, onClose }: Props) {
  const categories = getCategoriesSync()
  const { user } = useAuth()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  return (
    <div className={`drawer${open ? ' is-open' : ''}`} aria-hidden={!open}>
      <div className="drawer__backdrop" onClick={onClose} />
      <aside className="drawer__panel" role="dialog" aria-label="Меню">
        <div className="drawer__head">
          <Logo />
          <button type="button" className="drawer__close" aria-label="Закрити меню" onClick={onClose}>
            <Icon name="close" size={22} />
          </button>
        </div>
        <Link to="/catalog" className="btn btn--navy drawer__catalog" onClick={onClose}>
          Каталог товарів <Icon name="arrowRight" size={16} />
        </Link>
        <ul className="drawer__list">
          {categories.map((c) => (
            <li key={c.id}>
              <Link to={`/category/${c.slug}`} onClick={onClose}>
                <span aria-hidden="true">{c.emoji}</span> {c.name}
              </Link>
            </li>
          ))}
        </ul>
        <ul className="drawer__info">
          <li>
            <Link to="/favorites" onClick={onClose}>
              <Icon name="heart" size={16} /> Обране
            </Link>
          </li>
          <li>
            <Link to={user ? '/account' : '/login'} onClick={onClose}>
              <Icon name="user" size={16} /> {user ? 'Кабінет' : 'Вхід / Реєстрація'}
            </Link>
          </li>
          <li>
            <Link to="/about" onClick={onClose}>Про магазин</Link>
          </li>
          <li>
            <Link to="/delivery" onClick={onClose}>Доставка</Link>
          </li>
          <li>
            <Link to="/contacts" onClick={onClose}>Контакти</Link>
          </li>
        </ul>
        <p className="drawer__addr">
          <Icon name="pin" size={14} /> {siteConfig.address}
          <br />
          {siteConfig.pickup}
        </p>
      </aside>
    </div>
  )
}
