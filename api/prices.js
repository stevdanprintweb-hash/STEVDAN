import { storeGet, storeMode } from './_lib/store.js'
import { products } from '../src/data/catalog.js'
import { allSellableProducts } from '../src/data/digital.js'

const DEFAULT_SHIPPING = { ground: 8.95, faster: 18.95, freeAt: 75 }

export function catalogSnapshot() {
  return allSellableProducts(products).map((product) => ({
    slug: product.slug,
    name: product.name,
    base: { ...product.base },
    sizes: product.sizes.map((size) => ({ id: size.id, label: size.label })),
    stocks: product.stocks.map((stock) => ({ id: stock.id, label: stock.label, factor: stock.factor })),
  }))
}

export async function readPriceBook() {
  const saved = (await storeGet('pricebook')) || {}
  return {
    bases: saved.bases || {},
    shipping: { ...DEFAULT_SHIPPING, ...(saved.shipping || {}) },
    notes: saved.notes || '',
    updatedAt: saved.updatedAt || null,
    updatedBy: saved.updatedBy || null,
    catalog: catalogSnapshot(),
    mode: storeMode(),
  }
}

export async function pricesResult(query = {}) {
  const book = await readPriceBook()
  const slug = String(query.slug || '').trim()
  if (slug) {
    return {
      status: 200,
      ok: true,
      mode: book.mode,
      slug,
      base: book.bases[slug] || null,
      shipping: book.shipping,
      catalog: book.catalog.find((item) => item.slug === slug) || null,
      updatedAt: book.updatedAt,
    }
  }
  return { status: 200, ok: true, ...book }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, reason: 'Use GET.' })
    return
  }
  const result = await pricesResult(req.query || {})
  res.status(result.status).json(result)
}
