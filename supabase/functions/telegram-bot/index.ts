import { db, downloadTelegramFile, esc, money, PAYMENT_LABELS, pickupText, tg, totalsText } from '../_shared/common.ts'

const SECRET = Deno.env.get('TELEGRAM_WEBHOOK_SECRET') ?? ''
const PAGE = 8
const UNITS = ['кг', 'шт', 'л', 'уп']

// deno-lint-ignore no-explicit-any
type Any = any

// ───────── утиліти ─────────
const say = (chat_id: number, text: string, extra: Any = {}) =>
  tg('sendMessage', { chat_id, text, parse_mode: 'HTML', ...extra })

const kb = (rows: { text: string; data: string }[][]) => ({
  reply_markup: { inline_keyboard: rows.map((r) => r.map((b) => ({ text: b.text, callback_data: b.data }))) },
})

const TRANSLIT: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i',
  ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u',
  ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia', ы: 'y', э: 'e', ё: 'io',
}
function slugify(s: string): string {
  const t = [...s.toLowerCase()].map((c) => TRANSLIT[c] ?? c).join('')
  return t.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'tovar'
}

function parsePrice(s: string): number | null {
  const n = Number(s.replace(/[^\d.,]/g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 && n < 1_000_000 ? Math.round(n * 100) / 100 : null
}

async function getSession(chat: number) {
  const { data } = await db.from('bot_sessions').select('state,data').eq('chat_id', chat).maybeSingle()
  return (data ?? null) as { state: string; data: Any } | null
}
const setSession = (chat: number, state: string, data: Any = {}) =>
  db.from('bot_sessions').upsert({ chat_id: chat, state, data, updated_at: new Date().toISOString() })
const clearSession = (chat: number) => db.from('bot_sessions').delete().eq('chat_id', chat)

async function getRole(chat: number): Promise<'owner' | 'admin' | null> {
  const { data } = await db.from('bot_admins').select('role').eq('chat_id', chat).maybeSingle()
  return (data?.role as 'owner' | 'admin') ?? null
}

const HELP =
  '<b>Команди</b>\n' +
  '/add — додати товар\n' +
  '/list — товари: назва, уточнення, опис, ціна, фасування, фото, наявність\n' +
  '/find — пошук товару за назвою (або просто напишіть частину назви)\n' +
  '/orders — замовлення: усі або за датою\n' +
  '/admins — доступ до бота (власник додає й прибирає адміністраторів)\n\n' +
  'Скасувати поточну дію: /cancel'

const MENU_COMMANDS = [
  { command: 'add', description: 'Додати товар' },
  { command: 'list', description: 'Товари' },
  { command: 'find', description: 'Пошук товару' },
  { command: 'orders', description: 'Замовлення' },
  { command: 'admins', description: 'Доступ до бота' },
]

// ───────── дати за київським часом ─────────
const TZ = 'Europe/Kyiv'
const kyivDay = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso)) // YYYY-MM-DD
const fmtDT = (iso: string) =>
  new Intl.DateTimeFormat('uk-UA', { timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso))
const fmtTime = (iso: string) =>
  new Intl.DateTimeFormat('uk-UA', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(iso))
const fmtDay = (day: string) => `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}`
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

/** «7.12», «07.12.2026», «07.12.26» → YYYY-MM-DD (або null, якщо дата неправильна). */
function parseDay(s: string): string | null {
  const m = s.trim().match(/^(\d{1,2})[./-](\d{1,2})(?:[./-](\d{2}|\d{4}))?$/)
  if (!m) return null
  const [dd, mm] = [Number(m[1]), Number(m[2])]
  let yy = m[3] ? Number(m[3]) : Number(kyivDay(new Date().toISOString()).slice(0, 4))
  if (yy < 100) yy += 2000
  const d = new Date(Date.UTC(yy, mm - 1, dd))
  if (d.getUTCFullYear() !== yy || d.getUTCMonth() !== mm - 1 || d.getUTCDate() !== dd) return null
  return d.toISOString().slice(0, 10)
}

// ───────── додавання товару ─────────
/** Вибір кількох категорій: натискання вмикає/вимикає категорію (✅), «Готово» завершує. Перша обрана стає основною. */
async function askCategory(chat: number, selected: string[] = [], messageId?: number) {
  const { data } = await db.from('categories').select('slug,name,emoji').order('sort_order')
  const rows = (data ?? []).map((c: Any) => [
    { text: `${selected.includes(c.slug) ? '✅ ' : ''}${c.emoji} ${c.name}`, data: `cat:${c.slug}` },
  ])
  rows.push([{ text: `➡️ Готово (обрано: ${selected.length})`, data: 'catdone' }])
  if (messageId) return tg('editMessageReplyMarkup', { chat_id: chat, message_id: messageId, ...kb(rows) })
  await say(chat, 'Оберіть категорії товару (можна кілька; перша обрана стане основною). Потім натисніть «Готово»:', kb(rows))
}

const skipKb = kb([[{ text: 'Пропустити', data: 'skip' }]])

async function summary(chat: number, d: Any) {
  const slugs: string[] = d.categories?.length ? d.categories : [d.category]
  const { data: cats } = await db.from('categories').select('slug,name').in('slug', slugs)
  const names = slugs.map((s) => (cats ?? []).find((c: Any) => c.slug === s)?.name ?? s)
  const text =
    '<b>Перевірте товар</b>\n\n' +
    `Назва: ${esc(d.name)}${d.note ? ' ' + esc(d.note) : ''}\n` +
    `Категорії: ${esc(names.join(', '))}\n` +
    `Ціна: ${d.price} ₴ / ${esc(d.unit)}\n` +
    `Фото: ${d.photos.length}`
  await say(chat, text, kb([[{ text: '✅ Зберегти', data: 'save' }, { text: '✖ Скасувати', data: 'cancel' }]]))
}

async function uploadPhoto(fileId: string): Promise<string> {
  const bytes = await downloadTelegramFile(fileId)
  const path = `${crypto.randomUUID()}.jpg`
  const { error } = await db.storage.from('product-photos').upload(path, bytes, { contentType: 'image/jpeg' })
  if (error) throw error
  return db.storage.from('product-photos').getPublicUrl(path).data.publicUrl
}

async function saveProduct(chat: number, d: Any) {
  const slugs: string[] = d.categories?.length ? d.categories : [d.category]
  const { data: catRows } = await db.from('categories').select('id,slug').in('slug', slugs)
  // Порядок як у виборі: перша категорія основна.
  const cats = slugs.map((s) => (catRows ?? []).find((c: Any) => c.slug === s)).filter(Boolean) as Any[]
  const cat = cats[0]
  if (!cat) return say(chat, 'Категорію не знайдено. Почніть спочатку: /add')

  const base = slugify(d.name)
  let slug = base
  const { data: taken } = await db.from('products').select('id').eq('slug', slug).maybeSingle()
  if (taken) slug = `${base}-${Math.random().toString(36).slice(2, 6)}`

  const { data: p, error } = await db
    .from('products')
    .insert({ slug, name: d.name, note: d.note ?? null, category_id: cat.id, price: d.price, unit: d.unit })
    .select('id')
    .single()
  if (error || !p) {
    console.error(error)
    return say(chat, 'Не вдалося зберегти товар. Спробуйте ще раз: /add')
  }
  await db.from('product_categories').insert(cats.map((c, i) => ({ product_id: p.id, category_id: c.id, position: i })))
  if (d.photos.length) {
    await db.from('product_images').insert(d.photos.map((url: string, i: number) => ({ product_id: p.id, url, position: i })))
  }
  await clearSession(chat)
  await say(chat, `✅ Товар «${esc(d.name)}» додано. Він уже на сайті.\n\n/add — додати ще · /list — усі товари`)
}

/** Назви категорій товару: основна перша. Якщо додаткових категорій немає, береться основна. */
function categoryNames(p: Any): string {
  const list = ((p.product_categories ?? []) as Any[])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((c) => c.categories?.name)
    .filter(Boolean)
  return list.length ? list.join(', ') : (p.categories?.name ?? '—')
}

/** Рядки product_categories товару; якщо їх немає (старі дані), створюємо рядок для основної категорії. */
async function categoryRows(productId: string): Promise<Any[]> {
  const read = async () =>
    ((await db.from('product_categories').select('category_id,position').eq('product_id', productId).order('position')).data ?? []) as Any[]
  let rows = await read()
  if (rows.length === 0) {
    const { data: p } = await db.from('products').select('category_id').eq('id', productId).maybeSingle()
    if (p?.category_id) {
      await db.from('product_categories').insert({ product_id: productId, category_id: p.category_id, position: 0 })
      rows = await read()
    }
  }
  return rows
}

async function showCategoryMenu(chat: number, productId: string, messageId?: number) {
  const { data: all } = await db.from('categories').select('id,slug,name,emoji').order('sort_order')
  const mine = await categoryRows(productId)
  const has = new Set(mine.map((m) => m.category_id))
  const primaryId = mine[0]?.category_id
  const rows = (all ?? []).map((c: Any) => [
    { text: `${has.has(c.id) ? '✅ ' : ''}${c.emoji} ${c.name}${c.id === primaryId ? ' (основна)' : ''}`, data: `pcgt:${productId}:${c.slug}` },
  ])
  rows.push([{ text: '« Назад до товару', data: `p:${productId}` }])
  const text = '<b>Категорії товару</b>\nНатисніть категорію, щоб додати чи прибрати її (хоча б одна лишається). Основна: перша.'
  if (messageId) await tg('editMessageText', { chat_id: chat, message_id: messageId, text, parse_mode: 'HTML', ...kb(rows) })
  else await say(chat, text, kb(rows))
}

async function toggleProductCategory(chat: number, productId: string, slug: string, messageId?: number) {
  const { data: cat } = await db.from('categories').select('id').eq('slug', slug).maybeSingle()
  if (!cat) return
  const mine = await categoryRows(productId)
  if (mine.some((m) => m.category_id === cat.id)) {
    if (mine.length <= 1) return say(chat, 'У товару має лишитись хоча б одна категорія.')
    await db.from('product_categories').delete().eq('product_id', productId).eq('category_id', cat.id)
    const rest = mine.filter((m) => m.category_id !== cat.id)
    for (let i = 0; i < rest.length; i++) {
      await db.from('product_categories').update({ position: i }).eq('product_id', productId).eq('category_id', rest[i].category_id)
    }
    await db.from('products').update({ category_id: rest[0].category_id }).eq('id', productId)
  } else {
    await db.from('product_categories').insert({ product_id: productId, category_id: cat.id, position: mine.length })
  }
  return showCategoryMenu(chat, productId, messageId)
}

// ───────── список і керування товарами ─────────
async function showList(chat: number, offset = 0, messageId?: number) {
  const { data, count } = await db
    .from('products')
    .select('id,name,note,price,unit,in_stock,currency', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE - 1)
  const total = count ?? 0
  if (!data || data.length === 0) return say(chat, 'Товарів ще немає. Додайте перший: /add')

  const rows = data.map((p: Any) => [
    { text: `${p.in_stock ? '' : '❌ '}${p.name}${p.note ? ' ' + p.note : ''} — ${money(Number(p.price), p.currency)}`, data: `p:${p.id}` },
  ])
  rows.unshift([{ text: '🔍 Пошук за назвою', data: 'find' }])
  const nav = []
  if (offset > 0) nav.push({ text: '« Назад', data: `list:${Math.max(0, offset - PAGE)}` })
  if (offset + PAGE < total) nav.push({ text: 'Далі »', data: `list:${offset + PAGE}` })
  if (nav.length) rows.push(nav)

  const text = `Товари ${offset + 1}–${offset + data.length} з ${total}. Оберіть товар:`
  if (messageId) {
    await tg('editMessageText', { chat_id: chat, message_id: messageId, text, ...kb(rows) })
  } else {
    await say(chat, text, kb(rows))
  }
}

/** Пошук товарів за частиною назви або уточнення (без урахування регістру), до 20 результатів. */
async function searchProducts(chat: number, query: string) {
  // Прибираємо символи, які мають спеціальне значення в запиті (кома, дужки, відсоток тощо).
  const q = query.replace(/[%,()*\\"'`]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50)
  if (q.length < 2) return say(chat, 'Введіть щонайменше 2 літери назви, напр. «скумбр».')
  const { data, error } = await db
    .from('products')
    .select('id,name,note,price,in_stock,currency')
    .or(`name.ilike.*${q}*,note.ilike.*${q}*`)
    .order('name')
    .limit(21)
  if (error) {
    console.error(error)
    return say(chat, 'Не вдалося виконати пошук. Спробуйте ще раз.')
  }
  const list = (data ?? []) as Any[]
  if (list.length === 0) {
    return say(chat, `За запитом «${esc(q)}» нічого не знайдено. Спробуйте коротше слово або /list.`, kb([[{ text: '🔍 Шукати ще', data: 'find' }]]))
  }
  const rows = list.slice(0, 20).map((p) => [
    { text: `${p.in_stock ? '' : '❌ '}${p.name}${p.note ? ' ' + p.note : ''} — ${money(Number(p.price), p.currency)}`, data: `p:${p.id}` },
  ])
  rows.push([{ text: '🔍 Шукати ще', data: 'find' }])
  const more = list.length > 20 ? '\nПоказано перші 20, уточніть запит.' : ''
  await say(chat, `Знайдено за «${esc(q)}»: ${Math.min(list.length, 20)}.${more}`, kb(rows))
}

async function showProduct(chat: number, id: string) {
  const { data: p } = await db
    .from('products')
    .select('id,name,note,description,price,old_price,currency,is_deal,unit,in_stock,is_preorder,categories!category_id(name),product_categories(position,categories(name)),product_images(position)')
    .eq('id', id)
    .maybeSingle()
  if (!p) return say(chat, 'Товар не знайдено.')
  const onSale = p.old_price != null && Number(p.old_price) > Number(p.price)
  const percent = onSale ? Math.round((1 - Number(p.price) / Number(p.old_price)) * 100) : 0
  const photos = ((p as Any).product_images ?? []).length
  const { data: vars } = await db.from('product_variants').select('id,label,price').eq('product_id', id).order('price')
  const variants = (vars ?? []) as Any[]
  const text =
    `<b>${esc(p.name)}${p.note ? ' ' + esc(p.note) : ''}</b>\n` +
    `🗂 Категорії: ${esc(categoryNames(p as Any))}\n` +
    (variants.length
      ? `📦 Фасування (ціна залежить від обраного):\n${variants.map((v) => `• ${esc(v.label)} — ${money(Number(v.price), p.currency)}`).join('\n')}\n`
      : `${money(Number(p.price), p.currency)} / ${esc(p.unit)}\n📦 Фасування: немає\n`) +
    `💱 Валюта: ${p.currency === 'USD' ? '$ (долар)' : '₴ (гривня)'}\n` +
    (p.note ? `🏷 Уточнення: ${esc(p.note)}\n` : '🏷 Уточнення: немає\n') +
    (onSale ? `🏷 Знижка: було ${money(Number(p.old_price), p.currency)} (−${percent}%)\n` : '') +
    (p.is_deal ? '⭐ Ціна тижня\n' : '') +
    `🖼 Фото: ${photos}\n` +
    (p.description
      ? `📝 Опис: ${esc(p.description.length > 120 ? p.description.slice(0, 120) + '…' : p.description)}\n`
      : '📝 Опису немає\n') +
    (!p.in_stock
      ? '❌ Немає в наявності (на сайті видно, купити не можна)'
      : p.is_preorder
        ? '📅 Під замовлення (на сайті замість «В наявності», замовляти можна)'
        : '✅ В наявності')
  const rows: { text: string; data: string }[][] = [
    [{ text: '✏️ Змінити назву', data: `pn:${p.id}` }],
    [{ text: p.note ? '🏷 Змінити уточнення' : '🏷 Додати уточнення', data: `pe:${p.id}` }],
    [{ text: p.description ? '📝 Змінити опис' : '📝 Додати опис', data: `pt:${p.id}` }],
    [{ text: '🗂 Категорії', data: `pcg:${p.id}` }],
    ...(variants.length
      ? [
          // Кожне фасування можна змінити одним натисканням: ціну, назву або видалити.
          ...variants.map((v) => [{ text: `✏️ ${v.label} — ${money(Number(v.price), p.currency)}`, data: `pfv:${v.id}` }]),
          [{ text: '➕ Додати фасування', data: `pfa:${p.id}` }],
        ]
      : [
          [{ text: '💰 Змінити ціну', data: `pp:${p.id}` }],
          [{ text: `📏 Змінити одиницю (зараз: ${p.unit})`, data: `pu:${p.id}` }],
          [{ text: '📦 Додати фасування', data: `pf:${p.id}` }],
        ]),
    [{ text: p.currency === 'USD' ? '💱 Валюта: $ → ₴' : '💱 Валюта: ₴ → $', data: `pcu:${p.id}` }],
    [{ text: '🖼 Змінити фото', data: `ph:${p.id}` }],
    [{ text: p.is_deal ? '⭐ Прибрати з «Ціни тижня»' : '⭐ Ціна тижня', data: `pw:${p.id}` }],
  ]
  if (p.description) rows.push([{ text: '🗒 Видалити опис', data: `ptd:${p.id}` }])
  if (p.note) rows.push([{ text: '🗒 Видалити уточнення', data: `ped:${p.id}` }])
  if (onSale) rows.push([{ text: '🏷 Прибрати знижку', data: `pc:${p.id}` }])
  rows.push(
    [{ text: p.is_preorder ? '✅ Прибрати «Під замовлення»' : '📅 Під замовлення', data: `ppo:${p.id}` }],
    [{ text: p.in_stock ? '❌ Немає в наявності' : '✅ В наявності', data: `pv:${p.id}` }],
    [{ text: '🗑 Видалити', data: `pd:${p.id}` }],
    [{ text: '« До списку', data: 'list:0' }],
  )
  await say(chat, text, kb(rows))
}

/** Видалити файл зі сховища за його публічним URL. */
async function removeStoredFile(url: string) {
  const marker = '/product-photos/'
  const i = url.indexOf(marker)
  if (i >= 0) await db.storage.from('product-photos').remove([decodeURIComponent(url.slice(i + marker.length))])
}

async function showPhotoMenu(chat: number, id: string) {
  const { data } = await db.from('product_images').select('position').eq('product_id', id)
  const has = new Set((data ?? []).map((r: Any) => r.position))
  const rows = [
    [{ text: has.has(0) ? '1️⃣ Замінити фото 1' : '1️⃣ Додати фото 1', data: `ph0:${id}` }],
    [{ text: has.has(1) ? '2️⃣ Замінити фото 2' : '2️⃣ Додати фото 2', data: `ph1:${id}` }],
  ]
  if (has.has(1)) rows.push([{ text: '🗑 Видалити фото 2', data: `phd:${id}` }])
  rows.push([{ text: '« Назад', data: `p:${id}` }])
  await say(chat, 'Що зробити з фото?', kb(rows))
}

// ───────── фасування ─────────
/**
 * Для товарів з фасуванням products.price = мінімальна ціна варіанта (для сортування й «від X»).
 * Знижка (old_price) для таких товарів не діє, тож скидаємо її, щоб вона не з’явилась знову.
 * Повертає true, якщо знижку було знято.
 */
async function syncMinPrice(productId: string): Promise<boolean> {
  const { data: vars } = await db.from('product_variants').select('price').eq('product_id', productId)
  if (!vars || vars.length === 0) return false
  const min = Math.min(...vars.map((v: Any) => Number(v.price)))
  const { data: cur } = await db.from('products').select('old_price').eq('id', productId).maybeSingle()
  await db.from('products').update({ price: min, old_price: null }).eq('id', productId)
  return cur?.old_price != null
}

async function showVariants(chat: number, productId: string) {
  const { data: p } = await db.from('products').select('name,note,unit,currency').eq('id', productId).maybeSingle()
  if (!p) return say(chat, 'Товар не знайдено.')
  const { data: vars } = await db.from('product_variants').select('id,label,price').eq('product_id', productId).order('price')
  const list = (vars ?? []) as Any[]
  const rows = list.map((v) => [{ text: `${v.label} — ${money(Number(v.price), p.currency)}`, data: `pfv:${v.id}` }])
  rows.push([{ text: '➕ Додати фасування', data: `pfa:${productId}` }], [{ text: '« Назад до товару', data: `p:${productId}` }])
  const text =
    `<b>Фасування: ${esc(p.name)}${p.note ? ' ' + esc(p.note) : ''}</b>\n` +
    (list.length
      ? 'Оберіть фасування, щоб змінити ціну, назву або видалити.'
      : 'Фасувань ще немає. Додайте перше, наприклад «250 г» з ціною за цю упаковку. Тоді клієнт на сайті обиратиме фасування, а ціна змінюватиметься.')
  await say(chat, text, kb(rows))
}

async function showVariant(chat: number, variantId: string) {
  const { data: v } = await db.from('product_variants').select('id,label,price,product_id,products(currency)').eq('id', variantId).maybeSingle()
  if (!v) return say(chat, 'Фасування не знайдено.')
  await say(
    chat,
    `<b>${esc(v.label)}</b> — ${money(Number(v.price), (v as Any).products?.currency)}`,
    kb([
      [{ text: '💰 Змінити ціну', data: `pfp:${v.id}` }],
      [{ text: '✏️ Змінити назву', data: `pfn:${v.id}` }],
      [{ text: '🗑 Видалити', data: `pfd:${v.id}` }],
      [{ text: '« До фасувань', data: `pf:${v.product_id}` }],
    ]),
  )
}

// ───────── замовлення ─────────
const sendOrEdit = (chat: number, text: string, extra: Any, messageId?: number) =>
  messageId
    ? tg('editMessageText', { chat_id: chat, message_id: messageId, text, parse_mode: 'HTML', ...extra })
    : say(chat, text, extra)

const orderLabel = (o: Any) =>
  `${o.number} · ${fmtDT(o.created_at)} · ${o.customer_name} · ${totalsText(Number(o.total), Number(o.total_usd ?? 0))}`
const toOrdersRow = [{ text: '« До замовлень', data: 'om' }]

async function showOrdersMenu(chat: number, messageId?: number) {
  const today = kyivDay(new Date().toISOString())
  const rows = [
    [{ text: '📋 Усі замовлення', data: 'oa:0' }],
    [
      { text: `📅 Сьогодні (${fmtDay(today).slice(0, 5)})`, data: `od:${today}` },
      { text: `📅 Вчора (${fmtDay(addDays(today, -1)).slice(0, 5)})`, data: `od:${addDays(today, -1)}` },
    ],
    [{ text: '🗓 Інша дата', data: 'odc' }],
  ]
  await sendOrEdit(chat, '<b>Замовлення</b>\nОберіть, що показати:', kb(rows), messageId)
}

async function showOrdersAll(chat: number, offset = 0, messageId?: number) {
  const { data, count } = await db
    .from('orders')
    .select('id,number,created_at,customer_name,total,total_usd', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE - 1)
  const total = count ?? 0
  if (!data || data.length === 0) return sendOrEdit(chat, 'Замовлень ще немає.', kb([toOrdersRow]), messageId)
  const rows = data.map((o: Any) => [{ text: orderLabel(o), data: `o:${o.id}` }])
  const nav = []
  if (offset > 0) nav.push({ text: '« Назад', data: `oa:${Math.max(0, offset - PAGE)}` })
  if (offset + PAGE < total) nav.push({ text: 'Далі »', data: `oa:${offset + PAGE}` })
  if (nav.length) rows.push(nav)
  rows.push(toOrdersRow)
  await sendOrEdit(chat, `Замовлення ${offset + 1}–${offset + data.length} з ${total}. Оберіть:`, kb(rows), messageId)
}

async function showOrdersDay(chat: number, day: string, messageId?: number) {
  // Київська доба охоплює 21:00/22:00 UTC попереднього дня, тож беремо ширше вікно й відфільтровуємо за київською датою.
  const { data } = await db
    .from('orders')
    .select('id,number,created_at,customer_name,total,total_usd')
    .gte('created_at', `${addDays(day, -1)}T20:00:00Z`)
    .lt('created_at', `${addDays(day, 1)}T00:00:00Z`)
    .order('created_at', { ascending: false })
    .limit(200)
  const list = (data ?? []).filter((o: Any) => kyivDay(o.created_at) === day)
  if (list.length === 0) return sendOrEdit(chat, `За ${fmtDay(day)} замовлень немає.`, kb([toOrdersRow]), messageId)
  const sumUah = list.reduce((s: number, o: Any) => s + Number(o.total), 0)
  const sumUsd = list.reduce((s: number, o: Any) => s + Number(o.total_usd ?? 0), 0)
  const shown = list.slice(0, 40)
  const rows = shown.map((o: Any) => [{ text: orderLabel(o), data: `o:${o.id}` }])
  rows.push(toOrdersRow)
  const more = list.length > shown.length ? `\nПоказано перші ${shown.length}.` : ''
  await sendOrEdit(chat, `<b>${fmtDay(day)}</b>: замовлень ${list.length} на суму ${totalsText(sumUah, sumUsd)}.${more}`, kb(rows), messageId)
}

async function showOrder(chat: number, id: string) {
  const { data: o } = await db.from('orders').select('*, order_items(name,unit,price,qty,currency)').eq('id', id).maybeSingle()
  if (!o) return say(chat, 'Замовлення не знайдено.')
  const delivery =
    o.delivery_method === 'pickup'
      ? `Самовивіз${o.pickup_date ? ` (${pickupText(o.pickup_date)})` : ''}`
      : `Нова пошта: ${esc(o.np_city ?? '')}, ${esc(o.np_branch ?? '')}`
  const items = ((o as Any).order_items ?? []) as Any[]
  const text =
    `🛒 <b>Замовлення ${esc(o.number)}</b>\n` +
    `🕒 ${fmtDay(kyivDay(o.created_at))} ${fmtTime(o.created_at)}\n\n` +
    `👤 ${esc(o.customer_name)}\n📞 ${esc(o.customer_phone)}\n🚚 ${delivery}\n` +
    (o.payment_method ? `💳 Оплата: ${PAYMENT_LABELS[o.payment_method] ?? esc(o.payment_method)}\n` : '') +
    '\n' +
    items.map((l) => `• ${esc(l.name)} × ${l.qty} = ${money(Number(l.price) * l.qty, l.currency)}`).join('\n') +
    `\n\n<b>Разом: ${totalsText(Number(o.total), Number(o.total_usd ?? 0))}</b>` +
    (o.comment ? `\n\n💬 ${esc(o.comment)}` : '')
  await say(chat, text, kb([toOrdersRow]))
}

// ───────── адміністратори ─────────
async function showAdmins(chat: number, role: 'owner' | 'admin') {
  const { data } = await db.from('bot_admins').select('chat_id,role').order('added_at')
  const admins = await Promise.all(
    (data ?? []).map(async (a: Any) => {
      const c = (await tg('getChat', { chat_id: a.chat_id }))?.result
      const name = c ? [c.first_name, c.last_name].filter(Boolean).join(' ') + (c.username ? ` (@${c.username})` : '') : ''
      return { ...a, name: name.trim() }
    }),
  )
  const text =
    '<b>Доступ до бота</b>\n\n' +
    admins
      .map((a: Any) => `${a.role === 'owner' ? '👑' : '👤'} ${esc(a.name || 'без імені')} — <code>${a.chat_id}</code> — ${a.role === 'owner' ? 'власник' : 'адміністратор'}`)
      .join('\n') +
    (role === 'owner' ? '' : '\n\nЗмінювати список може лише власник.')
  const rows: { text: string; data: string }[][] = []
  if (role === 'owner') {
    for (const a of admins.filter((x: Any) => x.role !== 'owner')) {
      rows.push([{ text: `✖ Прибрати ${a.name || a.chat_id}`, data: `adr:${a.chat_id}` }])
    }
    rows.push([{ text: '➕ Додати адміністратора', data: 'ada' }])
  }
  await say(chat, text, rows.length ? kb(rows) : undefined)
}

// ───────── обробка повідомлень ─────────
async function onMessage(m: Any) {
  const chat: number = m.chat.id
  const role = await getRole(chat)
  if (!role) return say(chat, 'Немає доступу. Попросіть власника додати ваш ID.\n\nВаш ID: <code>' + chat + '</code>')

  const text: string = (m.text ?? '').trim()
  const [cmdRaw] = text.split(/\s+/)
  const cmd = cmdRaw.toLowerCase().replace(/@\w+$/, '')

  if (cmd === '/start' || cmd === '/help') {
    // Оновлюємо меню команд у Telegram (замінює старі пункти, напр. /categories).
    for (const scope of [undefined, { type: 'all_private_chats' }]) {
      await tg('setMyCommands', { commands: MENU_COMMANDS, ...(scope ? { scope } : {}) })
    }
    return say(chat, 'Вітаю! Це бот для наповнення сайту «МОРЕ & СМАК».\n\n' + HELP)
  }
  if (cmd === '/cancel') {
    await clearSession(chat)
    return say(chat, 'Скасовано.')
  }
  if (cmd === '/add') {
    await setSession(chat, 'add_name', { photos: [] })
    return say(chat, 'Введіть назву товару (напр., «Креветки королівські»):')
  }
  if (cmd === '/list') {
    await clearSession(chat)
    return showList(chat)
  }
  if (cmd === '/orders') {
    await clearSession(chat)
    return showOrdersMenu(chat)
  }
  if (cmd === '/admins') {
    await clearSession(chat)
    return showAdmins(chat, role)
  }
  if (cmd === '/find') {
    const q = text.slice(cmdRaw.length).trim()
    if (q) {
      await clearSession(chat)
      return searchProducts(chat, q)
    }
    await setSession(chat, 'search', {})
    return say(chat, 'Напишіть частину назви товару, напр. «скумбр». Скасувати: /cancel')
  }
  if (cmd.startsWith('/')) return say(chat, 'Невідома команда.\n\n' + HELP)

  const s = await getSession(chat)
  // Бот нічого не чекає: текст сприймаємо як пошук товару за назвою.
  if (!s) {
    if (!text) return say(chat, 'Оберіть дію:\n\n' + HELP)
    return searchProducts(chat, text)
  }
  const d = s.data
  if (s.state === 'search') {
    if (!text) return say(chat, 'Напишіть частину назви товару. Скасувати: /cancel')
    await clearSession(chat)
    return searchProducts(chat, text)
  }

  switch (s.state) {
    case 'add_name': {
      if (text.length < 2 || text.length > 100) return say(chat, 'Назва має бути від 2 до 100 символів. Спробуйте ще раз:')
      await setSession(chat, 'add_cat', { ...d, name: text, categories: [] })
      return askCategory(chat)
    }
    case 'add_price': {
      const price = parsePrice(text)
      if (!price) return say(chat, 'Введіть ціну числом, напр. 699 або 249.50:')
      await setSession(chat, 'add_unit', { ...d, price })
      return say(chat, 'Одиниця виміру (або введіть свою):', kb([UNITS.map((u) => ({ text: u, data: `unit:${u}` }))]))
    }
    case 'add_unit': {
      if (text.length > 10) return say(chat, 'Занадто довго. Напр.: кг, шт, л:')
      await setSession(chat, 'add_note', { ...d, unit: text })
      return say(chat, 'Уточнення до назви (напр., «(31/40)» або «охолоджений»)?', skipKb)
    }
    case 'add_note': {
      if (text.length > 60) return say(chat, 'Занадто довго (до 60 символів):')
      await setSession(chat, 'add_photo1', { ...d, note: text })
      return say(chat, 'Надішліть перше фото товару (як фото, не як файл):')
    }
    case 'add_photo1':
    case 'add_photo2': {
      if (!m.photo) return say(chat, 'Потрібне саме фото. Надішліть його як зображення' + (s.state === 'add_photo2' ? ' або натисніть «Пропустити».' : '.'), s.state === 'add_photo2' ? skipKb : undefined)
      const largest = m.photo[m.photo.length - 1]
      let url: string
      try {
        url = await uploadPhoto(largest.file_id)
      } catch (e) {
        console.error(e)
        return say(chat, 'Не вдалося завантажити фото. Спробуйте ще раз.')
      }
      const photos = [...d.photos, url]
      if (s.state === 'add_photo1') {
        await setSession(chat, 'add_photo2', { ...d, photos })
        return say(chat, 'Надішліть друге фото (або пропустіть):', skipKb)
      }
      await setSession(chat, 'add_confirm', { ...d, photos })
      return summary(chat, { ...d, photos })
    }
    case 'price_edit': {
      const price = parsePrice(text)
      if (!price) return say(chat, 'Введіть ціну числом, напр. 699:')
      const { data: cur } = await db.from('products').select('price,old_price,currency').eq('id', d.productId).maybeSingle()
      if (!cur) {
        await clearSession(chat)
        return say(chat, 'Товар не знайдено.')
      }
      const before = Number(cur.price)
      // Знижка: ціна впала, тож стара ціна показується закресленою.
      // Ціна не змінилась: знижка лишається як є. Ціна зросла: знижка знімається.
      const old_price = price < before ? before : price === before ? cur.old_price : null
      await db.from('products').update({ price, old_price }).eq('id', d.productId)
      await clearSession(chat)
      await say(
        chat,
        price < before
          ? `Ціну знижено: ${money(before, cur.currency)} → ${money(price, cur.currency)}. На сайті діє знижка −${Math.round((1 - price / before) * 100)}%.`
          : `Ціну змінено: ${money(price, cur.currency)}.`,
      )
      return showProduct(chat, d.productId)
    }
    case 'name_edit': {
      if (text.length < 2 || text.length > 100) return say(chat, 'Назва має бути від 2 до 100 символів. Спробуйте ще раз:')
      // slug не змінюємо, щоб посилання на товар не ламалися.
      await db.from('products').update({ name: text }).eq('id', d.productId)
      await clearSession(chat)
      await say(chat, 'Назву змінено.')
      return showProduct(chat, d.productId)
    }
    case 'unit_edit': {
      const unit = text.trim()
      if (unit.length < 1 || unit.length > 12) return say(chat, 'Одиниця має бути до 12 символів, напр. «кг» або «100 г». Спробуйте ще раз:')
      await db.from('products').update({ unit }).eq('id', d.productId)
      await clearSession(chat)
      await say(chat, 'Одиницю змінено.')
      return showProduct(chat, d.productId)
    }
    case 'note_edit': {
      if (text.length < 1 || text.length > 60) return say(chat, 'Уточнення має бути до 60 символів. Спробуйте ще раз:')
      await db.from('products').update({ note: text }).eq('id', d.productId)
      await clearSession(chat)
      await say(chat, 'Уточнення змінено.')
      return showProduct(chat, d.productId)
    }
    case 'variant_label': {
      const label = text.trim()
      if (label.length < 1 || label.length > 30) return say(chat, 'Назва фасування до 30 символів, напр. «250 г». Спробуйте ще раз:')
      const { data: dup } = await db.from('product_variants').select('id').eq('product_id', d.productId).eq('label', label).maybeSingle()
      if (dup) return say(chat, 'Таке фасування вже є. Введіть іншу назву:')
      await setSession(chat, 'variant_price', { productId: d.productId, label })
      return say(chat, `Ціна за фасування «${esc(label)}» (число, напр. 320; у валюті товару):`)
    }
    case 'variant_price': {
      const price = parsePrice(text)
      if (!price) return say(chat, 'Введіть ціну числом, напр. 320:')
      const { data: prod } = await db.from('products').select('price,unit,currency').eq('id', d.productId).maybeSingle()
      if (!prod) {
        await clearSession(chat)
        return say(chat, 'Товар не знайдено.')
      }
      // Перше фасування: поточна ціна товару (за його одиницю, напр. «100 г») стає першим фасуванням,
      // щоб вона не зникла. Якщо ви ввели ту саму назву, нова ціна просто замінює основну.
      let baseNote = ''
      const { count: existing } = await db.from('product_variants').select('id', { count: 'exact', head: true }).eq('product_id', d.productId)
      if (!existing) {
        const baseLabel = (/^\d/.test(prod.unit) ? prod.unit : `1 ${prod.unit}`).slice(0, 30)
        if (baseLabel !== d.label) {
          const { error: be } = await db
            .from('product_variants')
            .insert({ product_id: d.productId, label: baseLabel, price: Number(prod.price) })
          if (!be) baseNote = `\nПоточну ціну збережено як фасування «${esc(baseLabel)}» — ${money(Number(prod.price), prod.currency)}. Змінити її можна в списку фасувань.`
        }
      }
      const { error } = await db.from('product_variants').insert({ product_id: d.productId, label: d.label, price })
      if (error) {
        console.error(error)
        await clearSession(chat)
        return say(chat, 'Не вдалося зберегти фасування. Спробуйте ще раз.')
      }
      const cleared = await syncMinPrice(d.productId)
      await clearSession(chat)
      await say(
        chat,
        `Фасування «${esc(d.label)}» — ${money(price, prod.currency)} додано.` +
          baseNote +
          (cleared ? '\nЗнижку на товарі знято: для товарів з фасуванням вона не діє.' : ''),
      )
      return showVariants(chat, d.productId)
    }
    case 'variant_price_edit': {
      const price = parsePrice(text)
      if (!price) return say(chat, 'Введіть ціну числом, напр. 320:')
      await db.from('product_variants').update({ price }).eq('id', d.variantId)
      await syncMinPrice(d.productId)
      await clearSession(chat)
      const { data: pc } = await db.from('products').select('currency').eq('id', d.productId).maybeSingle()
      await say(chat, `Ціну змінено: ${money(price, pc?.currency)}.`)
      return showVariants(chat, d.productId)
    }
    case 'variant_label_edit': {
      const label = text.trim()
      if (label.length < 1 || label.length > 30) return say(chat, 'Назва фасування до 30 символів. Спробуйте ще раз:')
      const { data: dup } = await db.from('product_variants').select('id').eq('product_id', d.productId).eq('label', label).neq('id', d.variantId).maybeSingle()
      if (dup) return say(chat, 'Таке фасування вже є. Введіть іншу назву:')
      await db.from('product_variants').update({ label }).eq('id', d.variantId)
      await clearSession(chat)
      await say(chat, 'Назву фасування змінено.')
      return showVariants(chat, d.productId)
    }
    case 'order_date': {
      const day = parseDay(text)
      if (!day) return say(chat, 'Не розумію дату. Введіть у форматі ДД.ММ.РРРР, напр. 07.12.2026 (або ДД.ММ). Скасувати: /cancel')
      await clearSession(chat)
      return showOrdersDay(chat, day)
    }
    case 'admin_add': {
      if (role !== 'owner') {
        await clearSession(chat)
        return say(chat, 'Лише власник може змінювати список адміністраторів.')
      }
      const id = Number(text.replace(/\s/g, ''))
      if (!Number.isInteger(id) || id <= 0) return say(chat, 'Потрібен числовий ID, напр. 123456789. Скасувати: /cancel')
      await db.from('bot_admins').upsert({ chat_id: id, role: 'admin' }, { onConflict: 'chat_id', ignoreDuplicates: true })
      await clearSession(chat)
      await say(chat, `Додано адміністратора <code>${id}</code>.`)
      return showAdmins(chat, role)
    }
    case 'desc_edit': {
      if (!text) return say(chat, 'Надішліть текст опису (не фото).')
      if (text.length > 1000) return say(chat, `Опис занадто довгий (${text.length} із 1000 символів). Скоротіть і надішліть ще раз:`)
      await db.from('products').update({ description: text }).eq('id', d.productId)
      await clearSession(chat)
      await say(chat, 'Опис збережено. Він з’явиться на сторінці товару.')
      return showProduct(chat, d.productId)
    }
    case 'photo_edit': {
      if (!m.photo) return say(chat, 'Потрібне саме фото. Надішліть його як зображення або /cancel.')
      let url: string
      try {
        url = await uploadPhoto(m.photo[m.photo.length - 1].file_id)
      } catch (e) {
        console.error(e)
        return say(chat, 'Не вдалося завантажити фото. Спробуйте ще раз.')
      }
      const { data: old } = await db
        .from('product_images')
        .select('id,url')
        .eq('product_id', d.productId)
        .eq('position', d.position)
        .maybeSingle()
      if (old) {
        await db.from('product_images').update({ url }).eq('id', old.id)
        await removeStoredFile(old.url)
      } else {
        await db.from('product_images').insert({ product_id: d.productId, url, position: d.position })
      }
      await clearSession(chat)
      await say(chat, `Фото ${d.position + 1} збережено.`)
      return showProduct(chat, d.productId)
    }
    default:
      return say(chat, 'Скористайтесь кнопками під повідомленням або /cancel.')
  }
}

// ───────── обробка натискань кнопок ─────────
async function onCallback(q: Any) {
  const chat: number = q.message.chat.id
  const mid: number = q.message.message_id
  await tg('answerCallbackQuery', { callback_query_id: q.id })
  const role = await getRole(chat)
  if (!role) return

  const [action, ...rest] = String(q.data).split(':')
  const arg = rest.join(':')
  const s = await getSession(chat)

  switch (action) {
    case 'cat': {
      if (s?.state !== 'add_cat') return
      const cur: string[] = s.data.categories ?? []
      const next = cur.includes(arg) ? cur.filter((x) => x !== arg) : [...cur, arg]
      await setSession(chat, 'add_cat', { ...s.data, categories: next })
      return askCategory(chat, next, mid)
    }
    case 'catdone': {
      if (s?.state !== 'add_cat') return
      const cur: string[] = s.data.categories ?? []
      if (cur.length === 0) return say(chat, 'Оберіть хоча б одну категорію.')
      await setSession(chat, 'add_price', { ...s.data, category: cur[0], categories: cur })
      return say(chat, 'Ціна в гривнях (число, напр. 699):')
    }
    case 'pcg':
      return showCategoryMenu(chat, arg)
    case 'pcgt':
      return toggleProductCategory(chat, arg.slice(0, 36), arg.slice(37), mid)
    case 'pu':
      await setSession(chat, 'unit_edit', { productId: arg })
      return say(
        chat,
        'Одиниця, до якої належить ціна (напр. «кг», «100 г», «шт»). Оберіть або введіть свою (до 12 символів). Скасувати: /cancel',
        kb([UNITS.map((u) => ({ text: u, data: `pus:${arg}:${u}` }))]),
      )
    case 'pus': {
      const id = arg.slice(0, 36)
      await db.from('products').update({ unit: arg.slice(37) }).eq('id', id)
      await clearSession(chat)
      await say(chat, 'Одиницю змінено.')
      return showProduct(chat, id)
    }
    case 'unit':
      if (s?.state !== 'add_unit') return
      await setSession(chat, 'add_note', { ...s.data, unit: arg })
      return say(chat, 'Уточнення до назви (напр., «(31/40)» або «охолоджений»)?', skipKb)
    case 'skip':
      if (s?.state === 'add_note') {
        await setSession(chat, 'add_photo1', s.data)
        return say(chat, 'Надішліть перше фото товару (як фото, не як файл):')
      }
      if (s?.state === 'add_photo2') {
        await setSession(chat, 'add_confirm', s.data)
        return summary(chat, s.data)
      }
      return
    case 'save':
      if (s?.state !== 'add_confirm') return
      return saveProduct(chat, s.data)
    case 'cancel':
      await clearSession(chat)
      return say(chat, 'Скасовано.')
    case 'list':
      return showList(chat, Number(arg) || 0, mid)
    case 'find':
      await setSession(chat, 'search', {})
      return say(chat, 'Напишіть частину назви товару, напр. «скумбр». Скасувати: /cancel')
    case 'p':
      return showProduct(chat, arg)
    case 'pp':
      await setSession(chat, 'price_edit', { productId: arg })
      return say(chat, 'Введіть нову ціну в гривнях:')
    case 'pn':
      await setSession(chat, 'name_edit', { productId: arg })
      return say(chat, 'Введіть нову назву товару (скасувати: /cancel):')
    case 'pt':
      await setSession(chat, 'desc_edit', { productId: arg })
      return say(chat, 'Надішліть текст опису товару, до 1000 символів (скасувати: /cancel):')
    case 'ppo': {
      const { data: p } = await db.from('products').select('is_preorder').eq('id', arg).maybeSingle()
      if (!p) return say(chat, 'Товар не знайдено.')
      await db.from('products').update({ is_preorder: !p.is_preorder }).eq('id', arg)
      await say(chat, p.is_preorder ? 'Позначку «Під замовлення» прибрано.' : '📅 Тепер на сайті замість «В наявності» буде «Під замовлення».')
      return showProduct(chat, arg)
    }
    case 'pcu': {
      const { data: p } = await db.from('products').select('currency').eq('id', arg).maybeSingle()
      if (!p) return say(chat, 'Товар не знайдено.')
      const next = p.currency === 'USD' ? 'UAH' : 'USD'
      await db.from('products').update({ currency: next }).eq('id', arg)
      await say(
        chat,
        next === 'USD'
          ? 'Валюту змінено на $ (долар). Числа цін не змінились: перевірте, чи вони в доларах.'
          : 'Валюту змінено на ₴ (гривня). Числа цін не змінились: перевірте, чи вони в гривнях.',
      )
      return showProduct(chat, arg)
    }
    case 'pf':
      return showVariants(chat, arg)
    case 'pfa':
      await setSession(chat, 'variant_label', { productId: arg })
      return say(chat, 'Назва фасування (напр., «250 г», «500 г», «1 кг», «упаковка 300 г»). Скасувати: /cancel')
    case 'pfv':
      return showVariant(chat, arg)
    case 'pfp': {
      const { data: v } = await db.from('product_variants').select('product_id,label').eq('id', arg).maybeSingle()
      if (!v) return say(chat, 'Фасування не знайдено.')
      await setSession(chat, 'variant_price_edit', { variantId: arg, productId: v.product_id })
      return say(chat, `Нова ціна для «${esc(v.label)}» у гривнях. Скасувати: /cancel`)
    }
    case 'pfn': {
      const { data: v } = await db.from('product_variants').select('product_id,label').eq('id', arg).maybeSingle()
      if (!v) return say(chat, 'Фасування не знайдено.')
      await setSession(chat, 'variant_label_edit', { variantId: arg, productId: v.product_id })
      return say(chat, `Нова назва замість «${esc(v.label)}» (до 30 символів). Скасувати: /cancel`)
    }
    case 'pfd':
      return say(chat, 'Видалити це фасування?', kb([[{ text: 'Так, видалити', data: `pfdy:${arg}` }, { text: 'Ні', data: `pfv:${arg}` }]]))
    case 'pfdy': {
      const { data: v } = await db.from('product_variants').select('product_id').eq('id', arg).maybeSingle()
      if (!v) return say(chat, 'Фасування не знайдено.')
      await db.from('product_variants').delete().eq('id', arg)
      await syncMinPrice(v.product_id)
      await say(chat, 'Фасування видалено.')
      return showVariants(chat, v.product_id)
    }
    case 'pe':
      await setSession(chat, 'note_edit', { productId: arg })
      return say(chat, 'Введіть нове уточнення до назви, до 60 символів (напр., «(31/40)» або «охолоджений»). Скасувати: /cancel')
    case 'ped':
      await db.from('products').update({ note: null }).eq('id', arg)
      await say(chat, 'Уточнення видалено.')
      return showProduct(chat, arg)
    case 'om':
      await clearSession(chat)
      return showOrdersMenu(chat, mid)
    case 'oa':
      return showOrdersAll(chat, Number(arg) || 0, mid)
    case 'od':
      return showOrdersDay(chat, arg, mid)
    case 'odc':
      await setSession(chat, 'order_date', {})
      return say(chat, 'Введіть дату у форматі ДД.ММ.РРРР, напр. 07.12.2026 (або ДД.ММ для цього року). Скасувати: /cancel')
    case 'o':
      return showOrder(chat, arg)
    case 'ada':
      if (role !== 'owner') return say(chat, 'Лише власник може змінювати список адміністраторів.')
      await setSession(chat, 'admin_add', {})
      return say(chat, 'Надішліть числовий ID нового адміністратора. Людині достатньо написати боту будь-що: бот відповість її ID. Скасувати: /cancel')
    case 'adr': {
      if (role !== 'owner') return say(chat, 'Лише власник може змінювати список адміністраторів.')
      return say(chat, `Прибрати адміністратора <code>${esc(arg)}</code>?`, kb([[{ text: 'Так, прибрати', data: `adry:${arg}` }, { text: 'Ні', data: 'adm' }]]))
    }
    case 'adry': {
      if (role !== 'owner') return say(chat, 'Лише власник може змінювати список адміністраторів.')
      const id = Number(arg)
      if (!Number.isInteger(id) || id === chat) return say(chat, 'Себе прибрати не можна.')
      await db.from('bot_admins').delete().eq('chat_id', id).eq('role', 'admin')
      await say(chat, `Адміністратора <code>${id}</code> прибрано.`)
      return showAdmins(chat, role)
    }
    case 'adm':
      return showAdmins(chat, role)
    case 'ptd':
      await db.from('products').update({ description: null }).eq('id', arg)
      await say(chat, 'Опис видалено.')
      return showProduct(chat, arg)
    case 'ph':
      return showPhotoMenu(chat, arg)
    case 'ph0':
    case 'ph1': {
      const position = action === 'ph0' ? 0 : 1
      if (position === 1) {
        // Друге фото можна додати лише за наявності першого.
        const { data: first } = await db.from('product_images').select('id').eq('product_id', arg).eq('position', 0).maybeSingle()
        if (!first) return say(chat, 'Спершу додайте фото 1.')
      }
      await setSession(chat, 'photo_edit', { productId: arg, position })
      return say(chat, `Надішліть нове фото ${position + 1} (як зображення). Скасувати: /cancel`)
    }
    case 'phd': {
      const { data: row } = await db.from('product_images').select('id,url').eq('product_id', arg).eq('position', 1).maybeSingle()
      if (row) {
        await db.from('product_images').delete().eq('id', row.id)
        await removeStoredFile(row.url)
      }
      return showProduct(chat, arg)
    }
    case 'pw': {
      const { data: p } = await db.from('products').select('is_deal').eq('id', arg).maybeSingle()
      if (!p) return say(chat, 'Товар не знайдено.')
      await db.from('products').update({ is_deal: !p.is_deal }).eq('id', arg)
      await say(chat, p.is_deal ? 'Товар прибрано з «Ціни тижня».' : '⭐ Товар додано в «Ціну тижня». Він з’явиться в окремому блоці на головній.')
      return showProduct(chat, arg)
    }
    case 'pc':
      await db.from('products').update({ old_price: null }).eq('id', arg)
      await say(chat, 'Знижку прибрано.')
      return showProduct(chat, arg)
    case 'pv': {
      const { data: p } = await db.from('products').select('in_stock').eq('id', arg).maybeSingle()
      if (!p) return say(chat, 'Товар не знайдено.')
      await db.from('products').update({ in_stock: !p.in_stock }).eq('id', arg)
      return showProduct(chat, arg)
    }
    case 'pd':
      return say(chat, 'Видалити товар безповоротно?', kb([[{ text: 'Так, видалити', data: `pdy:${arg}` }, { text: 'Ні', data: `p:${arg}` }]]))
    case 'pdy':
      await db.from('products').delete().eq('id', arg)
      return say(chat, 'Товар видалено. /list — решта товарів')
  }
}

// ───────── вхідна точка webhook ─────────
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok')
  if (!SECRET || req.headers.get('x-telegram-bot-api-secret-token') !== SECRET) {
    return new Response('forbidden', { status: 403 })
  }
  try {
    const u = await req.json()
    if (u.callback_query?.message) await onCallback(u.callback_query)
    else if (u.message) await onMessage(u.message)
  } catch (e) {
    console.error('bot error', e)
  }
  // Завжди 200, щоб Telegram не повторював оновлення.
  return new Response('ok')
})
