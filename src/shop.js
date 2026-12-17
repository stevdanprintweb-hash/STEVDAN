import { EMAIL, products } from './data/catalog.js'
import { digitalCatalog } from './data/digital.js'
import { applyCms } from './cms-client.js'

const CART_KEY = 'stevdan-cart'
const ORDER_KEY = 'stevdan-order'
const ACCOUNTS_KEY = 'stevdan-accounts'
const SESSION_KEY = 'stevdan-session'
let GROUND = 8.95
let FASTER = 18.95
let FREE_AT = 75

async function applyPriceBook(slug, prices) {
  try {
    const response = await fetch(slug ? `/api/prices?slug=${encodeURIComponent(slug)}` : '/api/prices')
    const book = await response.json()
    if (book?.shipping) {
      if (Number.isFinite(Number(book.shipping.ground))) GROUND = Number(book.shipping.ground)
      if (Number.isFinite(Number(book.shipping.faster))) FASTER = Number(book.shipping.faster)
      if (Number.isFinite(Number(book.shipping.freeAt))) FREE_AT = Number(book.shipping.freeAt)
    }
    const override = book?.base || book?.bases?.[slug]
    if (!prices || !override || !slug) return prices
    const sizeIds = Object.keys(prices)
    const firstSize = sizeIds[0]
    const firstStock = Object.keys(prices[firstSize] || {})[0]
    if (!firstSize || !firstStock) return prices
    for (const qty of Object.keys(override)) {
      const target = Number(override[qty])
      const current = Number(prices[firstSize][firstStock][qty])
      if (!Number.isFinite(target) || !Number.isFinite(current) || current <= 0) continue
      const ratio = target / current
      for (const sizeId of sizeIds) {
        for (const stockId of Object.keys(prices[sizeId] || {})) {
          if (prices[sizeId][stockId][qty] == null) continue
          prices[sizeId][stockId][qty] = Math.round(Number(prices[sizeId][stockId][qty]) * ratio * 100) / 100
        }
      }
    }
  } catch {
    // Keep baked-in catalog prices if the price API is offline.
  }
  return prices
}

const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char])

const money = (value) => `$${Number(value).toFixed(2)}`

function readCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items))
  paintCount(items)
}

function slimOrderForCloud(order) {
  return {
    ...order,
    items: (order.items || []).map((item) => {
      const copy = { ...item }
      if (typeof copy.preview === 'string' && copy.preview.length > 6000) {
        copy.preview = ''
        copy.previewOmitted = true
      }
      if (typeof copy.fileData === 'string' && copy.fileData.length > 2000) {
        copy.fileData = ''
        copy.fileOmitted = true
      }
      return copy
    }),
  }
}

async function cloudSaveOrder(order) {
  try {
    const response = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(slimOrderForCloud(order)),
    })
    const result = await response.json().catch(() => ({}))
    if (!response.ok || result?.ok === false) {
      order.cloud = {
        ok: false,
        mode: result?.mode || 'error',
        reason: result?.reason || `Cloud order API failed (${response.status}).`,
      }
      return order
    }
    if (result?.order) {
      order.id = result.order.id || order.id
      order.accessToken = result.order.accessToken || order.accessToken
      order.cloud = {
        ok: Boolean(result.ok),
        mode: result.mode || 'unknown',
        reason: result.reason || '',
      }
      order.status = { ...(order.status || {}), cloud: true, saved: true }
      if (Array.isArray(result.order.history)) order.history = result.order.history
      if (result.email) order.email = result.email
      else if (result.order.email) order.email = result.order.email
    } else {
      order.cloud = { ok: false, mode: 'offline', reason: result?.reason || 'Cloud order API did not accept the ticket.' }
    }
    const preview = order.items?.find((item) => typeof item.preview === 'string' && item.preview.startsWith('data:image'))
    if (preview?.preview && order.accessToken) {
      try {
        const cloudPreview = (await artworkCloudPreview(preview.preview)) || preview.preview
        const fileResponse = await fetch('/api/files', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            orderId: order.id,
            email: order.customer?.email,
            accessToken: order.accessToken,
            fileName: `${order.items[0]?.slug || 'art'}-preview.jpg`,
            dataUrl: cloudPreview,
          }),
        })
        const fileResult = await fileResponse.json().catch(() => ({}))
        if (fileResult?.file) {
          order.files = [fileResult.file, ...(order.files || [])].slice(0, 10)
          if (fileResult.file.url && preview) preview.previewUrl = fileResult.file.url
        }
      } catch {
        // Order already saved; artwork attach is best-effort.
      }
    }
  } catch {
    order.cloud = { ok: false, mode: 'offline', reason: 'Cloud order API unreachable. Browser ticket kept as backup.' }
  }
  return order
}

async function cloudFetchOrders(email) {
  const session = readSession()
  if (!session?.token) return []
  try {
    // Cloud lists require a signed-in session token (email alone is rejected by the API).
    const params = new URLSearchParams({ sessionToken: session.token })
    if (email) params.set('email', email)
    const response = await fetch(`/api/orders?${params}`)
    const result = await response.json()
    return Array.isArray(result?.orders) ? result.orders : []
  } catch {
    return []
  }
}

async function cloudFetchOrder({ orderId, accessToken, email }) {
  if (!orderId || !accessToken) return null
  try {
    const params = new URLSearchParams({
      id: orderId,
      accessToken,
    })
    if (email) params.set('email', email)
    const response = await fetch(`/api/orders?${params}`)
    const result = await response.json()
    return result?.ok && result.order ? result.order : null
  } catch {
    return null
  }
}

function paintCount(items = readCart()) {
  document.querySelectorAll('[data-cart-count]').forEach((node) => {
    node.textContent = String(items.length)
  })
}

function hex(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

function bytesFromHex(value) {
  const out = new Uint8Array(value.length / 2)
  for (let i = 0; i < out.length; i += 1) out[i] = Number.parseInt(value.slice(i * 2, i * 2 + 2), 16)
  return out
}

async function hashPassword(password, saltHex) {
  const salt = saltHex ? bytesFromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16))
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, 256)
  return { salt: saltHex || hex(salt), hash: hex(bits) }
}

function readAccounts() {
  try {
    const parsed = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
  } catch {
    return null
  }
}

function writeSession(session) {
  if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  else localStorage.removeItem(SESSION_KEY)
  paintSession()
}

function paintSession() {
  const session = readSession()
  const label = session ? session.name.split(' ')[0] : 'Sign in'
  document.querySelectorAll('[data-account-link]').forEach((link) => {
    link.textContent = label
    link.setAttribute('aria-label', session ? `Account for ${session.name}` : 'Sign in')
  })
  document.querySelectorAll('[data-sign-out]').forEach((button) => {
    button.hidden = !session
  })
}

async function artworkPreview(file) {
  if (!file.type.startsWith('image/')) return ''
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  return canvas.toDataURL('image/jpeg', 0.82)
}

/** Smaller JPEG for cloud / admin when Blob is missing (inline KV-safe). */
async function artworkCloudPreview(dataUrl) {
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image')) return ''
  try {
    const response = await fetch(dataUrl)
    const blob = await response.blob()
    const bitmap = await createImageBitmap(blob)
    const scale = Math.min(1, 480 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close?.()
    return canvas.toDataURL('image/jpeg', 0.72)
  } catch {
    return dataUrl.length <= 350000 ? dataUrl : ''
  }
}

function shipCost(subtotal, method) {
  if (method === 'pickup') return 0
  if (method === 'faster') return FASTER
  return subtotal >= FREE_AT ? 0 : GROUND
}

function subtotal(items) {
  return items.reduce((sum, item) => sum + Number(item.price), 0)
}

const toggle = document.querySelector('.nav-toggle')
const nav = document.querySelector('#site-nav')
toggle?.addEventListener('click', () => {
  const open = nav.classList.toggle('is-open')
  toggle.setAttribute('aria-expanded', String(open))
})

/* Mega menu open/close + preview motion is handled in initReferenceMotion(). */

paintCount()
paintSession()

document.querySelectorAll('[data-photo-set]').forEach((set) => {
  const main = set.querySelector('.photo-main')
  set.querySelectorAll('.photo-thumbs button').forEach((button) => {
    button.addEventListener('click', () => {
      main.src = button.dataset.src
      set.querySelectorAll('.photo-thumbs button').forEach((other) => {
        other.setAttribute('aria-pressed', String(other === button))
      })
    })
  })
})

const slider = document.querySelector('[data-slider]')
if (slider) {
  const slides = [...slider.querySelectorAll('[data-slide]')]
  const dots = [...slider.querySelectorAll('[data-slider-dot]')]
  let index = 0
  let timer = 0
  const show = (next) => {
    index = (next + slides.length) % slides.length
    slides.forEach((slide, i) => {
      const on = i === index
      slide.hidden = !on
      slide.classList.toggle('is-on', on)
    })
    dots.forEach((dot, i) => dot.setAttribute('aria-selected', String(i === index)))
  }
  const queue = () => {
    window.clearInterval(timer)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    timer = window.setInterval(() => show(index + 1), 6000)
  }
  slider.querySelector('[data-slider-prev]')?.addEventListener('click', () => {
    show(index - 1)
    queue()
  })
  slider.querySelector('[data-slider-next]')?.addEventListener('click', () => {
    show(index + 1)
    queue()
  })
  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      show(i)
      queue()
    })
  })
  show(0)
  queue()
}

const searchAliases = {
  banner: ['banners'],
  banners: ['banner'],
  card: ['cards', 'business'],
  cards: ['card', 'business'],
  flyer: ['flyers'],
  flyers: ['flyer'],
  poster: ['posters'],
  posters: ['poster'],
  sticker: ['stickers', 'label', 'labels'],
  stickers: ['sticker', 'label', 'labels'],
  label: ['labels', 'sticker', 'stickers'],
  labels: ['label', 'sticker', 'stickers'],
  window: ['windows', 'cling', 'graphics'],
  scarf: ['scarves'],
  scarves: ['scarf'],
  brochure: ['brochures'],
  brochures: ['brochure'],
  menu: ['menus'],
  menus: ['menu'],
  package: ['packaging', 'mailer', 'mailers', 'box', 'boxes'],
  packaging: ['package', 'mailer', 'mailers', 'box', 'boxes'],
  letterhead: ['letterheads', 'stationery'],
  letterheads: ['letterhead', 'stationery'],
  stationery: ['letterhead', 'letterheads', 'envelope', 'envelopes'],
}

const searchIndex = [
  ...products.map((product) => ({
    name: product.name,
    href: `/${product.slug}.html`,
    blurb: product.blurb,
    haystack: `${product.name} ${product.blurb} ${product.slug.replace(/-/g, ' ')} ${product.h1}`.toLowerCase(),
  })),
  {
    name: 'Scarves',
    href: '/scarves.html',
    blurb: 'Head, neck, and twill scarves printed with your artwork.',
    haystack: 'scarves scarf head neck twill printed fabric apparel ready-to-order priced',
  },
  ...digitalCatalog.flatMap((group) =>
    group.items
      .map((item) => {
        const slug = String(item.file || '').replace(/\.webp$/, '')
        return {
          name: item.name,
          href: `/digital/${slug}.html`,
          blurb: `${group.category}. ${item.text}`,
          haystack: `${item.name} ${group.category} ${item.text} ${slug.replace(/-/g, ' ')} ready-to-order priced`.toLowerCase(),
        }
      })
      .filter((item) => !['business-cards', 'flyers'].includes(item.href.split('/').pop().replace(/\.html$/, ''))),
  ),
]

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

function wordHit(words, token) {
  return words.some((word) => word === token || (token.length >= 4 && word.startsWith(token)))
}

function alternativesFor(word) {
  return [word, ...(searchAliases[word] || [])]
}

function scoreItem(item, term) {
  const needle = term.trim().toLowerCase()
  if (!needle) return 1
  const queryWords = tokenize(needle)
  if (!queryWords.length) return 1
  const nameWords = tokenize(item.name)
  const hayWords = tokenize(item.haystack)
  const name = item.name.toLowerCase()
  let score = 0
  if (name === needle) score += 100
  if (name.startsWith(needle)) score += 40
  if (name.includes(needle)) score += 20
  for (const word of queryWords) {
    const alts = alternativesFor(word)
    const nameMatch = alts.some((alt) => wordHit(nameWords, alt))
    const hayMatch = alts.some((alt) => wordHit(hayWords, alt))
    if (!nameMatch && !hayMatch) return 0
    score += nameMatch ? 25 : 6
  }
  return score
}

function matches(haystack, term, name = '') {
  return scoreItem({ name, haystack }, term) > 0
}

const searchForm = document.querySelector('[data-product-search]')
const searchBox = document.querySelector('#q')
const searchResults = document.querySelector('#search-results')
const searchEmpty = document.querySelector('#search-empty')
const query = new URLSearchParams(window.location.search).get('q')?.trim() || ''
if (searchBox && query) searchBox.value = query

let readinessFilter = 'all'
let familyFilter = 'all'

function filterCards(term) {
  const cards = [...document.querySelectorAll('.store-card')]
  if (!cards.length) return 0
  let visible = 0
  for (const card of cards) {
    const name = card.querySelector('strong')?.textContent || ''
    const haystack = (card.dataset.search || card.textContent || '').toLowerCase()
    const readiness = card.dataset.ready || (haystack.includes('quote-led') ? 'quote' : 'ready')
    const family = card.dataset.family || 'more'
    const readyOk = readinessFilter === 'all' || readiness === readinessFilter
    const familyOk = familyFilter === 'all' || family === familyFilter
    const show = readyOk && familyOk && (!term.trim() || matches(haystack, term, name))
    card.hidden = !show
    if (show) visible += 1
  }
  const shopCount = document.querySelector('#shop-count')
  if (shopCount) shopCount.textContent = visible ? `${visible} product${visible === 1 ? '' : 's'} shown` : 'No products shown'
  if (searchEmpty) {
    searchEmpty.hidden = visible > 0 || (!term.trim() && readinessFilter === 'all' && familyFilter === 'all')
  }
  return visible
}

document.querySelectorAll('[data-ready-filter]').forEach((button) => {
  button.addEventListener('click', () => {
    readinessFilter = button.dataset.readyFilter || 'all'
    document.querySelectorAll('[data-ready-filter]').forEach((node) => {
      node.setAttribute('aria-pressed', String(node === button))
    })
    filterCards(searchBox?.value || query || '')
  })
})

document.querySelectorAll('[data-family-filter]').forEach((button) => {
  button.addEventListener('click', () => {
    familyFilter = button.dataset.familyFilter || 'all'
    document.querySelectorAll('[data-family-filter]').forEach((node) => {
      node.setAttribute('aria-pressed', String(node === button))
    })
    filterCards(searchBox?.value || query || '')
  })
})

function paintSuggestions(term) {
  if (!searchResults || !searchBox) return
  const needle = term.trim()
  if (needle.length < 2) {
    searchResults.hidden = true
    searchResults.innerHTML = ''
    return
  }
  const ranked = searchIndex
    .map((item) => ({ ...item, score: scoreItem(item, needle) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, 8)
  if (!ranked.length) {
    searchResults.innerHTML = `<a class="find-hit find-all" style="--i:0" href="/shop.html?q=${encodeURIComponent(needle)}" role="option">No exact match — search the shop for “${esc(needle)}”</a>`
    searchResults.hidden = false
    return
  }
  searchResults.innerHTML = `${ranked
    .map(
      (item, index) =>
        `<a class="find-hit" style="--i:${index}" href="${item.href}" role="option"><strong>${esc(item.name)}</strong><span>${esc(item.blurb)}</span></a>`,
    )
    .join('')}<a class="find-hit find-all" style="--i:${ranked.length}" href="/shop.html?q=${encodeURIComponent(needle)}" role="option">See all shop results for “${esc(needle)}”</a>`
  searchResults.hidden = false
}

function syncSearch(term, { suggest = true } = {}) {
  filterCards(term)
  if (suggest) paintSuggestions(term)
}

if (query) syncSearch(query, { suggest: false })
else if (document.querySelector('.store-grid .store-card')) filterCards('')

searchBox?.addEventListener('input', () => {
  const term = searchBox.value
  const onShop = Boolean(document.querySelector('.store-grid .store-card'))
  if (onShop) {
    filterCards(term)
    const url = new URL(window.location.href)
    if (term.trim()) url.searchParams.set('q', term.trim())
    else url.searchParams.delete('q')
    history.replaceState(null, '', `${url.pathname}${url.search}`)
  }
  paintSuggestions(term)
})

searchBox?.addEventListener('focus', () => paintSuggestions(searchBox.value))

searchForm?.addEventListener('submit', (event) => {
  const term = searchBox?.value?.trim() || ''
  const onShop = Boolean(document.querySelector('.store-grid .store-card'))
  if (onShop) {
    event.preventDefault()
    syncSearch(term, { suggest: false })
    searchResults && (searchResults.hidden = true)
    const url = new URL(window.location.href)
    if (term) url.searchParams.set('q', term)
    else url.searchParams.delete('q')
    history.replaceState(null, '', `${url.pathname}${url.search}`)
  }
})

document.querySelector('[data-clear-search]')?.addEventListener('click', () => {
  if (searchBox) searchBox.value = ''
  syncSearch('', { suggest: false })
  history.replaceState(null, '', window.location.pathname)
  searchBox?.focus()
})

document.addEventListener('click', (event) => {
  if (!searchForm?.contains(event.target)) {
    if (searchResults) searchResults.hidden = true
  }
})

searchBox?.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && searchResults) searchResults.hidden = true
})

const builder = document.querySelector('#builder')
if (builder) {
  const form = document.querySelector('#options')
  let prices = JSON.parse(builder.dataset.prices)
  const priceNode = document.querySelector('#price')
  const errorNode = document.querySelector('#form-error')
  const fileInput = document.querySelector('#file')
  const fileNote = document.querySelector('#file-note')
  const fileCheck = document.querySelector('#file-check')
  const preview = document.querySelector('#preview')
  const sizeNote = document.querySelector('#size-note')
  const customSize = document.querySelector('#custom-size')
  const customW = document.querySelector('#custom-w')
  const customH = document.querySelector('#custom-h')
  const unit = builder.dataset.unit || 'in'
  const baseW = Number(builder.dataset.baseW || 0)
  const baseH = Number(builder.dataset.baseH || 0)
  const maxW = Number(builder.dataset.maxW || 0)
  const maxH = Number(builder.dataset.maxH || 0)
  let studioDesignData = null
  let studioImage = null

  const factorOf = (select) => Number(select?.selectedOptions?.[0]?.dataset.factor || 1)
  let firstSizeId = Object.keys(prices)[0]
  const customAreaFactor = () => {
    const width = Number(customW?.value)
    const height = Number(customH?.value)
    if (!width || !height || !baseW || !baseH) return 1.15
    const area = (width * height) / (baseW * baseH)
    return Math.max(1.08, Math.round(area * 1.12 * 100) / 100)
  }
  const selectedPrice = () => {
    const sizeId = form.size.value === 'custom' ? firstSizeId : form.size.value
    const base = Number(prices[sizeId][form.stock.value][form.qty.value])
    const area = form.size.value === 'custom' ? customAreaFactor() : 1
    const next = base * area * factorOf(form.sides) * factorOf(form.corners) * factorOf(form.turn) * factorOf(form.proof)
    return Math.round(next * 100) / 100
  }
  const sizeLabel = () => {
    if (form.size.value !== 'custom') return form.size.selectedOptions[0].textContent
    const width = Number(customW?.value)
    const height = Number(customH?.value)
    if (!width || !height) return `Custom size (${unit})`
    return `Custom ${width} × ${height} ${unit}`
  }

  const shipEstimate = document.querySelector('#ship-estimate')
  const shipZip = document.querySelector('#ship-zip')
  const turnNote = document.querySelector('#turn-note')
  const stage = document.querySelector('#stage')
  const addBusinessDays = (start, days) => {
    const date = new Date(start)
    let left = days
    while (left > 0) {
      date.setDate(date.getDate() + 1)
      const day = date.getDay()
      if (day !== 0 && day !== 6) left -= 1
    }
    return date
  }
  const formatDay = (date) =>
    date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  const transitDaysForZip = (zip) => {
    const prefix = Number(String(zip).slice(0, 3))
    if (!Number.isFinite(prefix)) return [3, 5]
    if (prefix >= 100 && prefix <= 149) return [1, 2]
    if (prefix >= 150 && prefix <= 299) return [2, 3]
    if (prefix >= 300 && prefix <= 399) return [2, 4]
    if (prefix >= 400 && prefix <= 599) return [3, 5]
    if (prefix >= 600 && prefix <= 799) return [3, 5]
    if (prefix >= 800 && prefix <= 999) return [4, 6]
    return [3, 5]
  }
  const paintShipEstimate = () => {
    if (!shipEstimate) return
    const price = Number(selectedPrice())
    const fasterTurn = form.turn?.value === 'faster'
    const prodLow = fasterTurn ? 1 : 3
    const prodHigh = fasterTurn ? 2 : 5
    const method = form.querySelector('input[name="shipEstimateMethod"]:checked')?.value || 'ground'
    const ground = price >= 75 ? 'Ground shipping free on this item' : 'Ground shipping $8.95'
    const zipDigits = String(shipZip?.value || '').replace(/\D/g, '').slice(0, 5)
    const start = new Date()
    if (method === 'pickup') {
      const readyLow = addBusinessDays(start, prodLow)
      const readyHigh = addBusinessDays(start, prodHigh)
      shipEstimate.textContent = `Pickup estimate after approval: ${formatDay(readyLow)} – ${formatDay(readyHigh)}. Free at the Hicksville facility when ready.`
      return
    }
    const transit = method === 'faster' ? [1, 2] : zipDigits.length === 5 ? transitDaysForZip(zipDigits) : [3, 5]
    const arriveLow = addBusinessDays(start, prodLow + transit[0])
    const arriveHigh = addBusinessDays(start, prodHigh + transit[1])
    const shipLine = method === 'faster' ? 'Faster shipping $18.95' : ground
    const zipLine = zipDigits.length === 5 ? `ZIP ${zipDigits}: ` : ''
    shipEstimate.textContent = `${zipLine}Estimated arrival ${formatDay(arriveLow)} – ${formatDay(arriveHigh)} after approval (${prodLow}–${prodHigh} production + ${transit[0]}–${transit[1]} transit). ${shipLine}. Facility confirms the in-hand date before press.`
  }
  const syncCustomSize = () => {
    const custom = form.size.value === 'custom'
    if (customSize) customSize.hidden = !custom
    if (sizeNote) {
      sizeNote.textContent = custom
        ? `Enter width and height in ${unit}. Price scales from ${baseW} × ${baseH} ${unit}.`
        : form.size.selectedOptions[0].dataset.note || ''
    }
  }
  const paintPrice = () => {
    const price = Number(selectedPrice())
    priceNode.textContent = price.toFixed(2)
    const turnOption = form.turn?.selectedOptions?.[0]
    if (turnNote && turnOption) {
      turnNote.textContent =
        turnOption.dataset.turnNote ||
        'Standard production is typically 3–5 business days after the file is approved. Faster production shortens the press schedule and raises the print price. Shipping is separate, and the facility confirms the in-hand date before printing.'
    }
    paintShipEstimate()
  }

  form.size.addEventListener('change', () => {
    syncCustomSize()
    paintPrice()
  })
  ;['stock', 'sides', 'corners', 'turn', 'qty', 'proof'].forEach((name) => {
    form[name]?.addEventListener('change', paintPrice)
  })
  customW?.addEventListener('input', paintPrice)
  customH?.addEventListener('input', paintPrice)
  shipZip?.addEventListener('input', paintShipEstimate)
  form.querySelectorAll('input[name="shipEstimateMethod"]').forEach((input) => {
    input.addEventListener('change', paintShipEstimate)
  })
  syncCustomSize()
  paintPrice()
  applyPriceBook(builder.dataset.slug, prices).then((next) => {
    prices = next || prices
    firstSizeId = Object.keys(prices)[0]
    paintPrice()
  })

  const showStage = (node) => {
    if (!stage || !node) return
    stage.replaceChildren(node)
  }

  const renderFileCheck = (rows) => {
    if (!fileCheck) return
    fileCheck.hidden = !rows.length
    fileCheck.innerHTML = rows.length
      ? `<p class="file-check-title">Automatic artwork review</p><ul>${rows
          .map((row) => `<li data-state="${esc(row.state)}"><strong>${esc(row.label)}</strong><span>${esc(row.detail)}</span></li>`)
          .join('')}</ul>`
      : ''
  }

  builder.querySelectorAll('.design').forEach((button) => {
    button.addEventListener('click', () => {
      builder.querySelectorAll('.design').forEach((other) => {
        other.setAttribute('aria-pressed', String(other === button))
      })
      fileInput.value = ''
      studioDesignData = null
      fileNote.textContent = ''
      renderFileCheck([])
      preview.replaceChildren()
      errorNode.textContent = ''
      const piece = button.querySelector('.piece')
      if (piece) showStage(piece.cloneNode(true))
    })
  })

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0]
    preview.replaceChildren()
    studioDesignData = null
    if (!file) {
      renderFileCheck([])
      return
    }
    if (file.size > 40 * 1024 * 1024) {
      fileInput.value = ''
      fileNote.textContent = 'That file is over 40 MB. Export a smaller PDF and try again.'
      renderFileCheck([
        { state: 'fail', label: 'File size', detail: 'Over 40 MB. Compress or export a leaner PDF.' },
      ])
      return
    }
    builder.querySelectorAll('.design').forEach((button) => button.setAttribute('aria-pressed', 'false'))
    errorNode.textContent = ''
    const rows = [
      { state: 'pass', label: 'Format', detail: `${file.name} accepted for upload.` },
      {
        state: file.size > 20 * 1024 * 1024 ? 'warn' : 'pass',
        label: 'File size',
        detail: `${(file.size / (1024 * 1024)).toFixed(1)} MB of 40 MB max.`,
      },
      { state: 'warn', label: 'Bleed', detail: 'Extend art 0.125 in past trim when the product needs bleed.' },
      { state: 'warn', label: 'Safe margin', detail: 'Keep critical type and logos 0.125 in inside trim.' },
      { state: 'pass', label: 'Facility review', detail: 'A person still checks size, bleed, and cut paths before press.' },
    ]
    if (file.type.startsWith('image/')) {
      const image = document.createElement('img')
      image.alt = `Your artwork, ${file.name}`
      const url = URL.createObjectURL(file)
      image.src = url
      image.onload = () => {
        const shortSide = Math.min(image.naturalWidth, image.naturalHeight)
        const dpiGuess = baseW ? shortSide / Math.min(baseW, baseH || baseW) : shortSide / 2
        rows.splice(2, 0, {
          state: dpiGuess < 200 ? 'fail' : dpiGuess < 280 ? 'warn' : 'pass',
          label: 'Resolution',
          detail: `${image.naturalWidth}×${image.naturalHeight} px (~${Math.round(dpiGuess)} ppi vs finished size). Prefer ~300 ppi or a PDF.`,
        })
        renderFileCheck(rows)
        fileNote.textContent = `${file.name} attached. Review the checklist above before adding to cart.`
        URL.revokeObjectURL(url)
      }
      preview.append(image)
      showStage(image.cloneNode(true))
    } else if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
      rows.splice(2, 0, {
        state: 'pass',
        label: 'PDF preferred',
        detail: 'Outline or embed fonts. Keep a Cut path for die-cut jobs.',
      })
      renderFileCheck(rows)
      fileNote.textContent = `${file.name} attached. PDF preferred for type and trim. Facility preflight still runs before press.`
    } else {
      rows[0] = { state: 'warn', label: 'Format', detail: 'Use PDF, PNG, or JPG for the most reliable print path.' }
      renderFileCheck(rows)
      fileNote.textContent = `${file.name} is attached. Use PDF, PNG, or JPG when possible.`
    }
  })

  const studioCanvas = document.querySelector('#studio-canvas')
  const studioHeadline = document.querySelector('#studio-headline')
  const studioSub = document.querySelector('#studio-sub')
  const studioBg = document.querySelector('#studio-bg')
  const studioInk = document.querySelector('#studio-ink')
  const studioImageInput = document.querySelector('#studio-image')
  const studioNote = document.querySelector('#studio-note')
  const paintStudio = () => {
    if (!studioCanvas) return
    const ctx = studioCanvas.getContext('2d')
    const w = studioCanvas.width
    const h = studioCanvas.height
    const bleed = 18
    const safe = 36
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = studioBg?.value || '#1d4e89'
    ctx.fillRect(0, 0, w, h)
    if (studioImage) {
      const scale = Math.min(w / studioImage.width, h / studioImage.height)
      const dw = studioImage.width * scale
      const dh = studioImage.height * scale
      ctx.globalAlpha = 0.35
      ctx.drawImage(studioImage, (w - dw) / 2, (h - dh) / 2, dw, dh)
      ctx.globalAlpha = 1
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'
    ctx.setLineDash([6, 6])
    ctx.strokeRect(bleed, bleed, w - bleed * 2, h - bleed * 2)
    ctx.strokeStyle = 'rgba(255,220,120,0.7)'
    ctx.strokeRect(safe, safe, w - safe * 2, h - safe * 2)
    ctx.setLineDash([])
    ctx.fillStyle = studioInk?.value || '#ffffff'
    ctx.font = '700 42px Georgia, serif'
    ctx.fillText(studioHeadline?.value || 'Your headline', safe + 8, safe + 52)
    ctx.font = '400 22px system-ui, sans-serif'
    ctx.fillText(studioSub?.value || 'Supporting line', safe + 8, safe + 92)
    ctx.font = '12px system-ui, sans-serif'
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.fillText('Dashed white = bleed · gold = safe area', safe + 8, h - 18)
  }
  ;[studioHeadline, studioSub, studioBg, studioInk].forEach((input) => {
    input?.addEventListener('input', paintStudio)
  })
  studioImageInput?.addEventListener('change', () => {
    const file = studioImageInput.files?.[0]
    if (!file) {
      studioImage = null
      paintStudio()
      return
    }
    const image = new Image()
    const url = URL.createObjectURL(file)
    image.onload = () => {
      studioImage = image
      URL.revokeObjectURL(url)
      paintStudio()
    }
    image.src = url
  })
  document.querySelector('#studio-clear')?.addEventListener('click', () => {
    if (studioHeadline) studioHeadline.value = ''
    if (studioSub) studioSub.value = ''
    if (studioImageInput) studioImageInput.value = ''
    studioImage = null
    paintStudio()
    if (studioNote) studioNote.textContent = 'Canvas cleared.'
  })
  document.querySelector('#studio-apply')?.addEventListener('click', () => {
    if (!studioCanvas) return
    paintStudio()
    studioDesignData = studioCanvas.toDataURL('image/jpeg', 0.92)
    fileInput.value = ''
    builder.querySelectorAll('.design').forEach((button) => button.setAttribute('aria-pressed', 'false'))
    preview.replaceChildren()
    const image = document.createElement('img')
    image.alt = 'Browser design for this order'
    image.src = studioDesignData
    preview.append(image)
    showStage(image.cloneNode(true))
    renderFileCheck([
      { state: 'pass', label: 'Browser design', detail: 'Layout applied with bleed and safe guides shown.' },
      { state: 'warn', label: 'Proof tip', detail: 'Hold for a free PDF proof if placement must match exactly.' },
      { state: 'pass', label: 'Facility review', detail: 'A person still checks the file before press.' },
    ])
    fileNote.textContent = 'Browser design applied. You can still upload a PDF later to replace it.'
    if (studioNote) studioNote.textContent = 'Design applied to this order.'
    errorNode.textContent = ''
  })
  paintStudio()

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const design = builder.querySelector('.design[aria-pressed="true"]')
    const file = fileInput.files?.[0]
    if (form.size.value === 'custom') {
      const width = Number(customW?.value)
      const height = Number(customH?.value)
      if (!width || !height) {
        errorNode.textContent = `Enter custom width and height in ${unit}.`
        return
      }
      if ((maxW && width > maxW) || (maxH && height > maxH)) {
        errorNode.textContent = `Custom size max is ${maxW} × ${maxH} ${unit}.`
        return
      }
    }
    if (!design && !file && !studioDesignData) {
      errorNode.textContent = 'Upload a PDF, PNG, or JPG — or apply a browser design before adding to cart.'
      errorNode.scrollIntoView({ block: 'center', behavior: 'smooth' })
      fileInput?.focus?.()
      return
    }
    const item = currentItem(
      file ? `File: ${file.name}` : studioDesignData ? 'Browser design' : design.dataset.designName,
    )
    if (file?.type.startsWith('image/')) item.preview = await artworkPreview(file)
    else if (studioDesignData) item.preview = studioDesignData
    const items = readCart()
    items.push(item)
    try {
      writeCart(items)
    } catch {
      delete item.preview
      writeCart(items)
    }
    window.location.href = '/cart.html'
  })

  const currentItem = (designName) => ({
    id: crypto.randomUUID(),
    slug: builder.dataset.slug,
    name: builder.dataset.name,
    design: designName,
    size: sizeLabel(),
    stock: form.stock.selectedOptions[0].textContent,
    sides: form.sides?.selectedOptions?.[0]?.textContent || 'Front only',
    corners: form.corners?.selectedOptions?.[0]?.textContent || '',
    turn: form.turn?.selectedOptions?.[0]?.textContent || 'Standard',
    proof: form.proof?.selectedOptions?.[0]?.textContent || '',
    qty: form.qty.value,
    notes: form.notes.value.trim(),
    price: Number(selectedPrice()),
  })

  document.querySelector('#save-design')?.addEventListener('click', () => {
    const saved = currentItem(studioDesignData ? 'Browser design (saved)' : 'Saved design. Upload the file again.')
    if (studioDesignData) saved.preview = studioDesignData
    saved.savedAt = new Date().toISOString()
    const list = readDesigns()
    list.unshift(saved)
    writeDesigns(list.slice(0, 30))
    const note = document.querySelector('#save-note')
    if (note) note.textContent = 'Saved in this browser. Open Sign in to order it again. Uploaded files are not stored.'
  })
}

const DESIGNS_KEY = 'stevdan-designs'

function readDesigns() {
  try {
    const parsed = JSON.parse(localStorage.getItem(DESIGNS_KEY) || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeDesigns(items) {
  localStorage.setItem(DESIGNS_KEY, JSON.stringify(items))
}

function lineMarkup(item, { removable = false } = {}) {
  const previewSrc =
    (typeof item.previewUrl === 'string' && item.previewUrl) ||
    (typeof item.preview === 'string' && item.preview.startsWith('data:image') ? item.preview : '')
  const art = previewSrc
    ? `<img class="art-preview" src="${esc(previewSrc)}" alt="Uploaded artwork for ${esc(item.name)}">`
    : ''
  return `<article class="line">
    ${art}
    <h2>${esc(item.name)}</h2>
    <p>${esc(item.design)} · ${esc(item.size)} · ${esc(item.stock)} · ${esc(item.sides || 'Front only')}${item.corners ? ` · ${esc(item.corners)}` : ''} · ${esc(item.turn || 'Standard')}${item.proof ? ` · ${esc(item.proof)}` : ''} · Quantity ${esc(item.qty)}</p>
    ${item.notes ? `<p>${esc(item.notes)}</p>` : ''}
    <p class="line-price">${money(item.price)}</p>
    ${removable ? `<button type="button" data-remove="${esc(item.id)}">Remove</button>` : ''}
  </article>`
}

function ticketMail(order, copy) {
  const lines = [
    order.id,
    order.paymentLabel,
    `${copy.due} ${money(order.total)}`,
    '',
    ...order.items.map(
      (item) =>
        `${item.name} · ${item.design} · ${item.size} · ${item.stock} · qty ${item.qty} · ${money(item.price)}`,
    ),
    '',
    order.customer.name,
    order.customer.street,
    `${order.customer.city}, ${order.customer.state} ${order.customer.zip}`,
    `${order.customer.email} · ${order.customer.phone}`,
  ]
  return `mailto:${EMAIL}?subject=${encodeURIComponent(`Print order ${order.id}`)}&body=${encodeURIComponent(lines.join('\n'))}`
}

function paymentCopy(method, payment = 'cod') {
  if (payment === 'card-paid') {
    return {
      label: 'Paid by card',
      due: 'Paid',
      ticket: 'Card payment completed through Stripe Checkout. Keep this ticket for the facility.',
    }
  }
  if (payment === 'card') {
    return {
      label: 'Pay by card (Stripe Checkout)',
      due: 'Pay by card',
      ticket:
        'Card checkout uses Stripe when STRIPE_SECRET_KEY is set on the host. Apple Pay and Google Pay appear in Stripe Checkout when Stripe enables them for the account.',
    }
  }
  if (payment === 'card-test') {
    return {
      label: 'Card (browser test). No charge on this ticket.',
      due: 'Card test · no charge',
      ticket:
        'This ticket is marked for card billing in test mode. No card was charged. Add STRIPE_SECRET_KEY on the host for live card checkout.',
    }
  }
  if (method === 'pickup') {
    return {
      label: 'Cash at pickup — convenient if you prefer not to pay online.',
      due: 'Due at pickup',
      ticket: 'Pay this amount in cash when you pick up the order. Card checkout is available when Stripe is connected.',
    }
  }
  return {
    label: 'Cash on delivery — pay when the order arrives if you prefer.',
    due: 'Due on delivery',
    ticket: 'Pay this amount in cash when the order is delivered. Card checkout is available when Stripe is connected.',
  }
}

const cartRoot = document.querySelector('#cart-root')
if (cartRoot) {
  const empty = document.querySelector('#cart-empty')
  const paint = () => {
    const items = readCart()
    if (!items.length) {
      cartRoot.innerHTML = ''
      empty.hidden = false
      return
    }
    empty.hidden = true
    const total = subtotal(items)
    const shipping = total >= FREE_AT ? 0 : GROUND
    const away = Math.max(0, FREE_AT - total)
    cartRoot.innerHTML = `${items.map((item) => lineMarkup(item, { removable: true })).join('')}
      <p>${away === 0 ? 'Nationwide ground shipping is free on this order.' : `${money(away)} more in print for free nationwide shipping.`}</p>
      <p class="price">Print ${money(total)} + shipping ${money(shipping)} = ${money(total + shipping)}</p>
      <p>Pay by card at checkout when Stripe is connected. Cash on delivery or pickup stays available as a convenience.</p>
      <div class="actions">
        <a class="button" href="/checkout.html">Checkout</a>
        <a class="button ghost" href="/shop.html">Keep shopping</a>
      </div>`
  }
  cartRoot.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove]')
    if (!button) return
    writeCart(readCart().filter((item) => item.id !== button.dataset.remove))
    paint()
  })
  applyPriceBook().then(() => paint())
  paint()
}

const checkout = document.querySelector('#checkout')
if (checkout) {
  const lines = document.querySelector('#checkout-lines')
  const totalNode = document.querySelector('#checkout-total')
  const dueNode = document.querySelector('#checkout-due')
  const errorNode = document.querySelector('#checkout-error')
  const addressFields = document.querySelector('#address-fields')
  const codLabel = document.querySelector('#cod-label')
  const items = readCart()
  if (!items.length) {
    lines.innerHTML = '<p>The order is empty. <a href="/shop.html">Choose a product</a>.</p>'
    checkout.querySelector('button').disabled = true
    for (const node of checkout.querySelectorAll('h2, fieldset')) node.hidden = true
    totalNode.textContent = 'Add a product before checkout.'
    dueNode.textContent = 'No payment is due on an empty cart.'
  } else {
    lines.innerHTML = items.map(lineMarkup).join('')
  }

  const shipMethod = () => {
    const value = checkout.ship?.value
    if (value === 'faster' || value === 'pickup') return value
    return 'ground'
  }

  const payMethod = () => {
    const value = checkout.pay?.value
    if (value === 'card') return 'card'
    if (value === 'card-test') return 'card-test'
    return 'cod'
  }

  const paintTotal = () => {
    if (!readCart().length) return
    const method = shipMethod()
    const payment = payMethod()
    const copy = paymentCopy(method, payment)
    const goods = subtotal(readCart())
    const shipping = shipCost(goods, method)
    const due = goods + shipping
    const pickup = method === 'pickup'
    if (addressFields) addressFields.hidden = pickup
    for (const input of addressFields?.querySelectorAll('input') || []) {
      input.required = !pickup
      input.disabled = pickup
    }
    if (codLabel && payment === 'cod') codLabel.textContent = copy.label
    const payNote = document.querySelector('#pay-note')
    if (payNote) {
      payNote.textContent =
        payment === 'card'
          ? 'Card opens Stripe Checkout when STRIPE_SECRET_KEY is set. Apple Pay and Google Pay appear there when enabled on the Stripe account. Without a key, the order saves as card-ready with no charge.'
          : payment === 'card-test'
            ? 'Card test mode saves the order without charging.'
            : 'Cash remains available. Card checkout is preferred when Stripe is connected.'
    }
    checkout.querySelector('button').textContent =
      payment === 'card'
        ? 'Continue to card payment'
        : payment === 'card-test'
          ? 'Place card-test order'
          : pickup
            ? 'Place cash at pickup order'
            : 'Place cash on delivery order'
    totalNode.textContent = `Print ${money(goods)} + shipping ${money(shipping)} = ${money(due)}`
    dueNode.textContent =
      payment === 'card'
        ? `${copy.due}: ${money(due)}. You finish payment on Stripe.`
        : payment === 'card-test'
          ? `${copy.due}. Print + shipping total ${money(due)}.`
          : `${copy.due}: ${money(due)}. No card is charged.`
  }
  checkout.addEventListener('change', paintTotal)
  paintTotal()

  const session = readSession()
  const gate = document.querySelector('#checkout-account')
  if (gate) {
    gate.innerHTML = session
      ? `<p class="checkout-account-ok">Signed in as <strong>${esc(session.name)}</strong>. <a href="/account.html">Account</a></p>`
      : `<p class="checkout-account-guest">Guest checkout is open — enter your contact details below. Or <a href="/account.html">sign in</a> to keep orders on your account.</p>`
  }
  if (session) {
    const nameInput = checkout.querySelector('[name="name"]')
    const emailInput = checkout.querySelector('[name="email"]')
    if (nameInput && !nameInput.value) nameInput.value = session.name
    if (emailInput && !emailInput.value) emailInput.value = session.email
  }

  // Prefer cash when Stripe is not the active path for test/live COD flow.
  const codRadio = checkout.querySelector('input[name="pay"][value="cod"]')
  const cardRadio = checkout.querySelector('input[name="pay"][value="card"]')
  if (codRadio && cardRadio?.checked) {
    cardRadio.checked = false
    codRadio.checked = true
  }

  checkout.addEventListener('submit', async (event) => {
    event.preventDefault()
    const current = readCart()
    if (!current.length) {
      errorNode.textContent = 'Add a product before you place the order.'
      return
    }
    const data = new FormData(checkout)
    const pay = String(data.get('pay') || 'cod')
    if (!['cod', 'card', 'card-test'].includes(pay)) {
      errorNode.textContent = 'Choose cash on delivery, card, or card test mode.'
      return
    }
    const customer = {
      name: String(data.get('name') || '').trim(),
      email: String(data.get('email') || '').trim(),
      phone: String(data.get('phone') || '').trim(),
      street: String(data.get('street') || '').trim(),
      city: String(data.get('city') || '').trim(),
      state: String(data.get('state') || '').trim().toUpperCase(),
      zip: String(data.get('zip') || '').trim(),
    }
    const problems = []
    if (!customer.name) problems.push('Add the name for the shipment.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) problems.push('Add a real email address.')
    if (customer.phone.replace(/\D/g, '').length < 10) problems.push('Add a phone number.')
    const method = shipMethod()
    if (method === 'pickup') {
      customer.street = '459 S Broadway'
      customer.city = 'Hicksville'
      customer.state = 'NY'
      customer.zip = '11801'
    } else {
      if (!customer.street || !customer.city) problems.push('Add the street and city.')
      if (!/^[A-Z]{2}$/.test(customer.state)) problems.push('Use the two-letter state code.')
      if (!/^\d{5}(-\d{4})?$/.test(customer.zip)) problems.push('Use a 5-digit ZIP code.')
    }
    if (problems.length) {
      errorNode.textContent = problems.join(' ')
      return
    }
    if (!readSession()) {
      writeSession({ name: customer.name, email: customer.email, guest: true })
    }
    const goods = subtotal(current)
    const shipping = shipCost(goods, method)
    const payment = pay === 'card' ? 'card' : pay === 'card-test' ? 'card-test' : 'cod'
    const order = {
      id: `SD-${Math.floor(100000 + Math.random() * 900000)}`,
      items: current,
      customer,
      method,
      payment,
      paymentLabel:
        payment === 'card'
          ? 'Card · Stripe Checkout'
          : payment === 'card-test'
            ? 'Card (browser test) · no charge'
            : method === 'pickup'
              ? 'Cash at pickup'
              : 'Cash on delivery',
      shipping,
      total: Math.round((goods + shipping) * 100) / 100,
      placedAt: new Date().toISOString(),
      proof: (() => {
        const wantsDesign = current.some((item) => /design review/i.test(item.proof || ''))
        const wantsHold = current.some((item) => /pdf proof|hold for approval|hold for a proof/i.test(item.proof || ''))
        if (wantsDesign) {
          return {
            version: 1,
            status: 'design',
            note: 'Design review before the run.',
            updatedAt: new Date().toISOString(),
          }
        }
        if (wantsHold) {
          return {
            version: 1,
            status: 'hold',
            note: 'Free PDF proof held. Approve on /proof-approval.html before press.',
            updatedAt: new Date().toISOString(),
          }
        }
        return {
          version: 1,
          status: 'page-check',
          note: 'Free artwork check. Facility checks the file, then prints.',
          updatedAt: new Date().toISOString(),
        }
      })(),
      status: {
        saved: true,
        proof: current.some((item) => /design review/i.test(item.proof || ''))
          ? 'waiting'
          : current.some((item) => /pdf proof|hold for approval|hold for a proof/i.test(item.proof || ''))
            ? 'waiting'
            : 'page-check',
        printing: 'waiting',
        shipped: 'waiting',
        payment: payment === 'card' ? 'pending' : payment === 'card-test' ? 'test' : 'cod',
      },
    }
    const button = checkout.querySelector('button')
    button.disabled = true
    errorNode.textContent = payment === 'card' ? 'Starting card payment…' : 'Saving the order…'
    order.email = { ok: false, error: 'Confirmation email pending cloud save.' }
    const saved = JSON.stringify(order)
    sessionStorage.setItem(ORDER_KEY, saved)
    localStorage.setItem(ORDER_KEY, saved)
    let history = []
    try {
      const prior = JSON.parse(localStorage.getItem('stevdan-orders') || '[]')
      history = Array.isArray(prior) ? prior : []
    } catch {
      history = []
    }
    history.unshift(order)
    localStorage.setItem('stevdan-orders', JSON.stringify(history.slice(0, 20)))
    errorNode.textContent = 'Saving order to the cloud…'
    await cloudSaveOrder(order)
    if (!order.cloud?.ok) {
      errorNode.textContent =
        order.cloud?.reason || 'Could not save this order to the cloud store. Try again in a moment.'
      button.disabled = false
      return
    }
    history[0] = order
    const synced = JSON.stringify(order)
    sessionStorage.setItem(ORDER_KEY, synced)
    localStorage.setItem(ORDER_KEY, synced)
    localStorage.setItem('stevdan-orders', JSON.stringify(history.slice(0, 20)))

    if (payment === 'card') {
      try {
        const response = await fetch('/api/checkout', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            orderId: order.id,
            email: customer.email,
            total: order.total,
            items: [
              ...current.map((item) => ({ name: item.name || item.design || 'Print item', price: item.price })),
              ...(shipping > 0 ? [{ name: 'Shipping', price: shipping }] : []),
            ],
          }),
        })
        const result = await response.json()
        if (result?.url) {
          localStorage.removeItem(CART_KEY)
          paintCount([])
          window.location.href = result.url
          return
        }
        order.payment = 'card-test'
        order.paymentLabel = 'Card-ready · Stripe not connected · no charge'
        order.status = { ...order.status, payment: 'mock' }
        order.email = { ok: false, error: result?.reason || 'Stripe is not connected. Order saved without a charge.' }
        const fallback = JSON.stringify(order)
        sessionStorage.setItem(ORDER_KEY, fallback)
        localStorage.setItem(ORDER_KEY, fallback)
        history[0] = order
        localStorage.setItem('stevdan-orders', JSON.stringify(history.slice(0, 20)))
        errorNode.textContent = result?.reason || 'Stripe is not connected. Saving as card-ready without a charge.'
      } catch {
        order.payment = 'card-test'
        order.paymentLabel = 'Card-ready · checkout API unreachable · no charge'
        order.status = { ...order.status, payment: 'mock' }
        const fallback = JSON.stringify(order)
        sessionStorage.setItem(ORDER_KEY, fallback)
        localStorage.setItem(ORDER_KEY, fallback)
        history[0] = order
        localStorage.setItem('stevdan-orders', JSON.stringify(history.slice(0, 20)))
        errorNode.textContent = 'Card checkout could not start. Order saved as card-ready without a charge.'
      }
    }

    localStorage.removeItem(CART_KEY)
    paintCount([])
    window.location.href = '/order.html'
  })
}

const orderRoot = document.querySelector('#order-root')
if (orderRoot && document.querySelector('body') && window.location.pathname.endsWith('/order.html')) {
  let order = null
  try {
    order = JSON.parse(sessionStorage.getItem(ORDER_KEY) || localStorage.getItem(ORDER_KEY) || 'null')
  } catch {
    order = null
  }
  const paidParams = new URLSearchParams(window.location.search)
  if (order?.id && paidParams.get('paid') === '1') {
    order.payment = 'card-paid'
    order.paymentLabel = 'Paid by card · Stripe'
    order.status = { ...(order.status || {}), payment: 'paid' }
    const saved = JSON.stringify(order)
    sessionStorage.setItem(ORDER_KEY, saved)
    localStorage.setItem(ORDER_KEY, saved)
    const history = savedOrders().map((item) => (item.id === order.id ? order : item))
    if (!history.some((item) => item.id === order.id)) history.unshift(order)
    writeOrderHistory(history)
  }
  if (order?.id) {
    const when = new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'America/New_York',
    }).format(new Date(order.placedAt))
    const copy = paymentCopy(order.method, order.payment)
    const proof = order.proof || { version: 1, status: 'page-check', note: 'Proof status is saved on this ticket.' }
    const shipLabel =
      order.method === 'faster' ? 'Faster shipping' : order.method === 'ground' ? 'Ground shipping' : 'Hicksville pickup'
    const emailOk = Boolean(order.email?.ok)
    const emailCopy = emailOk
      ? `Confirmation sent to ${esc(order.customer.email)}${order.email.shop === false ? '. Facility copy pending.' : ' and the facility.'}`
      : esc(order.email?.error || 'Confirmation email was not sent yet.')
    const itemCards = (order.items || [])
      .map((item) => {
        const src =
          (typeof item.previewUrl === 'string' && item.previewUrl) ||
          (typeof item.preview === 'string' && item.preview.startsWith('data:image') ? item.preview : '')
        return `<article class="order-success-line">
          <div class="order-success-thumb">${
            src
              ? `<img src="${esc(src)}" alt="Artwork for ${esc(item.name)}">`
              : `<span aria-hidden="true">${esc(String(item.name || 'P').slice(0, 1))}</span>`
          }</div>
          <div>
            <strong>${esc(item.name)}</strong>
            <p>${esc([item.design, item.size, item.stock, item.qty ? `Qty ${item.qty}` : ''].filter(Boolean).join(' · '))}</p>
          </div>
          <b>${money(item.price ?? item.total)}</b>
        </article>`
      })
      .join('')

    orderRoot.innerHTML = `<section class="order-success" data-order-success>
      <canvas class="order-confetti" aria-hidden="true"></canvas>
      <header class="order-success-hero">
        <div class="order-success-badge" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M5 12.5 9.5 17 19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
        <p class="order-success-kicker">Order confirmed</p>
        <h1>You're all set.</h1>
        <p class="order-success-lede">Print job <strong>${esc(order.id)}</strong> is on the board. Placed ${esc(when)} Eastern.</p>
        <div class="order-success-actions">
          <a class="button buy" href="/order-status.html">Track this order</a>
          <a class="button ghost" href="/shop.html">Keep shopping</a>
        </div>
      </header>

      <div class="order-success-metrics">
        <article>
          <span>Amount due</span>
          <strong>${money(order.total)}</strong>
          <small>${esc(copy.due)}</small>
        </article>
        <article>
          <span>Fulfillment</span>
          <strong>${esc(shipLabel)}</strong>
          <small>${money(order.shipping)} shipping</small>
        </article>
        <article>
          <span>Payment</span>
          <strong>${esc((order.paymentLabel || 'Cash').split('·')[0].trim())}</strong>
          <small>${esc(copy.due)}</small>
        </article>
        <article>
          <span>Email</span>
          <strong>${emailOk ? 'Sent' : 'Pending'}</strong>
          <small>${emailCopy}</small>
        </article>
      </div>

      <div class="order-success-layout">
        <div class="order-success-panel">
          <div class="order-success-panel-head">
            <h2>Job details</h2>
            <p>What goes to press for ${esc(order.customer.name)}.</p>
          </div>
          <div class="order-success-lines">${itemCards}</div>
          <div class="order-success-address">
            <h3>${order.method === 'pickup' ? 'Pickup' : 'Ship to'}</h3>
            <p>${esc(order.customer.name)}<br>${esc(order.customer.street)}<br>${esc(order.customer.city)}, ${esc(order.customer.state)} ${esc(order.customer.zip)}</p>
            <p>${esc(order.customer.email)} · ${esc(order.customer.phone)}</p>
          </div>
        </div>

        <aside class="order-success-side">
          <div class="order-success-panel">
            <h2>Next steps</h2>
            <ol class="order-success-steps">
              <li><strong>Artwork check</strong><span>${esc(proof.note || 'Facility reviews the file.')}</span></li>
              <li><strong>Press</strong><span>We print after proof is clear.</span></li>
              <li><strong>${order.method === 'pickup' ? 'Pickup' : 'Ship'}</strong><span>${
                order.method === 'pickup'
                  ? 'Collect at 459 S Broadway, Hicksville, NY.'
                  : 'We ship to the address on this ticket.'
              }</span></li>
            </ol>
            <p class="actions order-success-proof">
              <button class="button ghost" type="button" data-proof-action="approve" data-order="${esc(order.id)}">Mark proof approved</button>
              <button class="button ghost" type="button" data-proof-action="change" data-order="${esc(order.id)}">Request a change (v${esc(String(Number(proof.version || 1) + 1))})</button>
            </p>
            <p id="proof-note" class="note" role="status">Proof actions update the cloud order when connected.</p>
          </div>
          <div class="order-success-panel soft">
            <h2>Ticket tools</h2>
            <p>${esc(order.cloud?.reason || (order.accessToken ? 'Cloud ticket saved.' : 'Browser backup only until cloud accepts the order.'))}</p>
            ${order.accessToken ? `<p class="note">Access token: <code>${esc(order.accessToken)}</code></p>` : ''}
            <div class="order-success-tools">
              ${emailOk ? '' : `<a class="button" href="${ticketMail(order, copy)}">Email this ticket</a>`}
              <button class="button ghost" type="button" data-reorder="${esc(order.id)}">Reorder this job</button>
            </div>
            <p class="note">Reorder puts the same options in the cart. Upload the file again.</p>
          </div>
        </aside>
      </div>
    </section>`
    launchOrderCelebration(orderRoot.querySelector('[data-order-success]'))
  }
}

function launchOrderCelebration(root) {
  if (!root) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  root.classList.add('is-live')
  if (reduce) return
  const canvas = root.querySelector('.order-confetti')
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const colors = ['#0f3f3c', '#2ec79a', '#ff9b72', '#7ec8ff', '#c4b496', '#fff9f0']
  let width = 0
  let height = 0
  const pieces = []
  const resize = () => {
    width = canvas.width = Math.floor(root.clientWidth * (window.devicePixelRatio || 1))
    height = canvas.height = Math.floor(Math.min(520, root.clientHeight || 520) * (window.devicePixelRatio || 1))
    canvas.style.width = '100%'
    canvas.style.height = `${Math.min(520, root.clientHeight || 520)}px`
  }
  resize()
  for (let i = 0; i < 86; i += 1) {
    pieces.push({
      x: Math.random() * width,
      y: -Math.random() * height * 0.4,
      r: 3 + Math.random() * 5,
      vx: -1.8 + Math.random() * 3.6,
      vy: 2.2 + Math.random() * 3.4,
      rot: Math.random() * Math.PI,
      vr: -0.2 + Math.random() * 0.4,
      color: colors[i % colors.length],
      life: 1,
    })
  }
  let frame = 0
  const tick = () => {
    frame += 1
    ctx.clearRect(0, 0, width, height)
    pieces.forEach((p) => {
      p.x += p.vx
      p.y += p.vy
      p.vy += 0.045
      p.rot += p.vr
      p.life -= 0.0065
      if (p.life <= 0) return
      ctx.save()
      ctx.globalAlpha = Math.max(0, p.life)
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.fillStyle = p.color
      ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9)
      ctx.restore()
    })
    if (frame < 140) requestAnimationFrame(tick)
    else ctx.clearRect(0, 0, width, height)
  }
  requestAnimationFrame(tick)
  window.addEventListener('resize', resize, { once: true })
}

const callDesk = document.querySelector('#call-desk')
const callFab = document.querySelector('[data-call-fab]')
if (callFab && !document.querySelector('#call-page-form')) callFab.hidden = false
document.querySelectorAll('[data-open-call]').forEach((button) => {
  button.addEventListener('click', () => callDesk?.showModal())
})
document.querySelectorAll('[data-close-call]').forEach((button) => {
  button.addEventListener('click', () => callDesk?.close())
})

function armCallSend(form) {
  const phone = form?.querySelector('input[name="phone"]')
  const send = form?.querySelector('.call-desk-send')
  if (!phone || !send) return
  const sync = () => {
    send.disabled = !String(phone.value || '').trim()
  }
  phone.addEventListener('input', sync)
  sync()
}

function submitCallForm(form, status) {
  const phone = String(new FormData(form).get('phone') || '').trim()
  if (!phone) {
    if (status) status.textContent = 'Add a phone number so we can call you.'
    return
  }
  if (status) status.textContent = 'Opening your email to the facility…'
  mailDesk(form, "We'll call you — callback request")
}

document.querySelector('#call-form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  submitCallForm(event.currentTarget, document.querySelector('#call-status'))
})

document.querySelector('#call-page-form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  submitCallForm(event.currentTarget, document.querySelector('#call-page-status'))
})

armCallSend(document.querySelector('#call-form'))
armCallSend(document.querySelector('#call-page-form'))

document.querySelector('#corporate-form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  mailDesk(event.currentTarget, 'Corporate print rep request')
})

document.querySelector('#wholesale-form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  mailDesk(event.currentTarget, 'Business account / wholesale request')
})

document.querySelector('#review-ask-form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  const form = event.currentTarget
  const data = new FormData(form)
  const customerEmail = String(data.get('email') || '').trim()
  const subject = `Thanks for printing with Stevdan Prints — quick review?`
  const body = String(data.get('note') || '').trim()
  window.location.href = `mailto:${encodeURIComponent(customerEmail)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
})

document.querySelector('#citation-form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  mailDesk(event.currentTarget, 'Citation / NAP cleanup note')
})

function savedOrders() {
  try {
    const list = JSON.parse(localStorage.getItem('stevdan-orders') || '[]')
    if (Array.isArray(list) && list.length) return list
  } catch {
    /* keep the single ticket below */
  }
  try {
    const one = JSON.parse(localStorage.getItem(ORDER_KEY) || 'null')
    return one?.id ? [one] : []
  } catch {
    return []
  }
}

function statusCard(order) {
  const when = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/New_York',
  }).format(new Date(order.placedAt))
  const proof = order.proof || { version: 1, status: 'waiting', note: 'Waiting on the facility.' }
  const proofDone = proof.status === 'approved' || proof.status === 'page-check'
  const proofLabel =
    proof.status === 'approved'
      ? `Approved · v${proof.version}`
      : proof.status === 'change'
        ? `Change requested · next v${proof.version}`
        : proof.status === 'hold'
          ? `PDF proof hold · v${proof.version}`
          : proof.status === 'design'
            ? `Design review · v${proof.version}`
            : proof.status === 'page-check'
              ? `No separate proof · v${proof.version}`
              : `Waiting · v${proof.version}`
  return `<article class="line">
    <p class="kicker">${esc(order.id)}</p>
    <p>Saved ${esc(when)} Eastern. Support: <a href="mailto:${EMAIL}?subject=${encodeURIComponent(`Order ${order.id}`)}">email this order number</a> or call (646) 796-8947.</p>
    <ol class="status-rail">
      <li class="is-done"><strong>Order saved</strong><span>The ticket is in this browser.</span></li>
      <li class="${proofDone ? 'is-done' : ''}"><strong>Proof</strong><span>${esc(proofLabel)}. ${esc(proof.note || '')}</span></li>
      <li><strong>Printing</strong><span>Unmarked until the facility starts the run.</span></li>
      <li><strong>Shipped</strong><span>Unmarked until a carrier update exists.</span></li>
    </ol>
    <p class="actions">
      <button class="button ghost" type="button" data-proof-action="approve" data-order="${esc(order.id)}">Mark proof approved</button>
      <button class="button ghost" type="button" data-proof-action="change" data-order="${esc(order.id)}">Request a change</button>
    </p>
    ${order.items.map(lineMarkup).join('')}
    <p class="price">${money(order.total)}</p>
    <p><button class="button ghost" type="button" data-reorder="${esc(order.id)}">Reorder this job</button></p>
  </article>`
}

function writeOrderHistory(orders) {
  localStorage.setItem('stevdan-orders', JSON.stringify(orders.slice(0, 20)))
  const latest = orders[0]
  if (latest) {
    const saved = JSON.stringify(latest)
    sessionStorage.setItem(ORDER_KEY, saved)
    localStorage.setItem(ORDER_KEY, saved)
  }
}

async function notifyProof(order, action) {
  try {
    const response = await fetch('/api/proof', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        orderId: order.id,
        action,
        email: order.customer?.email || '',
        accessToken: order.accessToken || '',
        version: order.proof?.version || 1,
        note: order.proof?.note || '',
      }),
    })
    return await response.json()
  } catch {
    return { ok: false, reason: 'Proof notice could not reach the facility API.' }
  }
}

async function updateProof(orderId, action) {
  const orders = savedOrders()
  const index = orders.findIndex((item) => item.id === orderId)
  if (index < 0) return null
  const order = { ...orders[index] }
  const version = Number(order.proof?.version || 1)
  if (action === 'approve') {
    order.proof = {
      version,
      status: 'approved',
      note: 'Customer marked the proof approved. Facility notified when email is connected.',
      updatedAt: new Date().toISOString(),
    }
    order.status = { ...(order.status || {}), proof: 'approved' }
  } else {
    order.proof = {
      version: version + 1,
      status: 'change',
      note: `Customer requested a change. Next proof version is v${version + 1}.`,
      updatedAt: new Date().toISOString(),
    }
    order.status = { ...(order.status || {}), proof: 'change' }
  }
  const notice = await notifyProof(order, action)
  if (notice?.reason) order.proof.note = `${order.proof.note} ${notice.reason}`
  orders[index] = order
  writeOrderHistory(orders)
  return order
}

const statusRoot = document.querySelector('#status-root')
async function paintStatusRoot() {
  if (!statusRoot) return
  let orders = savedOrders()
  const session = readSession()
  if (session?.email) {
    const cloudOrders = await cloudFetchOrders(session.email)
    if (cloudOrders.length) {
      const byId = new Map(orders.map((item) => [item.id, item]))
      for (const item of cloudOrders) byId.set(item.id, { ...byId.get(item.id), ...item })
      orders = [...byId.values()].sort((a, b) => String(b.placedAt || '').localeCompare(String(a.placedAt || '')))
      writeOrderHistory(orders)
    }
  }
  const lookup = `<form id="cloud-order-lookup" class="checkout" style="margin:0 0 1.2rem">
    <p class="note">Look up one cloud order with the order id and access token from your confirmation email. Signed-in accounts can also sync from the button below.</p>
    <label><span>Order id</span><input name="orderId" type="text" autocomplete="off" required placeholder="SD-…" value=""></label>
    <label><span>Access token</span><input name="accessToken" type="text" autocomplete="off" required placeholder="From confirmation email" value=""></label>
    <label><span>Order email (optional)</span><input name="email" type="email" autocomplete="email" value="${esc(session?.email || '')}"></label>
    <button class="button ghost" type="submit">Load this order</button>
    ${session?.token ? '<button class="button ghost" type="button" data-sync-session>Sync signed-in orders</button>' : '<p class="note">Or <a href="/account.html">sign in</a> to sync all orders for your account.</p>'}
    <p id="cloud-lookup-note" class="note" aria-live="polite"></p>
  </form>`
  statusRoot.innerHTML = `${lookup}${
    orders.length
      ? `${orders.map(statusCard).join('')}
      <p class="note">Cloud sync keeps tickets available across phones when KV is connected. Browser backup remains as fallback.</p>`
      : '<p>No order is saved here yet. Place an order, load one with id + access token, or sign in.</p>'
  }`
  document.querySelector('#cloud-order-lookup')?.addEventListener('submit', async (event) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const note = document.querySelector('#cloud-lookup-note')
    if (note) note.textContent = 'Loading…'
    const cloudOrder = await cloudFetchOrder({
      orderId: String(data.get('orderId') || ''),
      accessToken: String(data.get('accessToken') || ''),
      email: String(data.get('email') || ''),
    })
    if (!cloudOrder) {
      if (note) note.textContent = 'No matching cloud order. Check the id and access token from your email.'
      return
    }
    const byId = new Map(savedOrders().map((item) => [item.id, item]))
    byId.set(cloudOrder.id, { ...byId.get(cloudOrder.id), ...cloudOrder })
    writeOrderHistory([...byId.values()])
    paintStatusRoot()
  })
  document.querySelector('[data-sync-session]')?.addEventListener('click', async () => {
    const note = document.querySelector('#cloud-lookup-note')
    if (note) note.textContent = 'Syncing signed-in orders…'
    const cloudOrders = await cloudFetchOrders(session?.email || '')
    if (!cloudOrders.length) {
      if (note) note.textContent = 'No cloud orders for this signed-in account yet.'
      return
    }
    const byId = new Map(savedOrders().map((item) => [item.id, item]))
    for (const item of cloudOrders) byId.set(item.id, { ...byId.get(item.id), ...item })
    writeOrderHistory([...byId.values()])
    paintStatusRoot()
  })
}
paintStatusRoot()

function proofApprovalCard(order) {
  const proof = order.proof || {}
  const waiting = proof.status === 'hold' || proof.status === 'design' || proof.status === 'change' || proof.status === 'waiting'
  return `<article class="line proof-approval-card">
    <p class="kicker">${esc(order.id)}</p>
    <h2>${waiting ? 'Proof waiting on you' : 'Proof already handled'}</h2>
    <p>${esc(proof.note || 'No proof note yet.')}</p>
    <p>Status: <strong>${esc(proof.status || 'unknown')}</strong> · version ${esc(String(proof.version || 1))}</p>
    ${order.items.map(lineMarkup).join('')}
    ${
      waiting
        ? `<p class="actions">
      <button class="button buy" type="button" data-proof-action="approve" data-order="${esc(order.id)}">Approve free PDF proof</button>
      <button class="button ghost" type="button" data-proof-action="change" data-order="${esc(order.id)}">Request a change</button>
    </p>`
        : '<p class="note">Production can start after facility confirmation.</p>'
    }
  </article>`
}

function paintProofApproval() {
  const root = document.querySelector('#proof-approval-root')
  if (!root) return
  const held = savedOrders().filter((order) => {
    const status = order.proof?.status
    return status === 'hold' || status === 'design' || status === 'change' || status === 'waiting' || status === 'approved'
  })
  root.innerHTML = held.length
    ? held.map(proofApprovalCard).join('')
    : '<p>No held proofs in this browser yet. Choose <strong>Free PDF proof</strong> on a product page, place the order, then return here.</p>'
}

paintProofApproval()

function paintAccountHome() {
  const session = readSession()
  const gate = document.querySelector('#account-gate')
  const home = document.querySelector('#account-home')
  const hello = document.querySelector('#account-hello')
  if (!gate || !home) return
  gate.hidden = Boolean(session)
  home.hidden = !session
  if (hello && session) hello.textContent = `Signed in as ${session.name} · ${session.email}`
}

paintAccountHome()

document.querySelectorAll('[data-sign-out]').forEach((button) => {
  button.addEventListener('click', () => {
    writeSession(null)
    paintAccountHome()
  })
})

const accountStatus = () => document.querySelector('#account-status')

function setAccountNote(message) {
  const status = accountStatus()
  const note = document.querySelector('#account-note')
  if (status) status.textContent = message
  if (note) note.textContent = message
}

async function finishAccount({ name, email, welcome }) {
  writeSession({ name, email })
  paintAccountHome()
  if (!welcome) {
    setAccountNote(`Signed in as ${name}.`)
    return
  }
  setAccountNote('Sending your welcome email…')
  try {
    const response = await fetch('/api/welcome', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, email }),
    })
    const result = await response.json()
    setAccountNote(
      result.sent
        ? `Welcome email sent to ${email}.`
        : `Account saved. ${result.reason || 'The welcome email did not send.'}`,
    )
  } catch {
    setAccountNote('Account saved. The welcome email did not send.')
  }
}

function saveAccount(account) {
  const accounts = readAccounts().filter((item) => item.email !== account.email)
  accounts.push(account)
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts))
}

const accountForm = document.querySelector('#account-form')
document.querySelector('#account-mode')?.addEventListener('click', () => {
  const creating = accountForm.dataset.mode !== 'create'
  accountForm.dataset.mode = creating ? 'create' : 'signin'
  accountForm.querySelector('.name-field').hidden = !creating
  document.querySelector('#account-title').textContent = creating ? 'Create account' : 'Sign in'
  document.querySelector('#account-submit').textContent = creating ? 'Create account' : 'Continue'
  document.querySelector('#account-mode').textContent = creating ? 'Already have an account? Sign in' : 'Create an account'
  accountForm.querySelector('[name="password"]').autocomplete = creating ? 'new-password' : 'current-password'
})

accountForm?.addEventListener('submit', async (event) => {
  event.preventDefault()
  const status = accountStatus()
  const data = new FormData(accountForm)
  const name = String(data.get('name') || '').trim()
  const email = String(data.get('email') || '').trim().toLowerCase()
  const password = String(data.get('password') || '')
  const creating = accountForm.dataset.mode === 'create'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    status.textContent = 'Add a real email address.'
    return
  }
  if (password.length < 8) {
    status.textContent = 'Use a password of at least 8 characters.'
    return
  }
  status.textContent = creating ? 'Creating cloud account…' : 'Signing in…'
  try {
    const response = await fetch('/api/accounts', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        action: creating ? 'register' : 'signin',
        name,
        email,
        password,
      }),
    })
    const result = await response.json()
    if (result?.ok && result.session) {
      writeSession({
        name: result.session.name,
        email: result.session.email,
        token: result.session.token,
        cloud: result.mode,
      })
      if (Array.isArray(result.orders) && result.orders.length) {
        const byId = new Map(savedOrders().map((item) => [item.id, item]))
        for (const item of result.orders) byId.set(item.id, { ...byId.get(item.id), ...item })
        writeOrderHistory([...byId.values()])
      }
      if (creating) {
        const secret = await hashPassword(password)
        saveAccount({ name: result.session.name, email, salt: secret.salt, hash: secret.hash, cloud: true })
        await finishAccount({ name: result.session.name, email, welcome: true })
      } else {
        await finishAccount({ name: result.session.name, email, welcome: false })
      }
      setAccountNote(
        result.mode === 'cloud'
          ? `Signed in with cloud account (${email}).`
          : `Signed in. ${result.reason || 'Connect KV for durable multi-device accounts.'}`,
      )
      return
    }
    if (result?.reason && response.status !== 404) {
      status.textContent = result.reason
      if (response.status === 409 || response.status === 401) return
    }
  } catch {
    // Fall through to browser-local accounts.
  }
  if (creating) {
    if (name.length < 2) {
      status.textContent = 'Add your name.'
      return
    }
    if (readAccounts().some((account) => account.email === email)) {
      status.textContent = 'That email already has an account on this browser. Sign in.'
      return
    }
    const secret = await hashPassword(password)
    saveAccount({ name, email, salt: secret.salt, hash: secret.hash })
    await finishAccount({ name, email, welcome: true })
    return
  }
  const account = readAccounts().find((item) => item.email === email)
  if (!account || account.provider === 'google') {
    status.textContent = account
      ? 'That email uses Google. Continue with Google.'
      : 'No account on this browser uses that email.'
    return
  }
  const secret = await hashPassword(password, account.salt)
  if (secret.hash !== account.hash) {
    status.textContent = 'That password does not match.'
    return
  }
  await finishAccount({ name: account.name, email, welcome: false })
})

function acceptGoogle(profile) {
  const email = String(profile.email || '').trim().toLowerCase()
  const name = String(profile.name || email.split('@')[0] || 'Guest').trim()
  if (!email) {
    accountStatus().textContent = 'Google did not share an email address.'
    return
  }
  const existing = readAccounts().find((account) => account.email === email)
  if (!existing) {
    saveAccount({ name, email, provider: 'google' })
    finishAccount({ name, email, welcome: true })
    return
  }
  finishAccount({ name: existing.name || name, email, welcome: false })
}

const googleHost = document.querySelector('#google-button')
const googleFallback = document.querySelector('#google-fallback')
const googleClientId = googleHost?.dataset.clientId || ''
function decodeGoogleCredential(credential) {
  const part = credential.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const json = atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), '='))
  return JSON.parse(json)
}
if (googleClientId && googleHost) {
  const start = () => {
    if (!window.google?.accounts?.id) return
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: (response) => {
        try {
          acceptGoogle(decodeGoogleCredential(response.credential))
        } catch {
          accountStatus().textContent = 'Google sign-in did not complete.'
        }
      },
    })
    window.google.accounts.id.renderButton(googleHost, {
      theme: 'outline',
      size: 'large',
      width: 360,
      text: 'continue_with',
      shape: 'pill',
    })
  }
  if (window.google?.accounts?.id) start()
  else document.querySelector('script[src*="accounts.google.com"]')?.addEventListener('load', start)
} else {
  googleFallback?.addEventListener('click', () => {
    accountStatus().textContent = 'Google sign-in needs a client ID on this site. Use email for now.'
  })
}

const accountOrders = document.querySelector('#account-orders')
if (accountOrders) {
  const orders = savedOrders()
  accountOrders.innerHTML = `${
    orders.length
      ? `<h2>Orders on this browser</h2>${orders.map((order) => `<p><a href="/order-status.html">${esc(order.id)}</a> <button class="button ghost" type="button" data-reorder="${esc(order.id)}">Reorder this job</button></p>`).join('')}`
      : '<p>No order is saved in this browser yet.</p>'
  }
  <h2>Move jobs between devices</h2>
  <p class="note">Cloud accounts across phones are not live yet. Export a sync code here, then import it on another browser. Designs and orders stay with the code you paste.</p>
  <div class="actions">
    <button class="button ghost" type="button" id="export-sync">Copy sync code</button>
  </div>
  <label><span>Paste a sync code</span><textarea id="import-sync" rows="4" placeholder="Paste the sync code from another browser"></textarea></label>
  <button class="button ghost" type="button" id="import-sync-btn">Import sync code</button>
  <p id="sync-status" class="note" role="status"></p>`
  document.querySelector('#export-sync')?.addEventListener('click', async () => {
    const payload = {
      v: 1,
      orders: savedOrders(),
      designs: readDesigns(),
      exportedAt: new Date().toISOString(),
    }
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(payload))))
    try {
      await navigator.clipboard.writeText(code)
      document.querySelector('#sync-status').textContent = 'Sync code copied. Paste it on the other browser.'
    } catch {
      document.querySelector('#import-sync').value = code
      document.querySelector('#sync-status').textContent = 'Copy the code from the box below.'
    }
  })
  document.querySelector('#import-sync-btn')?.addEventListener('click', () => {
    const status = document.querySelector('#sync-status')
    try {
      const raw = decodeURIComponent(escape(atob(String(document.querySelector('#import-sync')?.value || '').trim())))
      const data = JSON.parse(raw)
      if (!data || data.v !== 1) throw new Error('bad')
      const orders = Array.isArray(data.orders) ? data.orders : []
      const designs = Array.isArray(data.designs) ? data.designs : []
      const mergedOrders = [...orders, ...savedOrders()].filter(
        (item, index, list) => list.findIndex((row) => row.id === item.id) === index,
      )
      writeOrderHistory(mergedOrders)
      localStorage.setItem('stevdan-designs', JSON.stringify([...designs, ...readDesigns()].slice(0, 40)))
      status.textContent = `Imported ${orders.length} order(s) and ${designs.length} design(s).`
      window.location.reload()
    } catch {
      status.textContent = 'That sync code could not be read. Copy it again from the other browser.'
    }
  })
}

const savedDesigns = document.querySelector('#saved-designs')
if (savedDesigns) {
  const designs = readDesigns()
  savedDesigns.innerHTML = designs.length
    ? `<h2>Saved designs</h2>${designs
        .map(
          (item) => `<article class="line">
            <h2>${esc(item.name)}</h2>
            <p>${esc(item.size)} · ${esc(item.stock)} · ${esc(item.sides || 'Front only')} · Quantity ${esc(item.qty)} · ${money(item.price)}</p>
            <p class="note">The file is not stored. Upload it again when you order.</p>
            <button class="button" type="button" data-use-design="${esc(item.id)}">Order this again</button>
          </article>`,
        )
        .join('')}`
    : '<p>No design is saved in this browser yet. Save one from a product page.</p>'
}

function cartFromItems(items) {
  const cart = readCart()
  for (const item of items) cart.push({ ...item, id: crypto.randomUUID() })
  writeCart(cart)
  window.location.href = '/cart.html'
}

document.addEventListener('click', (event) => {
  const proofAction = event.target.closest('[data-proof-action]')
  if (proofAction) {
    proofAction.disabled = true
    updateProof(proofAction.dataset.order, proofAction.dataset.proofAction).then((order) => {
      const note = document.querySelector('#proof-note')
      if (note && order?.proof) note.textContent = order.proof.note
      if (statusRoot) {
        const orders = savedOrders()
        statusRoot.innerHTML = orders.length
          ? orders.map(statusCard).join('')
          : '<p>No order is saved in this browser. <a href="/shop.html">Shop products</a>.</p>'
      }
      paintProofApproval()
      if (orderRoot && order && window.location.pathname.endsWith('/order.html')) {
        window.location.reload()
      }
      proofAction.disabled = false
    })
    return
  }
  const reorder = event.target.closest('[data-reorder]')
  if (reorder) {
    const order = savedOrders().find((item) => item.id === reorder.dataset.reorder)
    if (!order) return
    cartFromItems(
      order.items.map((item) => ({
        ...item,
        design: `${item.design} · Reorder. Upload the file again.`,
      })),
    )
    return
  }
  const useDesign = event.target.closest('[data-use-design]')
  if (!useDesign) return
  const design = readDesigns().find((item) => item.id === useDesign.dataset.useDesign)
  if (!design) return
  cartFromItems([design])
})

function mailDesk(form, subject) {
  const data = new FormData(form)
  const lines = [...data.entries()].map(([key, value]) => `${key}: ${String(value).trim()}`)
  window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`
}

document.querySelector('#design-form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  mailDesk(event.currentTarget, 'Design help')
})

document.querySelector('#sample-form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  mailDesk(event.currentTarget, 'Material samples')
})

document.querySelector('#case-permission-form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  mailDesk(event.currentTarget, 'Case study permission request')
})

document.querySelector('#quote-form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  const form = event.currentTarget
  mailDesk(form, `Quote: ${form.dataset.product || 'Print'}`)
})

applyCms()

/* —— Reference interaction tech: Poppr / Basement / Roger / Lusion —— */
;(function initReferenceMotion() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.documentElement.classList.toggle('has-motion', !reduce)

  const boot = document.querySelector('[data-site-boot]')
  const bootFill = document.querySelector('[data-boot-fill]')
  if (boot && bootFill && !reduce) {
    requestAnimationFrame(() => {
      bootFill.style.width = '100%'
    })
    window.setTimeout(() => boot.classList.add('is-done'), 480)
  } else {
    boot?.classList.add('is-done')
  }

  const foldOpening = document.querySelector('[data-fold-opening]')
  const foldStatus = document.querySelector('[data-fold-status]')
  const foldConsole = document.querySelector('[data-fold-console]')
  if (foldOpening && !reduce) {
    document.documentElement.classList.add('is-fold-opening')
    foldOpening.classList.add('is-running')
    const rates = [16200, 14100, 11800, 9400, 7200, 4800, 2600, 900]
    let tick = 0
    const timer = window.setInterval(() => {
      tick += 1
      const rate = rates[Math.min(tick, rates.length - 1)]
      if (foldStatus) foldStatus.textContent = `Press running, ${rate.toLocaleString()} copies an hour`
      if (foldConsole) foldConsole.textContent = `Press running · ${rate.toLocaleString()}/hr`
      if (tick >= rates.length - 1) window.clearInterval(timer)
    }, 420)
    window.setTimeout(() => {
      foldOpening.classList.add('is-landing')
      if (foldStatus) foldStatus.textContent = 'Press slowing'
    }, 3400)
    window.setTimeout(() => {
      window.clearInterval(timer)
      document.documentElement.classList.remove('is-fold-opening')
      document.documentElement.classList.add('is-fold-settled')
      foldOpening.classList.add('is-done')
      if (foldStatus) foldStatus.textContent = 'Passed for press'
      if (foldConsole) foldConsole.textContent = 'Press ready · Hicksville · 1–3 day ship'
    }, 4800)
  } else {
    document.documentElement.classList.add('is-fold-settled')
    foldOpening?.classList.add('is-done')
  }

  if (!reduce) {
    const canHover = window.matchMedia('(hover: hover)').matches
    document.querySelectorAll('[data-register]').forEach((node) => {
      if (!canHover) return
      node.addEventListener('pointerenter', () => node.classList.add('is-misregister'))
      node.addEventListener('pointerleave', () => node.classList.remove('is-misregister'))
    })
    let scrollMis = 0
    let lastY = window.scrollY
    window.addEventListener(
      'scroll',
      () => {
        const y = window.scrollY
        const speed = Math.abs(y - lastY)
        lastY = y
        const targets = document.querySelectorAll('[data-register]')
        if (speed > 28) {
          targets.forEach((node) => node.classList.add('is-misregister'))
          window.clearTimeout(scrollMis)
          scrollMis = window.setTimeout(() => {
            targets.forEach((node) => node.classList.remove('is-misregister'))
          }, 140)
        }
      },
      { passive: true },
    )
  }

  const progress = document.querySelector('[data-scroll-progress]')
  const onScrollProgress = () => {
    if (!progress) return
    const max = document.documentElement.scrollHeight - window.innerHeight
    const ratio = max > 0 ? Math.min(1, window.scrollY / max) : 0
    progress.style.width = `${ratio * 100}%`
  }
  window.addEventListener('scroll', onScrollProgress, { passive: true })
  onScrollProgress()

  if (!reduce) {
    const auto = [
      'main .steps > li',
      'main .kit-card',
      'main .goal',
      'main .home-flow-steps > li',
      'main .home-business-points > li',
      'main .home-contact-grid > div',
      'main article.sheet > h2',
      'main .material-tile',
      'main .case',
      'main .catalog-row',
    ].join(',')
    document.querySelectorAll(auto).forEach((node) => {
      if (node.hasAttribute('data-reveal')) return
      if (node.closest('[data-reveal], [data-drag-rail], .desire-hero, .mega, .find-results, .call-desk')) return
      const rect = node.getBoundingClientRect()
      const onScreen = rect.top < window.innerHeight * 0.88 && rect.bottom > 24
      if (onScreen) return
      node.setAttribute('data-reveal', node.matches('h2, h3') ? 'line' : 'rise')
    })
  }

  if (!reduce) {
    document.querySelectorAll('[data-reveal="line"]').forEach((node) => {
      if (node.querySelector(':scope > .line-rise')) return
      const span = document.createElement('span')
      span.className = 'line-rise'
      while (node.firstChild) span.appendChild(node.firstChild)
      node.appendChild(span)
    })
  }

  if (!reduce && 'IntersectionObserver' in window) {
    const groups = new Map()
    document.querySelectorAll('[data-reveal]').forEach((node) => {
      const list = groups.get(node.parentElement) || []
      list.push(node)
      groups.set(node.parentElement, list)
    })
    groups.forEach((list) => {
      list.forEach((node, index) => node.style.setProperty('--reveal-i', String(Math.min(index, 8))))
    })
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-in')
          io.unobserve(entry.target)
        })
      },
      { rootMargin: '0px 0px -4% 0px', threshold: 0 },
    )
    document.querySelectorAll('[data-reveal]').forEach((node) => {
      const rect = node.getBoundingClientRect()
      if (rect.top < window.innerHeight * 0.95 && rect.bottom > 0) {
        node.classList.add('is-in')
        return
      }
      io.observe(node)
    })
  } else {
    document.querySelectorAll('[data-reveal]').forEach((node) => node.classList.add('is-in'))
  }

  const hero = document.querySelector('[data-hero-depth]')
  if (hero && !reduce) {
    const layers = [...hero.querySelectorAll('[data-parallax-layer]')]
    const copy = hero.querySelector('.desire-copy, .fold-lede-block, .fold-masthead')
    let frame = 0
    const move = (clientX, clientY) => {
      const rect = hero.getBoundingClientRect()
      const x = (clientX - rect.left) / rect.width - 0.5
      const y = (clientY - rect.top) / rect.height - 0.5
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        hero.classList.add('is-live')
        layers.forEach((layer) => {
          const depth = Number(layer.dataset.parallaxLayer || 1)
          layer.style.setProperty('--shift-x', `${(x * depth * -28).toFixed(2)}px`)
          layer.style.setProperty('--shift-y', `${(y * depth * -16).toFixed(2)}px`)
        })
        if (copy) {
          copy.style.setProperty('--copy-x', `${(x * 10).toFixed(2)}px`)
          copy.style.setProperty('--copy-y', `${(y * 6).toFixed(2)}px`)
        }
      })
    }
    hero.addEventListener('pointermove', (event) => move(event.clientX, event.clientY), { passive: true })
    hero.addEventListener('pointerleave', () => {
      hero.classList.add('is-live')
      layers.forEach((layer) => {
        layer.style.setProperty('--shift-x', '0px')
        layer.style.setProperty('--shift-y', '0px')
      })
      if (copy) {
        copy.style.setProperty('--copy-x', '0px')
        copy.style.setProperty('--copy-y', '0px')
      }
    })
  }

  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    if (reduce) return
    el.addEventListener('pointermove', (event) => {
      const rect = el.getBoundingClientRect()
      const x = event.clientX - rect.left - rect.width / 2
      const y = event.clientY - rect.top - rect.height / 2
      el.style.transform = `translate(${x * 0.18}px, ${y * 0.22}px)`
    })
    el.addEventListener('pointerleave', () => {
      el.style.transform = ''
    })
  })

  const enhanceMega = () => {
    const button = document.querySelector('[data-mega]')
    const panel = document.querySelector('#product-menu')
    const shot = document.querySelector('[data-mega-shot]')
    const caption = document.querySelector('[data-mega-caption]')
    if (!button || !panel) return

    let motionToken = 0
    const openPanel = () => {
      const token = ++motionToken
      panel.hidden = false
      button.setAttribute('aria-expanded', 'true')
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (token !== motionToken) return
          panel.classList.add('is-open')
        })
      })
    }
    const closePanel = () => {
      if (button.getAttribute('aria-expanded') !== 'true' && !panel.classList.contains('is-open')) return
      motionToken += 1
      panel.classList.remove('is-open')
      button.setAttribute('aria-expanded', 'false')
      const token = motionToken
      const finish = (event) => {
        if (event && event.target !== panel) return
        if (token !== motionToken) return
        if (!panel.classList.contains('is-open')) panel.hidden = true
      }
      panel.addEventListener('transitionend', finish, { once: true })
      window.setTimeout(finish, 520)
    }

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const menu = button.closest('.mega')
    let hoverTimer = 0
    if (finePointer && menu) {
      menu.addEventListener('pointerenter', () => {
        window.clearTimeout(hoverTimer)
        hoverTimer = window.setTimeout(openPanel, 60)
      })
      menu.addEventListener('pointerleave', () => {
        window.clearTimeout(hoverTimer)
        hoverTimer = window.setTimeout(closePanel, 140)
      })
    }

    button.addEventListener('click', (event) => {
      event.stopPropagation()
      const open = button.getAttribute('aria-expanded') === 'true'
      if (open && !finePointer) closePanel()
      else openPanel()
    })

    const showThumb = (link) => {
      if (!shot || !link) return
      panel.querySelectorAll('a[data-thumb]').forEach((node) => node.classList.toggle('is-hot', node === link))
      const next = link.dataset.thumb
      if (caption) caption.textContent = link.textContent.trim()
      if (!next || shot.getAttribute('src') === next) return
      shot.classList.add('is-swap')
      window.setTimeout(() => {
        shot.src = next
        shot.classList.remove('is-swap')
      }, 140)
    }
    panel.querySelectorAll('a[data-thumb]').forEach((link) => {
      link.addEventListener('pointerenter', () => showThumb(link))
      link.addEventListener('focus', () => showThumb(link))
    })

    document.addEventListener('click', (event) => {
      if (event.target.closest('.mega')) return
      closePanel()
    })
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closePanel()
    })
  }
  enhanceMega()

  document.querySelectorAll('[data-drag-rail]').forEach((rail) => {
    const track = rail.querySelector('.drag-rail-track')
    const meter = rail.querySelector('[data-rail-meter]')
    const prev = rail.querySelector('[data-rail-prev]')
    const next = rail.querySelector('[data-rail-next]')
    if (!track) return

    const syncMeter = () => {
      if (!meter) return
      const max = track.scrollWidth - track.clientWidth
      const ratio = max > 0 ? track.scrollLeft / max : 0
      meter.style.width = `${Math.max(18, ratio * 100)}%`
    }
    track.addEventListener('scroll', syncMeter, { passive: true })
    syncMeter()

    const step = () => Math.max(220, track.clientWidth * 0.7)
    prev?.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: reduce ? 'auto' : 'smooth' }))
    next?.addEventListener('click', () => track.scrollBy({ left: step(), behavior: reduce ? 'auto' : 'smooth' }))

    let dragging = false
    let startX = 0
    let startScroll = 0
    let lastX = 0
    let lastT = 0
    let velocity = 0
    let moved = 0
    let glide = 0
    const stopGlide = () => cancelAnimationFrame(glide)
    track.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'touch') return
      if (event.button !== 0) return
      dragging = true
      moved = 0
      startX = lastX = event.clientX
      startScroll = track.scrollLeft
      lastT = performance.now()
      velocity = 0
      stopGlide()
      track.classList.add('is-dragging')
      track.setPointerCapture(event.pointerId)
    })
    track.addEventListener('pointermove', (event) => {
      if (!dragging) return
      const now = performance.now()
      const dx = event.clientX - lastX
      velocity = dx / Math.max(1, now - lastT)
      lastX = event.clientX
      lastT = now
      const delta = event.clientX - startX
      moved = Math.max(moved, Math.abs(delta))
      track.scrollLeft = startScroll - delta
    })
    const endDrag = (event) => {
      if (!dragging) return
      if (event?.pointerId != null) track.releasePointerCapture?.(event.pointerId)
      dragging = false
      track.classList.remove('is-dragging')
      if (reduce || Math.abs(velocity) < 0.04) return
      let speed = -velocity * 18
      const tick = () => {
        if (Math.abs(speed) < 0.35) return
        track.scrollLeft += speed
        speed *= 0.92
        glide = requestAnimationFrame(tick)
      }
      tick()
    }
    track.addEventListener('pointerup', endDrag)
    track.addEventListener('pointercancel', endDrag)
    track.addEventListener(
      'click',
      (event) => {
        if (moved < 8) return
        event.preventDefault()
        event.stopPropagation()
        moved = 0
      },
      true,
    )
    track.addEventListener(
      'wheel',
      (event) => {
        if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
        if (track.scrollWidth <= track.clientWidth + 4) return
        const atStart = track.scrollLeft <= 0 && event.deltaY < 0
        const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2 && event.deltaY > 0
        if (atStart || atEnd) return
        event.preventDefault()
        stopGlide()
        track.scrollLeft += event.deltaY
      },
      { passive: false },
    )
    track.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
      event.preventDefault()
      const direction = event.key === 'ArrowRight' ? 1 : -1
      track.scrollBy({ left: direction * step(), behavior: reduce ? 'auto' : 'smooth' })
    })
  })

  const results = document.querySelector('#search-results')
  if (results) {
    const mark = () => {
      ;[...results.children].forEach((child, index) => {
        child.style.setProperty('--i', String(index))
      })
    }
    new MutationObserver(mark).observe(results, { childList: true })
  }
})()
