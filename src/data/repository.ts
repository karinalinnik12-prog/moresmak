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
  created_at: string
  categories: { slug: string; emoji: string } | null
  product_images: { url: string; position: number }[]
}

export async function loadData(): Promise<void> {
  if (!isSupabaseConfigured) return
  try {
    const [cats, prods] = await Promise.all([
      sbSelect<CategoryRow[]>('categories?select=*&order=sort_order'),
      sbSelect<ProductRow[]>(
        'products?select=id,slug,name,note,description,price,old_price,is_deal,unit,in_stock,is_new,is_popular,created_at,categories(slug,emoji),product_images(url,position)&order=created_at.desc',
      ),
    ])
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
        return {
          id: p.id,
          slug: p.slug,
          name: p.name,
          note: p.note ?? undefined,
          description: p.description ?? undefined,
          categorySlug: p.categories!.slug,
          price: Number(p.price),
          oldPrice: p.old_price != null && Number(p.old_price) > Number(p.price) ? Number(p.old_price) : undefined,
          isDeal: p.is_deal,
          unit: p.unit,
          inStock: p.in_stock,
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
