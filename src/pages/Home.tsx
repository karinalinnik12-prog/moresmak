import Hero from '../components/Hero'
import DealSection from '../components/DealSection'
import ProductSection from '../components/ProductSection'
import { DeliveryPromo, CtaStrip } from '../components/PromoBlocks'
import { getProductsSync } from '../data/repository'

export default function Home() {
  const all = getProductsSync()
  const deals = all.filter((p) => p.isDeal)
  const news = all.filter((p) => p.isNew).slice(0, 4)
  const flagged = all.filter((p) => p.isPopular)
  // Поки жоден товар не позначений популярним, показуємо решту, щоб блок не був порожнім.
  const popular = (flagged.length ? flagged : all.filter((p) => !news.includes(p))).slice(0, 4)

  return (
    <>
      <Hero />
      <DealSection products={deals} />
      {news.length > 0 && <ProductSection title="Новинки" icon="🌊" moreTo="/catalog?sort=new" products={news} />}
      {popular.length > 0 ? (
        <ProductSection title="Популярні товари" icon="🌊" moreTo="/catalog?sort=popular" products={popular} aside={<DeliveryPromo />} />
      ) : (
        <section className="container section section--full section--promo-only">
          <DeliveryPromo />
        </section>
      )}
      <CtaStrip />
    </>
  )
}
