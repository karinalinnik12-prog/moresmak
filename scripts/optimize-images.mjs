// Автоматична оптимізація картинок сайту. Запускається перед кожною збіркою (npm run build).
//
// Усі PNG/JPG у public/ перетворюються на WebP візуально без втрат:
//   - банери й фото: WebP, якість 90 (різниці з оригіналом не видно оком);
//   - логотипи: WebP без втрат, ширина до 600 px (достатньо навіть для екранів 3x).
// Оригінали переносяться в design-source/ (у репозиторії, але не на сайті).
// Посилатися в коді потрібно на нові файли .webp.
import { mkdir, readdir, rename, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const PUBLIC_DIR = 'public'
const ORIGINALS_DIR = 'design-source'
const KEEP = new Set(['favicon.png']) // іконка вкладки лишається як є
const IS_LOGO = /logo|лого/i
const LOGO_MAX_WIDTH = 600
const PHOTO_QUALITY = 90

/**
 * Піковe відношення сигнал/шум у дБ. Прозорість спершу зводимо до білого фону, щоб не порівнювати невидимі пікселі.
 * Для фото 35+ дБ практично непомітно, для логотипів без втрат результат «без втрат».
 */
async function psnr(refPath, testBuffer, width, height) {
  const flat = (input) => sharp(input).resize(width, height).flatten({ background: '#ffffff' }).removeAlpha().raw().toBuffer()
  const a = await flat(refPath)
  const b = await flat(testBuffer)
  let sum = 0
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i]
    sum += d * d
  }
  const mse = sum / a.length
  return mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse)
}

const kb = (n) => `${Math.round(n / 1024)} КБ`

async function main() {
  let entries
  try {
    entries = await readdir(PUBLIC_DIR)
  } catch {
    return
  }
  const todo = entries.filter((f) => /\.(png|jpe?g)$/i.test(f) && !KEEP.has(f))
  if (todo.length === 0) return

  await mkdir(ORIGINALS_DIR, { recursive: true })
  for (const file of todo) {
    const src = path.join(PUBLIC_DIR, file)
    const out = path.join(PUBLIC_DIR, file.replace(/\.(png|jpe?g)$/i, '.webp'))
    const before = (await stat(src)).size

    const image = sharp(src)
    const meta = await image.metadata()
    const logo = IS_LOGO.test(file)
    const width = logo && meta.width > LOGO_MAX_WIDTH ? LOGO_MAX_WIDTH : meta.width
    const height = Math.round((meta.height * width) / meta.width)

    const pipeline = sharp(src).resize({ width, withoutEnlargement: true })
    const buffer = await (logo
      ? pipeline.webp({ lossless: true, effort: 6 })
      : pipeline.webp({ quality: PHOTO_QUALITY, effort: 6, smartSubsample: true, alphaQuality: 100 })
    ).toBuffer()

    const db = await psnr(src, buffer, width, height)
    await writeFile(out, buffer)
    await rename(src, path.join(ORIGINALS_DIR, file))
    const quality = db === Infinity ? 'без втрат' : `PSNR ${db.toFixed(1)} дБ`
    console.log(`  ${file}: ${kb(before)} -> ${kb(buffer.length)} (${path.basename(out)}, ${quality})`)
  }
}

main().catch((e) => {
  // Збірка не повинна падати через оптимізацію картинок.
  console.warn('Оптимізація картинок пропущена:', e.message)
})
