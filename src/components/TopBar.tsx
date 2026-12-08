import { siteConfig } from '../config/site'
import Icon from './Icon'
import ViberLogo from './ViberLogo'

export default function TopBar() {
  return (
    <div className="topbar">
      <div className="container topbar__inner">
        <div className="topbar__items">
          <span className="topbar__item">
            <Icon name="pin" size={14} /> {siteConfig.address}
          </span>
          <span className="topbar__item">
            <Icon name="calendar" size={14} /> {siteConfig.pickup}
          </span>
          <span className="topbar__item">
            <Icon name="truck" size={14} /> {siteConfig.delivery}
          </span>
        </div>
        <div className="topbar__social">
          {siteConfig.phone && (
            <a href={`tel:${siteConfig.phone}`} className="topbar__phone">
              {siteConfig.phoneDisplay}
            </a>
          )}
          {siteConfig.viberUrl && (
            <a href={siteConfig.viberUrl} aria-label="Viber">
              <ViberLogo size={18} />
            </a>
          )}
          {siteConfig.telegramUrl && (
            <a href={siteConfig.telegramUrl} aria-label="Telegram" target="_blank" rel="noreferrer">
              <Icon name="telegram" size={16} />
            </a>
          )}
          {siteConfig.instagramUrl && (
            <a href={siteConfig.instagramUrl} aria-label="Instagram" target="_blank" rel="noreferrer">
              <Icon name="instagram" size={16} />
            </a>
          )}
          {siteConfig.facebookUrl && (
            <a href={siteConfig.facebookUrl} aria-label="Facebook" target="_blank" rel="noreferrer">
              <Icon name="facebook" size={16} />
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
