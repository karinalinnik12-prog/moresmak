import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Breadcrumbs from '../components/Breadcrumbs'
import ProductCard from '../components/ProductCard'
import Icon from '../components/Icon'
import AddToCartButton from '../components/AddToCartButton'
import StockStatus from '../components/StockStatus'
import Lightbox from '../components/Lightbox'
import PriceBlock, { discountPercent } from '../components/PriceBlock'
import { siteConfig } from '../config/site'
import { useFavorites } from '../favorites/FavoritesContext'
import { formatMoney } from '../utils/format'
import { getCategoriesSync, getProductsSync } from '../data/repository'
import Stub from './Stub'

export default function ProductPage() {
  const { slug } = useParams()
  const fav = useFavorites()
  const all = getProductsSync()
  const product = all.find((p) => p.slug === slug)
  const [active, setActive] = useState(0)
  const [zoom, setZoom] = useState(false)
  const [variantId, setVariantId] = useState<string | undefined>()
  useEffect(() => {
    setActive(0)
    setZoom(false)
    setVariantId(undefined)
  }, [slug])

  if (!product) return <Stub />
  const images = product.images?.length ? product.images : product.imageUrl ? [product.imageUrl] : []
  const current = Math.min(active, Math.max(images.length - 1, 0))
  const percent = discountPercent(product)
  const variants = product.variants ?? []
  // За замовчуванням обрано найдешевше фасування (список відсортований за ціною).
  const selected = variants.find((v) => v.id === variantId) ?? variants[0]
  const category = getCategoriesSync().find((c) => c.slug === product.categorySlug)
  const productCategories = product.categorySlugs
    .map((s) => getCategoriesSync().find((c) => c.slug === s))
    .filter((c): c is NonNullable<typeof c> => Boolean(c))
  const related = all
    .filter((p) => p.id !== product.id && p.categorySlugs.some((s) => product.categorySlugs.includes(s)))
    .slice(0, 4)

  return (
    <div className="container product">
      <Breadcrumbs
        items={[
          { label: 'Каталог', to: '/catalog' },
          ...(category ? [{ label: category.name, to: `/category/${category.slug}` }] : []),
          { label: product.name },
        ]}
      />
      <div className="product__main">
        <div className="product__gallery">
          {images.length > 0 ? (
            <button
              type="button"
              className="product__img product__img--zoom"
              onClick={() => setZoom(true)}
              aria-label="Збільшити фото"
            >
              <img src={images[current]} alt={product.name} />
              <span className="product__zoomhint" aria-hidden="true">
                🔍 Збільшити
              </span>
            </button>
          ) : (
            <div className="product__img" aria-hidden="true">
              <span>{product.emoji}</span>
            </div>
          )}
          {images.length > 1 && (
            <div className="product__thumbs">
              {images.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  className={`product__thumb${i === current ? ' is-active' : ''}`}
                  onClick={() => setActive(i)}
                  aria-label={`Фото ${i + 1}`}
                >
                  <img src={src} alt="" loading="lazy" decoding="async" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="product__info">
          <div className="product__badges">
            {percent > 0 && <span className="card__badge card__badge--static card__badge--sale">Акція −{percent}%</span>}
            {product.isDeal && <span className="card__badge card__badge--static card__badge--deal">Ціна тижня</span>}
            {product.isNew && <span className="card__badge card__badge--static">Новинка</span>}
          </div>
          <h1 className="product__name">
            {product.name}
            {product.note && <span className="card__note"> {product.note}</span>}
          </h1>
          <PriceBlock product={product} large variant={selected} />
          {variants.length > 0 && (
            <div className="variants" role="radiogroup" aria-label="Фасування">
              <span className="variants__title">Фасування:</span>
              <div className="variants__list">
                {variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    role="radio"
                    aria-checked={v.id === selected?.id}
                    className={`variants__chip${v.id === selected?.id ? ' is-active' : ''}`}
                    onClick={() => setVariantId(v.id)}
                  >
                    <strong>{v.label}</strong>
                    <small>{formatMoney(v.price, product.currency)}</small>
                  </button>
                ))}
              </div>
            </div>
          )}
          <StockStatus product={product} />
          {product.description && <p className="product__desc">{product.description}</p>}
          <ul className="product__facts">
            <li>
              <Icon name="calendar" size={18} /> {siteConfig.pickup}
            </li>
            <li>
              <Icon name="pin" size={18} /> {siteConfig.address}
            </li>
            <li>
              <Icon name="truck" size={18} /> {siteConfig.delivery}
            </li>
          </ul>
          {productCategories.length > 1 && (
            <p className="product__cats">
              Категорії:{' '}
              {productCategories.map((c, i) => (
                <span key={c.slug}>
                  {i > 0 && ', '}
                  <Link to={`/category/${c.slug}`}>{c.name}</Link>
                </span>
              ))}
            </p>
          )}
          <AddToCartButton product={product} className="btn btn--orange product__buy" variantId={selected?.id} />
          <button
            type="button"
            className={`product__fav${fav.has(product.id) ? ' is-active' : ''}`}
            aria-pressed={fav.has(product.id)}
            onClick={() => fav.toggle(product.id)}
          >
            <Icon name="heart" size={18} /> {fav.has(product.id) ? 'В обраному' : 'Додати в обране'}
          </button>
        </div>
      </div>
      {related.length > 0 && (
        <section className="product__related">
          <h2 className="section__title">Схожі товари</h2>
          <div className="grid">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
          <Link to={`/category/${product.categorySlug}`} className="section__more product__more">
            Усі товари категорії <Icon name="arrowRight" size={14} />
          </Link>
        </section>
      )}
      {zoom && images.length > 0 && (
        <Lightbox images={images} index={current} alt={product.name} onChange={setActive} onClose={() => setZoom(false)} />
      )}
    </div>
  )
}
