import { siteConfig } from '../config/site'

/** Карта з точкою магазину та посиланням на Google Maps. */
export default function StoreMap() {
  return (
    <div className="storemap">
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
  )
}
