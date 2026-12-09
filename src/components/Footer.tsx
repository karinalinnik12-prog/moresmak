import { Link } from 'react-router-dom'
import { siteConfig } from '../config/site'
import { getCategoriesSync } from '../data/repository'
import Logo from './Logo'
import Icon from './Icon'
import ViberLogo from './ViberLogo'
import ViberGroupLink from './ViberGroupLink'

export default function Footer() {
  const categories = getCategoriesSync().slice(0, 3)

  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <Logo light showSlogan />
        </div>
        <div className="footer__col">
          <h4>Каталог</h4>
          <ul>
            {categories.map((c) => (
              <li key={c.id}>
                <Link to={`/category/${c.slug}`}>{c.menuName}</Link>
              </li>
            ))}
            <li>
              <Link to="/catalog">Інше</Link>
            </li>
          </ul>
        </div>
        <div className="footer__col">
          <h4>Інформація</h4>
          <ul>
            <li>
              <Link to="/about">Про магазин</Link>
            </li>
            <li>
              <Link to="/delivery">Доставка</Link>
            </li>
            <li>
              <Link to="/contacts">Контакти</Link>
            </li>
          </ul>
        </div>
        <div className="footer__col">
          <h4>Контакти</h4>
          <ul className="footer__contacts">
            {siteConfig.phone && (
              <li>
                <Icon name="phone" size={16} /> {siteConfig.contactName}:{' '}
                <a href={`tel:${siteConfig.phone}`}>{siteConfig.phoneDisplay}</a>
              </li>
            )}
            <li>
              <Icon name="pin" size={16} /> {siteConfig.address}
            </li>
            {siteConfig.workHours && (
              <li>
                <Icon name="calendar" size={16} /> На зв’язку: {siteConfig.workHours}
              </li>
            )}
            {siteConfig.viberUrl && (
              <li>
                <ViberLogo size={18} /> <a href={siteConfig.viberUrl}>Написати у Viber</a>
              </li>
            )}
            {siteConfig.telegramUrl && (
              <li>
                <Icon name="telegram" size={16} />{' '}
                <a href={siteConfig.telegramUrl} target="_blank" rel="noreferrer">
                  Написати в Telegram
                </a>
              </li>
            )}
            {siteConfig.viberGroupUrl && (
              <li>
                <ViberGroupLink className="" />
              </li>
            )}
          </ul>
          <div className="footer__map">
            <iframe
              src={`https://www.google.com/maps?q=${siteConfig.mapLat},${siteConfig.mapLng}&z=17&output=embed`}
              title={`Карта: ${siteConfig.address}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
            <a href={siteConfig.mapUrl} target="_blank" rel="noreferrer">
              Відкрити в Google Maps
            </a>
          </div>
          {(siteConfig.instagramUrl || siteConfig.facebookUrl) && (
            <div className="footer__social">
              {siteConfig.instagramUrl && (
                <a href={siteConfig.instagramUrl} aria-label="Instagram" target="_blank" rel="noreferrer">
                  <Icon name="instagram" size={18} />
                </a>
              )}
              {siteConfig.facebookUrl && (
                <a href={siteConfig.facebookUrl} aria-label="Facebook" target="_blank" rel="noreferrer">
                  <Icon name="facebook" size={18} />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="footer__bottom">
        <div className="container footer__bottom-inner">
          <span>
            © {siteConfig.year} {siteConfig.name}. Всі права захищено.
          </span>
          <span className="footer__legal">
            <Link to="/privacy">Політика конфіденційності</Link>
            <Link to="/terms">Умови покупки</Link>
          </span>
        </div>
      </div>
    </footer>
  )
}
