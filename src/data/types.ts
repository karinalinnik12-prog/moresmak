export interface Category {
  id: string
  slug: string
  name: string
  menuName: string
  emoji: string // тимчасова ілюстрація, поки адмін не додасть фото
  imageUrl?: string
}

export interface Product {
  id: string
  slug: string
  name: string
  note?: string
  description?: string
  categorySlug: string
  price: number
  oldPrice?: number // є лише коли діє знижка (oldPrice > price)
  isDeal?: boolean // «Ціна тижня»
  unit: string // кг, шт ...
  inStock: boolean
  isNew?: boolean
  isPopular?: boolean
  emoji: string
  imageUrl?: string // перше фото
  images?: string[] // до 2 фото для галереї
}
