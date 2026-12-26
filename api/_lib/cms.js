import { products } from '../../src/data/catalog.js'
import { allSellableProducts, digitalProducts } from '../../src/data/digital.js'
import { putBlob, storeGet, storeSet, storeMode, listIds } from './store.js'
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
    enabled: true,
    imageUrl: DEFAULT_COVERS[product.slug] || (product.file ? `/images/digital/${product.file}` : ''),
    galleryUrls: [],
  }))
}

const SITE_DEFAULTS = {
  heroBrand: 'Stevdan\nPrints',
  heroHeadline: 'Business printing with the price on the page.',
  heroLede: 'Choose cards, flyers, stickers, or banners, upload your file, and see the print price before you order. A person checks the artwork before press.',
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
  'Upload your file, choose the stock, and see the price before you order. A person checks the artwork before it goes to press.': SITE_DEFAULTS.heroLede,
  'Shop Products': SITE_DEFAULTS.heroCtaLabel,
  'Get Design Help': SITE_DEFAULTS.heroSecondaryLabel,
  'Shop bestsellers': SITE_DEFAULTS.catalogKicker,
  'Business cards, flyers, stickers, banners, brochures, and menus': SITE_DEFAULTS.catalogHeading,
  'Professional business printing, made simple. Printed in New York. Shipped nationwide.': SITE_DEFAULTS.heroLede,
  'Most orders ship in 1–3 business days. Rush options available.': SITE_DEFAULTS.heroLede,
  'Most orders ship in 1–3 business days, and rush production is available when you need it sooner. Pickup in Hicksville is free.': SITE_DEFAULTS.heroLede,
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
    heroImage: cleanText(body.heroImage ?? current.heroImage, 400),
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
  if (!defaults) return null
  const saved = (await storeGet(`cms:product:${id}`)) || {}
  const book = (await storeGet('pricebook')) || {}
  const base = { ...defaults.base, ...(book.bases?.[id] || {}), ...(saved.base || {}) }
  return {
    ...defaults,
    ...saved,
    slug: id,
    base,
    enabled: saved.enabled !== false,
    imageUrl: legacyCover(saved.imageUrl) || saved.imageUrl || defaults.imageUrl,
    galleryUrls: Array.isArray(saved.galleryUrls) ? saved.galleryUrls : [],
    copy: Array.isArray(saved.copy) && saved.copy.length ? saved.copy : defaults.copy,
  }
}

export async function listProductCms() {
  const items = []
  for (const product of catalogDefaults()) {
    items.push(await readProductCms(product.slug))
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

  const base = {}
  const incomingBase = body.base && typeof body.base === 'object' ? body.base : current.base
  for (const [qty, value] of Object.entries(incomingBase || {})) {
    const amount = Number(value)
    if (!Number.isFinite(amount) || amount < 0) continue
    base[String(qty)] = Math.round(amount * 100) / 100
  }

  const next = {
    slug,
    enabled: body.enabled !== false && body.enabled !== 'false',
    name: cleanText(body.name ?? current.name, 80) || current.name,
    h1: cleanText(body.h1 ?? current.h1, 160) || current.h1,
    title: cleanText(body.title ?? current.title, 160) || current.title,
    description: cleanText(body.description ?? current.description, 220) || current.description,
    blurb: cleanText(body.blurb ?? current.blurb, 220) || current.blurb,
    copy: copy.length ? copy : current.copy,
    imageUrl: cleanText(body.imageUrl ?? current.imageUrl, 400) || current.imageUrl,
    galleryUrls: Array.isArray(body.galleryUrls)
      ? body.galleryUrls.map((url) => cleanText(url, 400)).filter(Boolean).slice(0, 12)
      : current.galleryUrls,
    base,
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
  if (decoded.buffer.length > 4.5 * 1024 * 1024) {
    return { ok: false, reason: 'Image max is 4.5 MB.' }
  }

  const fileId = token(10)
  const pathname = `cms/media/${fileId}-${fileName.replace(/[^\w.-]+/g, '_')}`
  const blob = await putBlob(pathname, decoded.buffer, decoded.contentType)
  let url = blob.url
  if (!url) {
    if (decoded.buffer.length > 400 * 1024) {
      return {
        ok: false,
        reason: 'Connect BLOB_READ_WRITE_TOKEN for durable image uploads over 400 KB.',
      }
    }
    url = `data:${decoded.contentType};base64,${decoded.buffer.toString('base64')}`
  }

  const record = {
    id: fileId,
    fileName,
    contentType: decoded.contentType,
    bytes: decoded.buffer.length,
    url,
    mode: blob.ok ? blob.mode : 'inline',
    uploadedAt: new Date().toISOString(),
    uploadedBy: cleanText(username, 80),
    alt: cleanText(body.alt || fileName, 160),
  }

  const media = await listMedia()
  media.unshift(record)
  await storeSet('cms:media', media.slice(0, 80))
  await storeSet(`cms:media:${fileId}`, record)

  let product = null
  if (body.assignSlug) {
    const current = await readProductCms(body.assignSlug)
    if (current) {
      const mode = String(body.assignMode || 'cover').toLowerCase()
      const gallery = [url, ...(current.galleryUrls || []).filter((item) => item !== url)].slice(0, 12)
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
  const target = cleanText(imageUrl, 400)
  if (!target) return { ok: false, reason: 'Missing image URL.' }
  let gallery = (product.galleryUrls || []).filter((item) => item !== target)
  let cover = product.imageUrl
  if (cover === target) {
    cover = gallery[0] || DEFAULT_COVERS[product.slug] || ''
  }
  gallery = gallery.filter((item) => item !== cover)
  if (cover) gallery = [cover, ...gallery].slice(0, 12)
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
  const cover = cleanText(imageUrl, 400)
  if (!cover) return { ok: false, reason: 'Missing image URL.' }
  const gallery = [cover, ...(product.galleryUrls || []).filter((item) => item !== cover)].slice(0, 12)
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

export async function publicCms() {
  const [site, productList, media] = await Promise.all([readSiteCms(), listProductCms(), listMedia()])
  return {
    status: 200,
    ok: true,
    mode: storeMode(),
    site,
    products: productList.map((product) => ({
      slug: product.slug,
      enabled: product.enabled !== false,
      name: product.name,
      h1: product.h1,
      blurb: product.blurb,
      description: product.description,
      copy: product.copy,
      imageUrl: product.imageUrl,
      galleryUrls: product.galleryUrls,
      base: product.base,
    })),
    mediaCount: media.length,
    updatedAt: site.updatedAt || null,
  }
}
