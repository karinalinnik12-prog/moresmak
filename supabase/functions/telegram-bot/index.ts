import { db, downloadTelegramFile, esc, tg } from '../_shared/common.ts'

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
  '/list — товари: змінити ціну, сховати/показати, видалити\n' +
  '/cancel — скасувати поточну дію\n' +
  '/admins — хто має доступ\n' +
  '/admin_add &lt;id&gt; — додати адміністратора (власник)\n' +
  '/admin_remove &lt;id&gt; — прибрати адміністратора (власник)'

// ───────── додавання товару ─────────
async function askCategory(chat: number) {
  const { data } = await db.from('categories').select('slug,menu_name,emoji').order('sort_order')
  const rows = (data ?? []).map((c: Any) => [{ text: `${c.emoji} ${c.menu_name}`, data: `cat:${c.slug}` }])
  await say(chat, 'Оберіть категорію:', kb(rows))
}

const skipKb = kb([[{ text: 'Пропустити', data: 'skip' }]])

async function summary(chat: number, d: Any) {
  const { data: cat } = await db.from('categories').select('menu_name').eq('slug', d.category).maybeSingle()
  const text =
    '<b>Перевірте товар</b>\n\n' +
    `Назва: ${esc(d.name)}${d.note ? ' ' + esc(d.note) : ''}\n` +
    `Категорія: ${esc(cat?.menu_name ?? d.category)}\n` +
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
  const { data: cat } = await db.from('categories').select('id').eq('slug', d.category).single()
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
  if (d.photos.length) {
    await db.from('product_images').insert(d.photos.map((url: string, i: number) => ({ product_id: p.id, url, position: i })))
  }
  await clearSession(chat)
  await say(chat, `✅ Товар «${esc(d.name)}» додано. Він уже на сайті.\n\n/add — додати ще · /list — усі товари`)
}

// ───────── список і керування товарами ─────────
async function showList(chat: number, offset = 0, messageId?: number) {
  const { data, count } = await db
    .from('products')
    .select('id,name,note,price,unit,in_stock', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + PAGE - 1)
  const total = count ?? 0
  if (!data || data.length === 0) return say(chat, 'Товарів ще немає. Додайте перший: /add')

  const rows = data.map((p: Any) => [
    { text: `${p.in_stock ? '' : '❌ '}${p.name}${p.note ? ' ' + p.note : ''} — ${p.price} ₴`, data: `p:${p.id}` },
  ])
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

async function showProduct(chat: number, id: string) {
  const { data: p } = await db
    .from('products')
    .select('id,name,note,description,price,old_price,is_deal,unit,in_stock,categories(menu_name),product_images(position)')
    .eq('id', id)
    .maybeSingle()
  if (!p) return say(chat, 'Товар не знайдено.')
  const onSale = p.old_price != null && Number(p.old_price) > Number(p.price)
  const percent = onSale ? Math.round((1 - Number(p.price) / Number(p.old_price)) * 100) : 0
  const photos = ((p as Any).product_images ?? []).length
  const text =
    `<b>${esc(p.name)}${p.note ? ' ' + esc(p.note) : ''}</b>\n` +
    `${esc((p as Any).categories?.menu_name ?? '')}\n` +
    `${p.price} ₴ / ${esc(p.unit)}\n` +
    (onSale ? `🏷 Знижка: було ${p.old_price} ₴ (−${percent}%)\n` : '') +
    (p.is_deal ? '⭐ Ціна тижня\n' : '') +
    `🖼 Фото: ${photos}\n` +
    (p.description
      ? `📝 Опис: ${esc(p.description.length > 120 ? p.description.slice(0, 120) + '…' : p.description)}\n`
      : '📝 Опису немає\n') +
    (p.in_stock ? '✅ В наявності' : '❌ Немає в наявності (на сайті видно, купити не можна)')
  const rows = [
    [{ text: '✏️ Змінити назву', data: `pn:${p.id}` }],
    [{ text: p.description ? '📝 Змінити опис' : '📝 Додати опис', data: `pt:${p.id}` }],
    [{ text: '💰 Змінити ціну', data: `pp:${p.id}` }],
    [{ text: '🖼 Змінити фото', data: `ph:${p.id}` }],
    [{ text: p.is_deal ? '⭐ Прибрати з «Ціни тижня»' : '⭐ Ціна тижня', data: `pw:${p.id}` }],
  ]
  if (p.description) rows.push([{ text: '🗒 Видалити опис', data: `ptd:${p.id}` }])
  if (onSale) rows.push([{ text: '🏷 Прибрати знижку', data: `pc:${p.id}` }])
  rows.push(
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

// ───────── обробка повідомлень ─────────
async function onMessage(m: Any) {
  const chat: number = m.chat.id
  const role = await getRole(chat)
  if (!role) return say(chat, 'Немає доступу. Попросіть власника додати ваш ID.\n\nВаш ID: <code>' + chat + '</code>')

  const text: string = (m.text ?? '').trim()
  const [cmdRaw, ...args] = text.split(/\s+/)
  const cmd = cmdRaw.toLowerCase().replace(/@\w+$/, '')

  if (cmd === '/start' || cmd === '/help') return say(chat, 'Вітаю! Це бот для наповнення сайту «МОРЕ & СМАК».\n\n' + HELP)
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
  if (cmd === '/admins') {
    const { data } = await db.from('bot_admins').select('chat_id,role')
    return say(chat, (data ?? []).map((a: Any) => `<code>${a.chat_id}</code> — ${a.role}`).join('\n'))
  }
  if (cmd === '/admin_add' || cmd === '/admin_remove') {
    if (role !== 'owner') return say(chat, 'Лише власник може змінювати список адміністраторів.')
    const id = Number(args[0])
    if (!Number.isInteger(id) || id <= 0) return say(chat, `Вкажіть числовий ID: ${cmd} 123456789`)
    if (cmd === '/admin_add') {
      await db.from('bot_admins').upsert({ chat_id: id, role: 'admin' }, { onConflict: 'chat_id', ignoreDuplicates: true })
      return say(chat, `Додано адміністратора <code>${id}</code>.`)
    }
    if (id === chat) return say(chat, 'Себе видалити не можна.')
    await db.from('bot_admins').delete().eq('chat_id', id).eq('role', 'admin')
    return say(chat, `Адміністратора <code>${id}</code> прибрано.`)
  }
  if (cmd.startsWith('/')) return say(chat, 'Невідома команда.\n\n' + HELP)

  const s = await getSession(chat)
  if (!s) return say(chat, 'Оберіть дію:\n\n' + HELP)
  const d = s.data

  switch (s.state) {
    case 'add_name': {
      if (text.length < 2 || text.length > 100) return say(chat, 'Назва має бути від 2 до 100 символів. Спробуйте ще раз:')
      await setSession(chat, 'add_cat', { ...d, name: text })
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
      const { data: cur } = await db.from('products').select('price,old_price').eq('id', d.productId).maybeSingle()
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
          ? `Ціну знижено: ${before} → ${price} ₴. На сайті діє знижка −${Math.round((1 - price / before) * 100)}%.`
          : `Ціну змінено: ${price} ₴.`,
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
  if (!(await getRole(chat))) return

  const [action, ...rest] = String(q.data).split(':')
  const arg = rest.join(':')
  const s = await getSession(chat)

  switch (action) {
    case 'cat':
      if (s?.state !== 'add_cat') return
      await setSession(chat, 'add_price', { ...s.data, category: arg })
      return say(chat, 'Ціна в гривнях (число, напр. 699):')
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
