export interface Category {
  id: string
  slug: string
  name: string
  menuName: string
  emoji: string // тимчасова ілюстрація, поки адмін не додасть фото
  imageUrl?: string
}

/** Валюта ціни товару: гривня або долар. */
export type Currency = 'UAH' | 'USD'

/** Фасування товару: напр. «250 г» з власною ціною за одну упаковку. */
export interface ProductVariant {
  id: string
  label: string
  price: number
}

export interface Product {
  id: string
  slug: string
  name: string
  note?: string
  description?: string
  categorySlug: string // основна категорія (для хлібних крихт)
  categorySlugs: string[] // усі категорії товару, перша основна
  currency: Currency // валюта ціни (і фасувань)
  price: number // для товарів з фасуванням: мінімальна ціна варіанта («від X»)
  variants?: ProductVariant[] // за зростанням ціни; якщо є, ціна залежить від обраного фасування
  oldPrice?: number // є лише коли діє знижка (oldPrice > price)
  isDeal?: boolean // «Ціна тижня»
  unit: string // кг, шт ...
  inStock: boolean
  isPreorder?: boolean // «Під замовлення»: показується замість «В наявності», замовляти можна
  isNew?: boolean
  isPopular?: boolean
  emoji: string
  imageUrl?: string // перше фото
  images?: string[] // до 2 фото для галереї
}
