import { siteConfig } from '../config/site'
import Icon from './Icon'
import ViberLogo from './ViberLogo'

/** Контактна особа магазину: ім’я, телефон, Viber і Telegram. */
export default function ContactCard() {
  return (
    <div className="panel contact-card">
      <div className="contact-card__person">
        <strong>{siteConfig.contactName}</strong>
        <a className="contact-card__phone" href={`tel:${siteConfig.phone}`}>
          <Icon name="phone" size={18} /> {siteConfig.phoneDisplay}
        </a>
        <span>На зв’язку у робочий час: {siteConfig.workHours}</span>
      </div>
      <div className="contact-card__actions">
        <a className="btn btn--navy" href={`tel:${siteConfig.phone}`}>
          <Icon name="phone" size={16} /> Зателефонувати
        </a>
        <a className="btn btn--navy" href={siteConfig.viberUrl}>
          <ViberLogo size={22} /> Viber
        </a>
        <a className="btn btn--navy" href={siteConfig.telegramUrl} target="_blank" rel="noreferrer">
          <Icon name="telegram" size={16} /> Telegram
        </a>
      </div>
    </div>
  )
}
