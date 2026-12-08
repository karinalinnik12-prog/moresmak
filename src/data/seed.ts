import type { Category, Product } from './types'

// Демонстраційні дані. На етапі 5 замінюються даними з Supabase,
// які редагуються через адміністративну панель.
export const categories: Category[] = [
  { id: 'c1', slug: 'moreprodukty', name: 'Морепродукти', menuName: 'Морепродукти', emoji: '🦐' },
  { id: 'c2', slug: 'ikra', name: 'Ікра', menuName: 'Ікра', emoji: '🥣' },
  { id: 'c3', slug: 'ryba', name: 'Риба', menuName: 'Риба', emoji: '🐟' },
  { id: 'c4', slug: 'napivfabrykaty', name: 'Напівфабрикати', menuName: 'Напівфабрикати', emoji: '🥟' },
  { id: 'c5', slug: 'kovbasy', name: 'Ковбаси та м’ясні вироби', menuName: 'Ковбаси', emoji: '🌭' },
  { id: 'c6', slug: 'syry', name: 'Молочні продукти', menuName: 'Молочні продукти', emoji: '🧀' },
  { id: 'c7', slug: 'sousy-olii', name: 'Соуси та олія', menuName: 'Соуси та олія', emoji: '🫒' },
  { id: 'c8', slug: 'bakaliia', name: 'Бакалія та консервація', menuName: 'Бакалія', emoji: '🥫' },
  { id: 'c9', slug: 'inshe', name: 'Інше', menuName: 'Інше', emoji: '🎁' },
]

export const products: Product[] = ([
  { id: 'p1', slug: 'krevetky-tygrovi', name: 'Креветки тигрові', note: '(розмір 16/20)', categorySlug: 'moreprodukty', price: 899, unit: 'кг', inStock: true, isNew: true, emoji: '🦐' },
  { id: 'p2', slug: 'losos-file', name: 'Лосось філе', note: 'охолоджений', categorySlug: 'ryba', price: 799, unit: 'кг', inStock: true, isNew: true, emoji: '🍣' },
  { id: 'p3', slug: 'grebinci-morski', name: 'Гребінці морські', note: '(свіжі)', categorySlug: 'moreprodukty', price: 1299, unit: 'кг', inStock: true, isNew: true, emoji: '🐚' },
  { id: 'p4', slug: 'olyva-olia', name: 'Оливкова олія', note: 'Extra Virgin, 1 л', categorySlug: 'sousy-olii', price: 399, unit: 'шт', inStock: true, isNew: true, emoji: '🫒' },
  { id: 'p5', slug: 'krevetky-korolivski', name: 'Креветки королівські', note: '(31/40)', categorySlug: 'moreprodukty', price: 699, unit: 'кг', inStock: true, isPopular: true, emoji: '🦐' },
  { id: 'p6', slug: 'ikra-chervona', name: 'Ікра червона', note: '(100 г)', categorySlug: 'ikra', price: 899, unit: 'шт', inStock: true, isPopular: true, emoji: '🥣' },
  { id: 'p7', slug: 'midii-v-mushlyakh', name: 'Мідії в мушлях', categorySlug: 'moreprodukty', price: 249, unit: 'кг', inStock: true, isPopular: true, emoji: '🦪' },
  { id: 'p8', slug: 'syr-parmezan', name: 'Сир Пармезан', note: '(100 г)', categorySlug: 'syry', price: 269, unit: 'шт', inStock: true, isPopular: true, emoji: '🧀' },
  { id: 'p9', slug: 'kalmar-tushka', name: 'Кальмар', note: '(тушка, охолоджений)', categorySlug: 'moreprodukty', price: 389, unit: 'кг', inStock: true, emoji: '🦑' },
  { id: 'p10', slug: 'oktopus-mini', name: 'Восьминіг міні', categorySlug: 'moreprodukty', price: 749, unit: 'кг', inStock: false, emoji: '🐙' },
  { id: 'p11', slug: 'ikra-forel', name: 'Ікра форелі', note: '(100 г)', categorySlug: 'ikra', price: 549, unit: 'шт', inStock: true, emoji: '🥣' },
  { id: 'p12', slug: 'ikra-shchuky', name: 'Ікра щучача', note: '(200 г)', categorySlug: 'ikra', price: 399, unit: 'шт', inStock: false, emoji: '🥣' },
  { id: 'p13', slug: 'forel-tushka', name: 'Форель', note: '(тушка)', categorySlug: 'ryba', price: 459, unit: 'кг', inStock: true, isPopular: true, emoji: '🐟' },
  { id: 'p14', slug: 'dorada', name: 'Дорада', note: '(300–400 г)', categorySlug: 'ryba', price: 529, unit: 'кг', inStock: true, emoji: '🐠' },
  { id: 'p15', slug: 'pelmeni-z-krevetkoiu', name: 'Пельмені з креветкою', note: '(500 г)', categorySlug: 'napivfabrykaty', price: 229, unit: 'шт', inStock: true, emoji: '🥟' },
  { id: 'p16', slug: 'kotlety-z-lososia', name: 'Котлети з лосося', note: '(400 г)', categorySlug: 'napivfabrykaty', price: 249, unit: 'шт', inStock: true, isNew: true, emoji: '🍔' },
  { id: 'p17', slug: 'kovbasa-kopchena', name: 'Ковбаса копчена', note: '(300 г)', categorySlug: 'kovbasy', price: 189, unit: 'шт', inStock: true, emoji: '🌭' },
  { id: 'p18', slug: 'syr-brie', name: 'Сир Брі', note: '(125 г)', categorySlug: 'syry', price: 219, unit: 'шт', inStock: true, emoji: '🧀' },
  { id: 'p19', slug: 'sous-teriiaki', name: 'Соус теріякі', note: '(250 мл)', categorySlug: 'sousy-olii', price: 129, unit: 'шт', inStock: true, emoji: '🍶' },
  { id: 'p20', slug: 'tunets-konservovanyi', name: 'Тунець консервований', note: '(185 г)', categorySlug: 'bakaliia', price: 119, unit: 'шт', inStock: true, emoji: '🥫' },
  { id: 'p21', slug: 'podarunkovyi-nabir', name: 'Подарунковий набір', note: '«Море»', categorySlug: 'inshe', price: 1499, unit: 'шт', inStock: true, isNew: true, emoji: '🎁' },
] as Omit<Product, 'currency' | 'categorySlugs'>[]).map((p) => ({ currency: 'UAH' as const, categorySlugs: [p.categorySlug], ...p }))
