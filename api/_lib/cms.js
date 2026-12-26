import { products } from '../../src/data/catalog.js'
import { allSellableProducts, digitalProducts } from '../../src/data/digital.js'
import { facilityExamples } from '../../src/data/cases.js'
import { putBlob, storeGet, storeSet, storeMode, listIds, storeDel } from './store.js'
import { cleanMultiline, cleanText, token } from './security.js'

export const DEFAULT_COVERS = {
  'business-cards': '/images/digital/business-cards.webp',
  postcards: '/images/digital/postcards.webp',
  'die-cut-postcards': '/images/digital/sticker-diecut.webp',
  flyers: '/images/digital/flyers.webp',
  posters: '/images/digital/tent-card.webp',
  stickers: '/images/digital/sticker-diecut.webp',
  banners: '/images/digital/banners.webp',
  stationery: '/images/digital/letterheads.webp',
  'window-graphics': '/images/digital/gallery/door-hanger-2.webp',
  packaging: '/images/digital/packaging-inserts.webp',
  scarves: '/images/scarves/head-main.webp',
  ...Object.fromEntries(digitalProducts().map((item) => [item.slug, `/images/digital/${item.file}`])),
}

const LEGACY_COVERS = {
  '/images/digital/gallery/thank-you-1.webp': DEFAULT_COVERS.postcards,
  '/images/digital/door-hanger.webp': DEFAULT_COVERS.banners,
  '/images/digital/folders.webp': DEFAULT_COVERS.packaging,
}

function legacyCover(url) {
  return LEGACY_COVERS[url] || ''
}

function decodeDataUrl(dataUrl) {
  const match = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/)
  if (!match) return null
  return { contentType: match[1], buffer: Buffer.from(match[2], 'base64') }
}

export const DEFAULT_CATEGORIES = [
  { id: 'cards', label: 'Cards' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'signs', label: 'Signs' },
  { id: 'stickers', label: 'Stickers' },
  { id: 'stationery', label: 'Stationery' },
  { id: 'more', label: 'More' },
]

const RESERVED_SLUGS = new Set([
  'product',
  'shop',
  'admin',
  'cart',
  'checkout',
  'index',
  'cases',
  'digital',
  'account',
  'order',
  'orders',
])

function cleanUrl(value) {
  const url = String(value || '').replace(/[<>\s]/g, '')
  if (url.startsWith('data:image/')) return url.slice(0, 5_000_000)
  return url.slice(0, 2000)
}

function slugify(value, max = 60) {
  return cleanText(value, max)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max)
}

export function defaultFamily(product) {
  const slug = product.slug || ''
  const hay = `${slug} ${product.category || ''} ${product.name || ''}`
  if (['business-cards', 'postcards', 'die-cut-postcards'].includes(slug)) return 'cards'
  if (['flyers'].includes(slug) || /brochure|catalogue|booklet|flyer/i.test(hay)) return 'marketing'
  if (['posters', 'banners', 'window-graphics'].includes(slug)) return 'signs'
  if (slug === 'stickers' || /sticker|label/i.test(hay)) return 'stickers'
  if (slug === 'stationery' || /letterhead|envelope|stationery/i.test(hay)) return 'stationery'
  return 'more'
}

function productPath(product) {
  if (product.custom) return `/product.html?slug=${encodeURIComponent(product.slug)}`
  if (product.slug === 'scarves') return '/scarves.html'
  if (product.file || product.path?.startsWith('/digital/')) return product.path || `/digital/${product.slug}.html`
  return `/${product.slug}.html`
}

function cleanFactor(value, fallback = 1) {
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount <= 0) return fallback
  return Math.min(50, Math.round(amount * 1000) / 1000)
}

export function cleanSizes(list, fallback = []) {
  if (!Array.isArray(list) || !list.length) return fallback
  const seen = new Set()
  const sizes = []
  for (const item of list.slice(0, 24)) {
    const label = cleanText(item?.label, 80)
    if (!label) continue
    let id = slugify(item?.id || label, 40) || `size-${sizes.length + 1}`
    if (id === 'custom') id = `size-${sizes.length + 1}`
    if (seen.has(id)) id = `${id}-${sizes.length + 1}`
    seen.add(id)
    sizes.push({
      id,
      label,
      factor: cleanFactor(item?.factor, 1),
      note: cleanText(item?.note, 220),
    })
  }
  return sizes.length ? sizes : fallback
}

export function cleanStocks(list, fallback = []) {
  if (!Array.isArray(list) || !list.length) return fallback
  const seen = new Set()
  const stocks = []
  for (const item of list.slice(0, 24)) {
    const label = cleanText(item?.label, 80)
    if (!label) continue
    let id = slugify(item?.id || label, 40) || `stock-${stocks.length + 1}`
    if (seen.has(id)) id = `${id}-${stocks.length + 1}`
    seen.add(id)
    stocks.push({
      id,
      label,
      factor: cleanFactor(item?.factor, 1),
    })
  }
  return stocks.length ? stocks : fallback
}

function cleanBase(incoming, fallback = {}) {
  const base = {}
  const source = incoming && typeof incoming === 'object' ? incoming : fallback
  for (const [qty, value] of Object.entries(source || {})) {
    const key = cleanText(qty, 12)
    const amount = Number(value)
    if (!key || !Number.isFinite(amount) || amount < 0) continue
    base[key] = Math.round(amount * 100) / 100
  }
  return Object.keys(base).length ? base : { ...fallback }
}

export function catalogDefaults() {
  return allSellableProducts(products).map((product) => ({
    slug: product.slug,
    name: product.name,
    h1: product.h1,
    title: product.title,
    description: product.description,
    blurb: product.blurb,
    copy: [...(product.copy || [])],
    base: { ...product.base },
    sizes: (product.sizes || []).map((size) => ({
      id: size.id,
      label: size.label,
      factor: Number(size.factor) || 1,
      note: size.note || '',
    })),
    stocks: (product.stocks || []).map((stock) => ({
      id: stock.id,
      label: stock.label,
      factor: Number(stock.factor) || 1,
    })),
    family: defaultFamily(product),
    enabled: true,
    custom: false,
    file: product.file || '',
    path: product.path || (product.file ? `/digital/${product.slug}.html` : product.slug === 'scarves' ? '/scarves.html' : `/${product.slug}.html`),
    imageUrl: DEFAULT_COVERS[product.slug] || (product.file ? `/images/digital/${product.file}` : ''),
    galleryUrls: [],
  }))
}

async function customSlugs() {
  const list = await storeGet('cms:custom-products')
  return Array.isArray(list) ? list.map((slug) => cleanText(slug, 60)).filter(Boolean) : []
}

export async function readCategories() {
  const saved = await storeGet('cms:categories')
  if (!Array.isArray(saved) || !saved.length) return DEFAULT_CATEGORIES.map((item) => ({ ...item }))
  const seen = new Set()
  const categories = []
  for (const item of saved.slice(0, 16)) {
    const id = slugify(item?.id || item?.label, 40)
    const label = cleanText(item?.label, 40)
    if (!id || !label || seen.has(id)) continue
    seen.add(id)
    categories.push({ id, label })
  }
  return categories.length ? categories : DEFAULT_CATEGORIES.map((item) => ({ ...item }))
}

export async function saveCategories(body = {}, username = 'admin') {
  const incoming = Array.isArray(body.categories) ? body.categories : []
  const seen = new Set()
  const categories = []
  for (const item of incoming.slice(0, 16)) {
    const label = cleanText(item?.label, 40)
    const id = slugify(item?.id || label, 40)
    if (!id || !label || seen.has(id) || id === 'all') continue
    seen.add(id)
    categories.push({ id, label })
  }
  if (!categories.length) return { ok: false, reason: 'Keep at least one category.' }
  await storeSet('cms:categories', categories)
  await storeSet('cms:categories-meta', { updatedAt: new Date().toISOString(), updatedBy: cleanText(username, 80) })
  return { ok: true, categories }
}

function workDefaults() {
  return facilityExamples.map((item) => ({
    id: item.slug,
    title: item.title,
    label: item.label || 'Facility example',
    text: item.text,
    image: item.image,
    images: [...(item.images || [])],
    href: `/cases/${item.slug}.html`,
  }))
}

export async function readWork() {
  const saved = await storeGet('cms:work')
  if (!Array.isArray(saved)) return { items: workDefaults(), saved: false }
  return { items: saved, saved: true }
}

export async function saveWork(body = {}, username = 'admin') {
  const incoming = Array.isArray(body.items) ? body.items : []
  const items = incoming.slice(0, 40).map((item, index) => {
    const title = cleanText(item?.title, 80) || `Work example ${index + 1}`
    const id = slugify(item?.id || title, 60) || `work-${index + 1}`
    const image = cleanUrl(item?.image)
    const images = Array.isArray(item?.images)
      ? item.images.map((url) => cleanUrl(url)).filter(Boolean).slice(0, 12)
      : []
    return {
      id,
      title,
      label: cleanText(item?.label, 40) || 'Facility example',
      text: cleanText(item?.text, 280),
      image: image || images[0] || '',
      images: images.length ? images : image ? [image] : [],
      href: cleanText(item?.href, 180) || `/work.html?id=${encodeURIComponent(id)}`,
      updatedAt: new Date().toISOString(),
      updatedBy: cleanText(username, 80),
    }
  })
  await storeSet('cms:work', items)
  return { ok: true, items }
}

const SITE_DEFAULTS = {
  heroBrand: 'Stevdan\nPrints',
  heroHeadline: 'Business printing, printed in Hicksville.',
  heroLede: 'See the print price, upload your file, and pick the job up at 459 S Broadway or ship it anywhere in the U.S. A person checks the artwork before press.',
  heroImage: '/images/digital/business-cards.webp',
  heroCtaLabel: 'Shop products',
  heroCtaHref: '/shop.html',
  heroSecondaryLabel: 'Upload artwork',
  heroSecondaryHref: '/business-cards.html',
  catalogKicker: 'Ready to order',
  catalogHeading: 'Products with live print prices',
  catalogLede: 'Pick a product, upload your file, and see the print price before you order.',
}

const LEGACY_SITE_COPY = {
  'Stevdan Graphics': SITE_DEFAULTS.heroBrand,
  'Print your next campaign with confidence.': SITE_DEFAULTS.heroHeadline,
  'Shop print online. Live prices. Ships nationwide.': SITE_DEFAULTS.heroHeadline,
  'Business cards, flyers, banners, and stickers for your next job.': SITE_DEFAULTS.heroHeadline,
  'Print it right. Pick it up in Hicksville or ship it anywhere.': SITE_DEFAULTS.heroHeadline,
  'Business printing with the price on the page.': SITE_DEFAULTS.heroHeadline,
  'Upload your file, choose the stock, and see the price before you order. A person checks the artwork before it goes to press.': SITE_DEFAULTS.heroLede,
  'Shop Products': SITE_DEFAULTS.heroCtaLabel,
  'Get Design Help': SITE_DEFAULTS.heroSecondaryLabel,
  'Shop bestsellers': SITE_DEFAULTS.catalogKicker,
  'Business cards, flyers, stickers, banners, brochures, and menus': SITE_DEFAULTS.catalogHeading,
  'Professional business printing, made simple. Printed in New York. Shipped nationwide.': SITE_DEFAULTS.heroLede,
  'Most orders ship in 1–3 business days. Rush options available.': SITE_DEFAULTS.heroLede,
  'Most orders ship in 1–3 business days, and rush production is available when you need it sooner. Pickup in Hicksville is free.': SITE_DEFAULTS.heroLede,
  'Choose cards, flyers, stickers, or banners, upload your file, and see the print price before you order. A person checks the artwork before press.': SITE_DEFAULTS.heroLede,
  'Start a print job': SITE_DEFAULTS.heroCtaLabel,
  'Get business help': SITE_DEFAULTS.heroSecondaryLabel,
  'Reorder-ready products': SITE_DEFAULTS.catalogKicker,
  'What businesses print again and again': SITE_DEFAULTS.catalogHeading,
  'Products ready to order online': SITE_DEFAULTS.catalogHeading,
  'A focused commercial catalog — not a gift mall. Start with the products teams reorder.': SITE_DEFAULTS.catalogLede,
  'Drag the rail, pick a product, upload your file, and check out with live pricing.': SITE_DEFAULTS.catalogLede,
  // Soft 900×700 product thumbs used as full-bleed heroes look muddy — map to HD hero.
  '/images/digital/business-cards.webp': SITE_DEFAULTS.heroImage,
  'https://stevdanprints.com/images/digital/business-cards.webp': SITE_DEFAULTS.heroImage,
}

function siteField(saved, key) {
  const value = saved[key]
  if (value == null || value === '') return SITE_DEFAULTS[key]
  return LEGACY_SITE_COPY[value] || value
}

export async function readSiteCms() {
  const saved = (await storeGet('cms:site')) || {}
  return {
    heroBrand: siteField(saved, 'heroBrand'),
    heroHeadline: siteField(saved, 'heroHeadline'),
    heroLede: siteField(saved, 'heroLede'),
    heroImage: siteField(saved, 'heroImage'),
    heroCtaLabel: siteField(saved, 'heroCtaLabel'),
    heroCtaHref: siteField(saved, 'heroCtaHref'),
    heroSecondaryLabel: siteField(saved, 'heroSecondaryLabel'),
    heroSecondaryHref: siteField(saved, 'heroSecondaryHref'),
    catalogKicker: siteField(saved, 'catalogKicker'),
    catalogHeading: siteField(saved, 'catalogHeading'),
    catalogLede: siteField(saved, 'catalogLede'),
    updatedAt: saved.updatedAt || null,
  }
}

export async function saveSiteCms(body = {}, username = 'admin') {
  const current = await readSiteCms()
  const next = {
    heroBrand: cleanMultiline(body.heroBrand ?? current.heroBrand, 80),
    heroHeadline: cleanText(body.heroHeadline ?? current.heroHeadline, 160),
    heroLede: cleanText(body.heroLede ?? current.heroLede, 280),
    heroImage: cleanUrl(body.heroImage ?? current.heroImage),
    heroCtaLabel: cleanText(body.heroCtaLabel ?? current.heroCtaLabel, 60),
    heroCtaHref: cleanText(body.heroCtaHref ?? current.heroCtaHref, 120) || '/shop.html',
    heroSecondaryLabel: cleanText(body.heroSecondaryLabel ?? current.heroSecondaryLabel, 60),
    heroSecondaryHref: cleanText(body.heroSecondaryHref ?? current.heroSecondaryHref, 120) || '/wholesale.html',
    catalogKicker: cleanText(body.catalogKicker ?? current.catalogKicker, 80),
    catalogHeading: cleanText(body.catalogHeading ?? current.catalogHeading, 160),
    catalogLede: cleanText(body.catalogLede ?? current.catalogLede, 280),
    updatedAt: new Date().toISOString(),
    updatedBy: cleanText(username, 80),
  }
  await storeSet('cms:site', next)
  return next
}

export async function readProductCms(slug) {
  const id = cleanText(slug, 60)
  if (!id) return null
  const defaults = catalogDefaults().find((item) => item.slug === id)
  const saved = (await storeGet(`cms:product:${id}`)) || {}
  const custom = !defaults && (saved.custom === true || (await customSlugs()).includes(id))
  if (!defaults && !custom) return null
  const seed = defaults || {
    slug: id,
    name: saved.name || id,
    h1: saved.h1 || saved.name || id,
    title: saved.title || saved.name || id,
    description: saved.description || '',
    blurb: saved.blurb || '',
    copy: Array.isArray(saved.copy) ? saved.copy : [],
    base: saved.base || { 100: 25 },
    sizes: saved.sizes || [{ id: 'standard', label: 'Standard', factor: 1, note: '' }],
    stocks: saved.stocks || [{ id: 'standard', label: 'Standard stock', factor: 1 }],
    family: saved.family || 'more',
    enabled: saved.enabled !== false,
    custom: true,
    path: `/product.html?slug=${encodeURIComponent(id)}`,
    imageUrl: saved.imageUrl || '',
    galleryUrls: [],
  }
  const book = (await storeGet('pricebook')) || {}
  const base = cleanBase(saved.base, cleanBase(book.bases?.[id], seed.base))
  const categories = await readCategories()
  const familyIds = new Set(categories.map((item) => item.id))
  const family = familyIds.has(saved.family)
    ? saved.family
    : familyIds.has(seed.family)
      ? seed.family
      : familyIds.has('more')
        ? 'more'
        : categories[0].id
  return {
    ...seed,
    ...saved,
    slug: id,
    base,
    sizes: cleanSizes(saved.sizes, seed.sizes),
    stocks: cleanStocks(saved.stocks, seed.stocks),
    family,
    custom: Boolean(seed.custom || saved.custom),
    path: seed.custom || saved.custom ? `/product.html?slug=${encodeURIComponent(id)}` : seed.path,
    enabled: saved.enabled !== false,
    imageUrl: legacyCover(saved.imageUrl) || saved.imageUrl || seed.imageUrl,
    galleryUrls: Array.isArray(saved.galleryUrls) ? saved.galleryUrls : [],
    copy: Array.isArray(saved.copy) && saved.copy.length ? saved.copy : seed.copy,
  }
}

export async function listProductCms() {
  const items = []
  for (const product of catalogDefaults()) {
    items.push(await readProductCms(product.slug))
  }
  for (const slug of await customSlugs()) {
    if (items.some((item) => item.slug === slug)) continue
    const product = await readProductCms(slug)
    if (product) items.push(product)
  }
  return items
}

export async function saveProductCms(body = {}, username = 'admin') {
  const slug = cleanText(body.slug, 60)
  const current = await readProductCms(slug)
  if (!current) return { ok: false, reason: 'Unknown product slug.' }

  const copy = Array.isArray(body.copy)
    ? body.copy.map((line) => cleanText(line, 600)).filter(Boolean).slice(0, 8)
    : String(body.copyText || '')
        .split(/\n+/)
        .map((line) => cleanText(line, 600))
        .filter(Boolean)
        .slice(0, 8)

  const base = cleanBase(body.base && typeof body.base === 'object' ? body.base : current.base, current.base)
  const categories = await readCategories()
  const familyIds = new Set(categories.map((item) => item.id))
  const family = familyIds.has(body.family) ? body.family : current.family

  const next = {
    slug,
    custom: Boolean(current.custom),
    enabled: body.enabled !== false && body.enabled !== 'false',
    name: cleanText(body.name ?? current.name, 80) || current.name,
    h1: cleanText(body.h1 ?? current.h1, 160) || current.h1,
    title: cleanText(body.title ?? current.title, 160) || current.title,
    description: cleanText(body.description ?? current.description, 220) || current.description,
    blurb: cleanText(body.blurb ?? current.blurb, 220) || current.blurb,
    copy: copy.length ? copy : current.copy,
    imageUrl: cleanUrl(body.imageUrl ?? current.imageUrl) || current.imageUrl,
    galleryUrls: Array.isArray(body.galleryUrls)
      ? body.galleryUrls.map((url) => cleanUrl(url)).filter(Boolean).slice(0, 24)
      : current.galleryUrls,
    base,
    sizes: cleanSizes(body.sizes, current.sizes),
    stocks: cleanStocks(body.stocks, current.stocks),
    family,
    path: current.path,
    updatedAt: new Date().toISOString(),
    updatedBy: cleanText(username, 80),
  }
  await storeSet(`cms:product:${slug}`, next)

  // Keep live pricebook qty bases in sync with product edits.
  const book = (await storeGet('pricebook')) || {}
  const bases = { ...(book.bases || {}), [slug]: base }
  await storeSet('pricebook', {
    ...book,
    bases,
    shipping: book.shipping || { ground: 8.95, faster: 18.95, freeAt: 75 },
    updatedAt: next.updatedAt,
    updatedBy: username,
  })

  return { ok: true, product: next }
}

export async function listMedia() {
  const list = await listIds('cms:media')
  return Array.isArray(list) ? list : []
}

export async function uploadCmsMedia(body = {}, username = 'admin') {
  const fileName = cleanText(body.fileName || 'image.bin', 120) || 'image.bin'
  const decoded = decodeDataUrl(body.dataUrl || body.preview || '')
  if (!decoded) return { ok: false, reason: 'Send a base64 image data URL (JPG, PNG, or WebP).' }
  if (!/^image\//i.test(decoded.contentType)) {
    return { ok: false, reason: 'Only image uploads are allowed for site media.' }
  }
  if (decoded.buffer.length > 3.6 * 1024 * 1024) {
    return { ok: false, reason: 'Prepared image max is 3.6 MB. The dashboard resizes larger photos before upload.' }
  }

  const fileId = token(10)
  const pathname = `cms/media/${fileId}-${fileName.replace(/[^\w.-]+/g, '_')}`
  const blob = await putBlob(pathname, decoded.buffer, decoded.contentType)
  let url = blob.url
  if (!url) {
    const inlineLimit = storeMode() === 'ephemeral' ? 3.6 * 1024 * 1024 : 400 * 1024
    if (decoded.buffer.length > inlineLimit) {
      return {
        ok: false,
        reason: 'Connect BLOB_READ_WRITE_TOKEN for durable high-resolution uploads over 400 KB.',
      }
    }
    url = `data:${decoded.contentType};base64,${decoded.buffer.toString('base64')}`
  }

  const width = Number(body.width)
  const height = Number(body.height)
  const record = {
    id: fileId,
    fileName,
    contentType: decoded.contentType,
    bytes: decoded.buffer.length,
    width: Number.isFinite(width) && width > 0 ? Math.round(width) : null,
    height: Number.isFinite(height) && height > 0 ? Math.round(height) : null,
    url,
    mode: blob.ok ? blob.mode : 'inline',
    uploadedAt: new Date().toISOString(),
    uploadedBy: cleanText(username, 80),
    alt: cleanText(body.alt || fileName, 160),
  }

  const media = await listMedia()
  media.unshift(record)
  await storeSet('cms:media', media.slice(0, 200))
  await storeSet(`cms:media:${fileId}`, record)

  let product = null
  if (body.assignSlug) {
    const current = await readProductCms(body.assignSlug)
    if (current) {
      const mode = String(body.assignMode || 'cover').toLowerCase()
      const gallery = [url, ...(current.galleryUrls || []).filter((item) => item !== url)].slice(0, 24)
      const saved = await saveProductCms(
        {
          ...current,
          imageUrl: mode === 'gallery' && current.imageUrl ? current.imageUrl : url,
          galleryUrls: gallery,
        },
        username,
      )
      product = saved.product || null
    }
  }
  if (body.assignSite === 'hero') {
    await saveSiteCms({ heroImage: url }, username)
  }

  return {
    ok: true,
    media: record,
    product,
    mode: storeMode(),
    reason: blob.ok
      ? 'Image uploaded to cloud storage.'
      : 'Image saved inline for this environment. Connect Blob for durable hosting.',
  }
}

export async function removeProductImage(slug, imageUrl, username = 'admin') {
  const product = await readProductCms(slug)
  if (!product) return { ok: false, reason: 'Unknown product.' }
  const target = cleanUrl(imageUrl)
  if (!target) return { ok: false, reason: 'Missing image URL.' }
  let gallery = (product.galleryUrls || []).filter((item) => item !== target)
  let cover = product.imageUrl
  if (cover === target) {
    cover = gallery[0] || DEFAULT_COVERS[product.slug] || ''
  }
  gallery = gallery.filter((item) => item !== cover)
  if (cover) gallery = [cover, ...gallery].slice(0, 24)
  const saved = await saveProductCms(
    {
      ...product,
      imageUrl: cover,
      galleryUrls: gallery,
    },
    username,
  )
  return { ok: true, product: saved.product, reason: 'Picture removed from this product.' }
}

export async function setProductCover(slug, imageUrl, username = 'admin') {
  const product = await readProductCms(slug)
  if (!product) return { ok: false, reason: 'Unknown product.' }
  const cover = cleanUrl(imageUrl)
  if (!cover) return { ok: false, reason: 'Missing image URL.' }
  const gallery = [cover, ...(product.galleryUrls || []).filter((item) => item !== cover)].slice(0, 24)
  const saved = await saveProductCms(
    {
      ...product,
      imageUrl: cover,
      galleryUrls: gallery,
    },
    username,
  )
  return { ok: true, product: saved.product, reason: 'Cover picture updated.' }
}

export async function createProductCms(body = {}, username = 'admin') {
  const name = cleanText(body.name, 80)
  const slug = slugify(body.slug || name, 60)
  if (!name) return { ok: false, reason: 'Enter a product name.' }
  if (!slug || RESERVED_SLUGS.has(slug)) return { ok: false, reason: 'Choose a different product web address.' }
  if (catalogDefaults().some((item) => item.slug === slug) || (await customSlugs()).includes(slug)) {
    return { ok: false, reason: 'That product address is already in the catalog.' }
  }
  const price = Number(body.price)
  const qty = cleanText(body.qty || '100', 12) || '100'
  if (!Number.isFinite(price) || price < 0) return { ok: false, reason: 'Enter a starting quantity price.' }
  const categories = await readCategories()
  const family = categories.some((item) => item.id === body.family) ? body.family : categories[0].id
  const record = {
    slug,
    custom: true,
    enabled: true,
    name,
    h1: cleanText(body.h1, 160) || `${name} printing`,
    title: cleanText(body.title, 160) || `${name} | Stevdan Prints`,
    description: cleanText(body.description, 220) || `Order ${name.toLowerCase()} from Stevdan Prints. Upload your file and see the print price before you order.`,
    blurb: cleanText(body.blurb, 220) || name,
    copy: [cleanText(body.blurb, 220) || `${name} from the Hicksville shop.`, 'Choose size, material, and quantity. The print price updates on the page.'],
    imageUrl: cleanUrl(body.imageUrl),
    galleryUrls: [],
    base: { [qty]: Math.round(price * 100) / 100 },
    sizes: cleanSizes(body.sizes, [{ id: 'standard', label: cleanText(body.sizeLabel, 80) || 'Standard', factor: 1, note: '' }]),
    stocks: cleanStocks(body.stocks, [{ id: 'standard', label: cleanText(body.stockLabel, 80) || 'Standard stock', factor: 1 }]),
    family,
    path: `/product.html?slug=${encodeURIComponent(slug)}`,
    updatedAt: new Date().toISOString(),
    updatedBy: cleanText(username, 80),
  }
  await storeSet(`cms:product:${slug}`, record)
  const slugs = await customSlugs()
  slugs.push(slug)
  await storeSet('cms:custom-products', slugs)
  const book = (await storeGet('pricebook')) || {}
  await storeSet('pricebook', {
    ...book,
    bases: { ...(book.bases || {}), [slug]: record.base },
    shipping: book.shipping || { ground: 8.95, faster: 18.95, freeAt: 75 },
    updatedAt: record.updatedAt,
    updatedBy: username,
  })
  return { ok: true, product: await readProductCms(slug) }
}

export async function deleteProductCms(slug, username = 'admin') {
  const id = cleanText(slug, 60)
  const current = await readProductCms(id)
  if (!current) return { ok: false, reason: 'Unknown product.' }
  if (!current.custom) {
    const saved = await saveProductCms({ ...current, enabled: false }, username)
    return { ok: true, product: saved.product, removed: false, reason: 'Built-in product hidden from the shop. You can set it live again.' }
  }
  await storeDel(`cms:product:${id}`)
  await storeSet(
    'cms:custom-products',
    (await customSlugs()).filter((item) => item !== id),
  )
  const book = (await storeGet('pricebook')) || {}
  const bases = { ...(book.bases || {}) }
  delete bases[id]
  await storeSet('pricebook', { ...book, bases, updatedAt: new Date().toISOString(), updatedBy: username })
  return { ok: true, removed: true, reason: 'Product removed from the catalog.' }
}

export async function removeMedia(id, username = 'admin') {
  const fileId = cleanText(id, 40)
  if (!fileId) return { ok: false, reason: 'Missing picture.' }
  const media = (await listMedia()).filter((item) => item.id !== fileId)
  await storeSet('cms:media', media)
  await storeDel(`cms:media:${fileId}`)
  return { ok: true, media, reason: 'Picture removed from the library.', updatedBy: username }
}

export async function publicCms() {
  const [site, productList, media, categories, work] = await Promise.all([
    readSiteCms(),
    listProductCms(),
    listMedia(),
    readCategories(),
    readWork(),
  ])
  return {
    status: 200,
    ok: true,
    mode: storeMode(),
    site,
    categories,
    work: work.saved ? work.items : null,
    products: productList.map((product) => ({
      slug: product.slug,
      enabled: product.enabled !== false,
      custom: Boolean(product.custom),
      name: product.name,
      h1: product.h1,
      blurb: product.blurb,
      description: product.description,
      copy: product.copy,
      imageUrl: product.imageUrl,
      galleryUrls: product.galleryUrls,
      base: product.base,
      sizes: product.sizes,
      stocks: product.stocks,
      family: product.family,
      path: product.path || productPath(product),
    })),
    mediaCount: media.length,
    updatedAt: site.updatedAt || null,
  }
}
