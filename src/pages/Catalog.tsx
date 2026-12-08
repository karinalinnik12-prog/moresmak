import { useEffect, useMemo } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import Breadcrumbs from '../components/Breadcrumbs'
import ProductCard from '../components/ProductCard'
import { getCategoriesSync, getProductsSync } from '../data/repository'
import { parseSort, queryProducts, sortOptions } from '../data/query'
import Stub from './Stub'

function plural(n: number) {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return 'товар'
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'товари'
  return 'товарів'
}

export default function Catalog() {
  const { slug } = useParams()
  const [params, setParams] = useSearchParams()
  const categories = getCategoriesSync()
  const all = getProductsSync()

  const category = slug ? categories.find((c) => c.slug === slug) : undefined
  const q = params.get('q') ?? ''
  const sort = parseSort(params.get('sort'))
  const inStockOnly = params.get('stock') === '1'

  const items = useMemo(
    () => queryProducts(all, { categorySlug: category?.slug, q, sort, inStockOnly }),
    [all, category?.slug, q, sort, inStockOnly],
  )

  // На вузьких екранах категорії — горизонтальна стрічка: показуємо активну.
  useEffect(() => {
    document
      .querySelector('.catalog__cats a.is-active')
      ?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [category?.slug])

  if (slug && !category) return <Stub />

  const update = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const countFor = (catSlug: string) => all.filter((p) => p.categorySlugs.includes(catSlug)).length
  const keep = params.toString() ? `?${params.toString()}` : ''

  const title = q ? `Результати пошуку: «${q}»` : category ? category.name : 'Каталог товарів'
  const crumbs = category
    ? [{ label: 'Каталог', to: '/catalog' }, { label: category.name }]
    : [{ label: 'Каталог' }]

  return (
    <div className="container catalog">
      <Breadcrumbs items={crumbs} />
      <h1 className="catalog__title">{title}</h1>

      <div className="catalog__layout">
        <aside className="catalog__side" aria-label="Категорії">
          <ul className="catalog__cats">
            <li>
              <Link to={`/catalog${keep}`} className={!category ? 'is-active' : ''}>
                Усі товари <small>{all.length}</small>
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c.id}>
                <Link to={`/category/${c.slug}${keep}`} className={category?.id === c.id ? 'is-active' : ''}>
                  <span aria-hidden="true">{c.emoji}</span>
                  <span className="catalog__cat-name">{c.name}</span>
                  <small>{countFor(c.slug)}</small>
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        <div className="catalog__main">
          <div className="toolbar">
            <span className="toolbar__count">
              {items.length} {plural(items.length)}
            </span>
            <label className="toolbar__check">
              <input type="checkbox" checked={inStockOnly} onChange={(e) => update('stock', e.target.checked ? '1' : null)} />
              Тільки в наявності
            </label>
            <label className="toolbar__sort">
              <span>Сортування:</span>
              <select value={sort} onChange={(e) => update('sort', e.target.value === 'popular' ? null : e.target.value)}>
                {sortOptions.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {items.length > 0 ? (
            <div className="grid grid--catalog">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <div className="empty">
              <div className="empty__emoji" aria-hidden="true">
                🔍
              </div>
              <h2>Нічого не знайдено</h2>
              <p>Спробуйте змінити запит або обрати іншу категорію.</p>
              <Link to="/catalog" className="btn btn--navy">
                Показати всі товари
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
