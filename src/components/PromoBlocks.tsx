import { Link } from 'react-router-dom'
import { siteConfig } from '../config/site'
import Icon from './Icon'

/** Ілюстрація: маяк на пагорбі зі світлом, птахами й хвилями (SVG у коді, без завантаження картинок). */
function LighthouseArt() {
  return (
    <svg className="promo__art-lighthouse" viewBox="0 0 150 235" aria-hidden="true">
      <defs>
        <radialGradient id="promo-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff3b0" stopOpacity=".95" />
          <stop offset="1" stopColor="#fff3b0" stopOpacity="0" />
        </radialGradient>
        <clipPath id="promo-tower">
          <path d="M74 78h26l8 104H66z" />
        </clipPath>
      </defs>
      <path d="M18 92q5-5 10 0q5-5 10 0" fill="none" stroke="#3d6f9e" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M40 118q4-4 8 0q4-4 8 0" fill="none" stroke="#3d6f9e" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M87 58L10 34v40z" fill="#fff3b0" opacity=".35" />
      <circle cx="87" cy="58" r="30" fill="url(#promo-glow)" />
      <path d="M73 50q14-18 28 0z" fill="#0a2a4a" />
      <path d="M87 32v-6" stroke="#0a2a4a" strokeWidth="2" strokeLinecap="round" />
      <rect x="76" y="50" width="22" height="16" rx="1" fill="#ffd45e" stroke="#0a2a4a" strokeWidth="2" />
      <path d="M83 50v16M91 50v16" stroke="#0a2a4a" strokeWidth="1.5" />
      <rect x="68" y="66" width="38" height="5" rx="1" fill="#0a2a4a" />
      <path d="M70 66v-5M76 66v-5M98 66v-5M104 66v-5M70 61h34" stroke="#0a2a4a" strokeWidth="1.4" />
      <rect x="72" y="71" width="30" height="7" fill="#e9f2fa" stroke="#0a2a4a" strokeWidth="1.6" />
      <path d="M74 78h26l8 104H66z" fill="#ffffff" />
      <g clipPath="url(#promo-tower)" fill="#123f6e">
        <rect x="60" y="96" width="60" height="18" />
        <rect x="60" y="134" width="60" height="18" />
      </g>
      <path d="M74 78h26l8 104H66z" fill="none" stroke="#0a2a4a" strokeWidth="2" strokeLinejoin="round" />
      <rect x="83.5" y="120" width="7" height="10" rx="3.5" fill="#8ec1ea" stroke="#0a2a4a" strokeWidth="1.4" />
      <path d="M81 180v-12a6 6 0 0 1 12 0v12" fill="#0a2a4a" />
      <path d="M10 235C22 208 42 188 60 180Q86 174 114 179C128 183 141 192 150 199V235Z" fill="#2c6bb0" />
      <path d="M60 180Q86 174 114 179" fill="none" stroke="#0a2a4a" strokeWidth="2" strokeLinecap="round" />
      <path d="M40 235C50 214 66 203 84 199L102 196C118 198 134 206 150 213V235Z" fill="#3f86cc" />
      <path d="M50 200l14-9M112 188l16 7M78 212l12-6" stroke="#a9d4f2" strokeWidth="1.6" strokeLinecap="round" opacity=".75" />
      <path d="M0 214c14-8 26 6 40 0s26 6 40 0 26 6 40 0 20 6 30 2v19H0z" fill="#7dbce9" />
      <path d="M0 224c14-7 26 5 40 0s26 5 40 0 26 5 40 0 20 5 30 2v9H0z" fill="#b9dcf5" />
      <path d="M4 212c8-4 14-3 20 1M46 213c8-4 14-3 20 1" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export function DeliveryPromo() {
  return (
    <div className="promo promo--delivery">
      <h3 className="promo__title promo__title--dark">Доставка та самовивіз</h3>
      <svg className="promo__wave" viewBox="0 0 150 10" fill="none" stroke="#5aa9e0" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M2 6c8-6 16 6 24 0s16 6 24 0 16 6 24 0 16 6 24 0 16 6 24 0 16 6 24 0" />
      </svg>
      <ul className="promo__list">
        <li>
          <svg className="promo__ico" viewBox="0 0 44 44" fill="none" stroke="#0a2a4a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M7 17h30" />
            <path d="M8.5 9h27L38 17c0 2.8-2.2 4.5-4.5 4.5S29 19.8 29 17c0 2.8-2.2 4.5-4.5 4.5S20 19.8 20 17c0 2.8-2.2 4.5-4.5 4.5S11 19.8 11 17c0 2.8-2.2 4.5-4.5 4.5S6 17 6 17z" />
            <path d="M9 22v13h26V22" />
            <path d="M18 35v-8h8v8" />
            <path d="M14 9v8M22 9v8M30 9v8" />
          </svg>
          <span>
            <strong>Самовивіз у вівторок і п’ятницю</strong>
            <span className="promo__sub">{siteConfig.address}</span>
          </span>
        </li>
        <li>
          {/* Спрощений знак Нової пошти (червоні стрілки) */}
          <svg className="promo__ico" viewBox="0 0 44 44" fill="#e2231a" aria-hidden="true">
            <path d="M22 4l7 8h-4.2v6.5h-5.6V12H15z" />
            <path d="M22 40l-7-8h4.2v-6.5h5.6V32H29z" />
            <path d="M4 22l8-7v14z" />
            <path d="M40 22l-8-7v14z" />
          </svg>
          <span>
            <strong>Доставка Новою поштою</strong>
            <span className="promo__sub">по всій Україні</span>
          </span>
        </li>
      </ul>
      <Link to="/delivery" className="btn btn--navy">
        Детальніше <Icon name="arrowRight" size={16} />
      </Link>
      <LighthouseArt />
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
