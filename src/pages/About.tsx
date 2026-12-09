import Breadcrumbs from '../components/Breadcrumbs'
import ContactCard from '../components/ContactCard'
import ViberGroupLink from '../components/ViberGroupLink'
import StoreMap from '../components/StoreMap'
import { siteConfig } from '../config/site'

export default function About() {
  return (
    <div className="container page">
      <Breadcrumbs items={[{ label: 'Про магазин' }]} />
      <h1 className="catalog__title">Про магазин</h1>

      <section className="panel page__section">
        <h2>Якість, якій довіряють</h2>
        <p>
          «МОРЕ &amp; СМАК» — це магазин, де ви знайдете лише якісні продукти. Ми працюємо вже понад 10 років, і за цей час
          у нас з’явилося багато постійних покупців, для яких ми щотижня збираємо замовлення.
        </p>
        <p>
          В асортименті: морепродукти, риба, ікра, напівфабрикати, сири, соуси та олії, бакалія. Закупку товару ми робимо
          щовівторка.
        </p>
        <p>Звертайтесь по будь-якому питанню: підкажемо, допоможемо з вибором і домовимось про зручний час отримання.</p>
        <p>
          <ViberGroupLink />
        </p>
      </section>

      <section className="panel page__section">
        <h2>Самовивіз</h2>
        <ul className="page__list">
          <li>
            <strong>Вівторок:</strong> 15:00–18:00
          </li>
          <li>
            <strong>П’ятниця:</strong> 13:00–18:00
          </li>
        </ul>
        <p>Адреса: {siteConfig.address}.</p>
      </section>

      <section className="panel page__section">
        <h2>Як нас знайти</h2>
        <StoreMap />
        <p>Орієнтири:</p>
        <ul className="page__list">
          <li>кафе «Черепаха»;</li>
          <li>«Питна вода»;</li>
          <li>потрібно зайти на територію стоянки: там другі двері по правій стороні.</li>
        </ul>
      </section>

      <section className="page__section">
        <h2>Контактна особа</h2>
        <ContactCard />
      </section>
    </div>
  )
}
