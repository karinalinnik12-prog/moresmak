import type { Product } from './types'

export type SortKey = 'popular' | 'new' | 'price-asc' | 'price-desc' | 'name'

export const sortOptions: { value: SortKey; label: string }[] = [
  { value: 'popular', label: 'Спочатку популярні' },
  { value: 'new', label: 'Спочатку новинки' },
  { value: 'price-asc', label: 'Ціна: від низької до високої' },
  { value: 'price-desc', label: 'Ціна: від високої до низької' },
  { value: 'name', label: 'За назвою (А–Я)' },
]

export function parseSort(value: string | null): SortKey {
  return sortOptions.some((o) => o.value === value) ? (value as SortKey) : 'popular'
}

const norm = (s: string) => s.toLocaleLowerCase('uk').replace(/[’'`ʼ]/g, '')

export interface CatalogQuery {
  categorySlug?: string
  q?: string
  sort: SortKey
  inStockOnly: boolean
}

export function queryProducts(all: Product[], { categorySlug, q, sort, inStockOnly }: CatalogQuery): Product[] {
  // Кожне слово запиту має знайтися в назві. Для слів довших за 4 літери
  // відкидається остання літера, щоб «креветка» знаходила «креветки».
  const tokens = q
    ? norm(q.trim())
        .split(/\s+/)
        .filter(Boolean)
        .map((t) => (t.length > 4 ? t.slice(0, -1) : t))
    : []
  const result = all.filter((p) => {
    if (categorySlug && !p.categorySlugs.includes(categorySlug)) return false
    if (inStockOnly && (!p.inStock || p.isPreorder)) return false
    if (tokens.length) {
      const hay = norm(`${p.name} ${p.note ?? ''}`)
      if (!tokens.every((t) => hay.includes(t))) return false
    }
    return true
  })

  const flag = (p: Product, key: 'isNew' | 'isPopular') => (p[key] ? 0 : 1)
  const cmp: Record<SortKey, (a: Product, b: Product) => number> = {
    popular: (a, b) => flag(a, 'isPopular') - flag(b, 'isPopular'),
    new: (a, b) => flag(a, 'isNew') - flag(b, 'isNew'),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    name: (a, b) => a.name.localeCompare(b.name, 'uk'),
  }
  // Array.sort стабільний, тому базовий порядок зберігається при рівності.
  return [...result].sort(cmp[sort])
}
