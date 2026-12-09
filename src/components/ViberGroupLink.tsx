import { siteConfig } from '../config/site'
import ViberLogo from './ViberLogo'

/** Посилання на групу у Viber, де більше інформації про магазин. */
export default function ViberGroupLink({ className = 'viber-group' }: { className?: string }) {
  if (!siteConfig.viberGroupUrl) return null
  return (
    <a className={className} href={siteConfig.viberGroupUrl} target="_blank" rel="noreferrer">
      <ViberLogo size={20} /> Наша група у Viber: більше інформації
    </a>
  )
}
