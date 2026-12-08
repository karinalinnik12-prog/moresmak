import { Link } from 'react-router-dom'
import { siteConfig } from '../config/site'
import Icon from './Icon'

export function DeliveryPromo() {
  return (
    <div className="promo promo--delivery">
      <h3 className="promo__title promo__title--dark">Доставка та самовивіз</h3>
      <ul className="promo__list">
        <li>
          <span className="promo__ico" aria-hidden="true">
            🏪
          </span>
          <span>
            <strong>Самовивіз щоп’ятниці</strong>
            <br />
            {siteConfig.address}
          </span>
        </li>
        <li>
          <span className="promo__ico" aria-hidden="true">
            📦
          </span>
          <span>
            <strong>Доставка Новою поштою</strong>
            <br />
            по всій Україні
          </span>
        </li>
      </ul>
      <Link to="/delivery" className="btn btn--navy">
        Детальніше <Icon name="arrowRight" size={16} />
      </Link>
      <svg className="promo__lighthouse" viewBox="0 0 60 110" aria-hidden="true">
        <path d="M22 100 26 40h8l4 60Z" fill="#fff" />
        <path d="M24 56h13l-1 12H23Zm-2 28h17l-1 12H21Z" fill="#e5484d" />
        <rect x="24" y="28" width="12" height="12" fill="#ffd166" />
        <path d="M21 28h18l-9-12Z" fill="#0d3560" />
        <path d="M10 104h42l4 6H6Z" fill="#7aa6c9" />
      </svg>
    </div>
  )
}

export function CtaStrip() {
  return (
    <section className="container">
      <div className="cta">
        <h3 className="cta__title">
          Смачні рішення
          <br />
          для вашого столу
        </h3>
        <ul className="cta__list">
          {['Свіжа продукція', 'Вигідні ціни', 'Швидка доставка'].map((t) => (
            <li key={t}>
              <span className="cta__check">
                <Icon name="check" size={14} />
              </span>
              {t}
            </li>
          ))}
        </ul>
        <Link to="/catalog" className="btn btn--orange">
          Перейти до каталогу <Icon name="arrowRight" size={16} />
        </Link>
      </div>
    </section>
  )
}
