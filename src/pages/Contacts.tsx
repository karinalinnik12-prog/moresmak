import Breadcrumbs from '../components/Breadcrumbs'
import ContactCard from '../components/ContactCard'
import ViberGroupLink from '../components/ViberGroupLink'
import StoreMap from '../components/StoreMap'
import { siteConfig } from '../config/site'

export default function Contacts() {
  return (
    <div className="container page">
      <Breadcrumbs items={[{ label: 'Контакти' }]} />
      <h1 className="catalog__title">Контакти</h1>

      <section className="page__section">
        <ContactCard />
        <p className="page__note">Можна писати у Viber або Telegram за цим номером. Звертайтесь по будь-якому питанню.</p>
        <p>
          <ViberGroupLink />
        </p>
      </section>

      <section className="panel page__section">
        <h2>Адреса</h2>
        <p>{siteConfig.address}</p>
        <StoreMap />
        <p>Орієнтири: кафе «Черепаха», «Питна вода». Потрібно зайти на територію стоянки: там другі двері по правій стороні.</p>
        <p>
          Самовивіз: вівторок 15:00–18:00, п’ятниця 13:00–18:00.
        </p>
      </section>
    </div>
  )
}
