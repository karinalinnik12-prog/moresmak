import { categories as seedCategories, products as seedProducts } from './seed'
import { isSupabaseConfigured, sbSelect } from './supabase'
import type { Category, Product } from './types'

// Єдина точка доступу до даних. Дані завантажуються один раз до першого
// рендера (loadData у main.tsx), після чого компоненти читають їх синхронно.
// Без налаштованого Supabase використовуються демонстраційні дані (seed).

/** Скільки днів товар лишається «Новинкою» після додавання. */
const NEW_DAYS = 5

let categories: Category[] = seedCategories
let products: Product[] = seedProducts

interface CategoryRow {
  id: string
  slug: string
  name: string
  menu_name: string
  emoji: string
  image_url: string | null
}
interface ProductRow {
  id: string
  slug: string
  name: string
  note: string | null
  description: string | null
  price: number | string
  old_price: number | string | null
  is_deal: boolean
  unit: string
  in_stock: boolean
  is_new: boolean
  is_popular: boolean
  is_preorder?: boolean
  created_at: string
  currency?: string
  categories: { slug: string; emoji: string } | null
  product_images: { url: string; position: number }[]
  product_variants?: { id: string; label: string; price: number | string }[]
  product_categories?: { position: number; categories: { slug: string } | null }[]
}

const PRODUCT_SELECT =
  'id,slug,name,note,description,price,old_price,is_deal,unit,in_stock,is_preorder,is_new,is_popular,created_at,currency,categories!category_id(slug,emoji),product_images(url,position)'

export async function loadData(): Promise<void> {
  if (!isSupabaseConfigured) return
  try {
    // Фасування й додаткові категорії: якщо таблиць ще немає, каталог усе одно завантажується без них.
    const VARIANTS = 'product_variants(id,label,price)'
    const CATEGORIES = 'product_categories(position,categories(slug))'
    const attempt = (extra: string) => sbSelect<ProductRow[]>(`products?select=${PRODUCT_SELECT}${extra}&order=created_at.desc`)
    const loadProducts = () =>
      attempt(`,${VARIANTS},${CATEGORIES}`)
        .catch(() => attempt(`,${VARIANTS}`))
        .catch(() => attempt(''))
    const [cats, prods] = await Promise.all([sbSelect<CategoryRow[]>('categories?select=*&order=sort_order'), loadProducts()])
    categories = cats.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      menuName: c.menu_name,
      emoji: c.emoji,
      imageUrl: c.image_url ?? undefined,
    }))
    products = prods
      .filter((p) => p.categories)
      .map((p) => {
        const images = [...p.product_images].sort((a, b) => a.position - b.position).map((i) => i.url)
        const variants = (p.product_variants ?? [])
          .map((v) => ({ id: v.id, label: v.label, price: Number(v.price) }))
          .sort((a, b) => a.price - b.price)
        // Усі категорії товару: основна (products.category_id) завжди перша.
        const primary = p.categories!.slug
        const extra = (p.product_categories ?? [])
          .slice()
          .sort((a, b) => a.position - b.position)
          .map((c) => c.categories?.slug)
          .filter((s): s is string => Boolean(s) && s !== primary)
        return {
          id: p.id,
          slug: p.slug,
          name: p.name,
          note: p.note ?? undefined,
          description: p.description ?? undefined,
          categorySlug: primary,
          categorySlugs: [primary, ...extra],
          currency: p.currency === 'USD' ? 'USD' : 'UAH',
          price: variants.length ? variants[0].price : Number(p.price),
          variants: variants.length ? variants : undefined,
          oldPrice:
            !variants.length && p.old_price != null && Number(p.old_price) > Number(p.price) ? Number(p.old_price) : undefined,
          isDeal: p.is_deal,
          unit: p.unit,
          inStock: p.in_stock,
          isPreorder: Boolean(p.is_preorder),
          // «Новинка» діє NEW_DAYS днів від дати додавання товару.
          isNew: p.is_new && Date.now() - Date.parse(p.created_at) < NEW_DAYS * 86_400_000,
          isPopular: p.is_popular,
          emoji: p.categories!.emoji,
          imageUrl: images[0],
          images,
        }
      })
  } catch (e) {
    console.error('Не вдалося завантажити дані з Supabase', e)
    categories = seedCategories
    products = []
  }
}

export const repository = {
  getCategories: async (): Promise<Category[]> => categories,
  getProducts: async (): Promise<Product[]> => products,
}

export const getCategoriesSync = () => categories
export const getProductsSync = () => products
