import { Link } from 'react-router-dom'
import { siteConfig } from '../config/site'

interface Props {
  /** Світла версія для темного фону (футер) */
  light?: boolean
  /** На смартфоні показувати лише знак (шапка) */
  compactOnMobile?: boolean
  /** Показувати слоган під логотипом */
  showSlogan?: boolean
}

export default function Logo({ light = false, compactOnMobile = false, showSlogan = false }: Props) {
  const full = light ? '/logo-full-light.webp' : '/logo-full.webp'
  return (
    <Link to="/" className={`logo${light ? ' logo--light' : ''}`} aria-label={siteConfig.name}>
      <picture>
        {compactOnMobile && <source media="(max-width: 560px)" srcSet="/logo-mark.webp" />}
        <img className="logo__img" src={full} alt={siteConfig.name} />
      </picture>
      {showSlogan && <span className="logo__slogan">{siteConfig.slogan}</span>}
    </Link>
  )
}
