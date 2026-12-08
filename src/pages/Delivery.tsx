import Breadcrumbs from '../components/Breadcrumbs'
import ContactCard from '../components/ContactCard'
import StoreMap from '../components/StoreMap'
import { siteConfig } from '../config/site'

export default function Delivery() {
  return (
    <div className="container page">
      <Breadcrumbs items={[{ label: 'Доставка' }]} />
      <h1 className="catalog__title">Доставка</h1>

      <section className="panel page__section">
        <h2>Самовивіз на Прирічній, 13</h2>
        <p>Адреса: {siteConfig.address}.</p>
        <ul className="page__list">
          <li>
            <strong>Вівторок:</strong> 15:00–18:00
          </li>
          <li>
            <strong>П’ятниця:</strong> 13:00–18:00
          </li>
        </ul>
        <StoreMap />
        <p>Як знайти: орієнтири — кафе «Черепаха», «Питна вода». Потрібно зайти на територію стоянки: там другі двері по правій стороні.</p>
      </section>

      <section className="panel page__section">
        <h2>Доставка Новою поштою</h2>
        <p>
          Відправляємо Новою поштою по всій Україні: у відділення або поштомат. Охолоджену продукцію пакуємо надійно.
          Місто й відділення (або поштомат) ви обираєте під час оформлення замовлення.
        </p>
        <p>Деталі відправлення уточнюйте за телефоном.</p>
      </section>

      <section className="page__section">
        <h2>Є питання?</h2>
        <ContactCard />
      </section>
    </div>
  )
}
