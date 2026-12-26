import { mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { answers } from '../src/data/answers.js'
import { nyPlaces } from '../src/data/ny-places.js'
import { neighborhoodRegions, neighborhoods } from '../src/data/ny-neighborhoods.js'
import { usMarkets } from '../src/data/us-markets.js'
import {
  EMAIL,
  SHOP,
  SITE,
  SITE_NAME,
  guides,
  productGuideMap,
  products,
  shopNav,
} from '../src/data/catalog.js'
import { digitalCatalog, digitalProducts, scarfProduct, allSellableProducts } from '../src/data/digital.js'
import {
  MERCHANT_CANONICAL_OVERRIDES,
  MERCHANT_SHIPPING,
  digitalAnswerMap,
  digitalGuideMap,
  merchantMeta,
  productFamilyPath,
} from '../src/data/merchant.js'
import {
  LOCAL_GEO,
  hicksvilleHub,
  hicksvilleProducts,
  localPromise,
  longIslandHubExtra,
  nassauHub,
} from '../src/data/local-seo.js'
import {
  designExamples,
  homeFocusProducts,
  industryKits,
  materialCompares,
  shopCategories,
  shopGoals,
} from '../src/data/experience.js'
import { productDepth } from '../src/data/product-depth.js'
import { quoteDepth } from '../src/data/quote-depth.js'
import { facilityExamples, permissionedCases } from '../src/data/cases.js'
import { compareIndex, comparisons, localRanking } from '../src/data/ranking.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const galleries = JSON.parse(readFileSync(join(root, 'src/data/galleries.json'), 'utf8'))
let educationCache
const guideDir = join(root, 'guides')
const publicDir = join(root, 'public')
const allowedRootProducts = new Set([
  'business-cards',
  'postcards',
  'die-cut-postcards',
  'flyers',
  'posters',
  'stickers',
  'banners',
  'stationery',
  'window-graphics',
  'packaging',
])
const noindexRootProducts = new Set()
const digitalGuideLinks = digitalGuideMap()
const digitalAnswerLinks = digitalAnswerMap()
const productAnswerMap = {
  'business-cards': [
    'us-business-card-size',
    'best-paper-for-business-cards',
    'rounded-corner-business-cards',
    'do-business-cards-ship-nationwide',
  ],
  postcards: [
    'postcard-size-for-usps',
    'does-5x7-mail-as-postcard',
    'postcard-thickness-limit',
    'do-postcards-ship-nationwide',
  ],
  flyers: ['standard-flyer-size', 'flyer-vs-brochure', 'flyer-paper-weight', 'do-flyers-ship-nationwide'],
  posters: ['poster-sizes', 'poster-resolution', 'satin-vs-gloss-poster', 'poster-shipped-in-a-tube'],
  stickers: ['what-is-kiss-cut', 'clear-vinyl-stickers', 'sticker-sizes', 'do-stickers-ship-nationwide'],
  banners: ['what-is-13-oz-vinyl', 'are-grommets-included', 'common-banner-sizes', 'do-banners-ship-nationwide'],
  stationery: ['what-paper-for-letterhead', 'what-is-uncoated-writing-paper', 'which-addresses-can-you-ship-to'],
  'window-graphics': [
    'what-is-window-film',
    'clear-or-white-window-vinyl',
    'size-a-window-graphic',
    'do-window-graphics-ship',
  ],
  packaging: ['file-for-custom-packaging', 'what-is-a-dieline', 'mailer-vs-sleeve', 'does-packaging-ship-nationwide'],
}

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char])

const money = (value) => (Math.round(value * 100) / 100).toFixed(2)

function priceFor(product, sizeId, stockId, qty) {
  const size = product.sizes.find((item) => item.id === sizeId)
  const stock = product.stocks.find((item) => item.id === stockId)
  return Number(product.base[qty]) * size.factor * stock.factor
}

function priceMatrix(product) {
  const matrix = {}
  for (const size of product.sizes) {
    matrix[size.id] = {}
    for (const stock of product.stocks) {
      matrix[size.id][stock.id] = {}
      for (const qty of Object.keys(product.base)) {
        matrix[size.id][stock.id][qty] = Number(money(priceFor(product, size.id, stock.id, qty)))
      }
    }
  }
  return matrix
}

function range(product) {
  const values = []
  for (const size of product.sizes) {
    for (const stock of product.stocks) {
      for (const qty of Object.keys(product.base)) {
        values.push(priceFor(product, size.id, stock.id, qty))
      }
    }
  }
  return { low: Math.min(...values), high: Math.max(...values) }
}

function productImageUrl(product) {
  if (product.slug === 'scarves') return `${SITE}/images/scarves/head-main.webp`
  if (product.file) return `${SITE}/images/digital/${product.file}`
  const photos = productPhotos(product.slug)
  if (photos[0]) return `${SITE}${photos[0]}`
  return `${SITE}/images/digital/business-cards.webp`
}

function productPublicPath(product) {
  const override = MERCHANT_CANONICAL_OVERRIDES[product.slug]
  if (override?.path && product.path?.startsWith('/digital/')) return override.path
  if (product.slug === 'scarves') return '/scarves.html'
  if (product.path) return product.path
  return `/${product.slug}.html`
}

function productImageList(product, limit = 10) {
  const photos = product.file
    ? galleryPhotos(product.slug, `/images/digital/${product.file}`)
    : productPhotos(product.slug)
  const paths = photos.length ? photos : ['/images/digital/business-cards.webp']
  return paths.slice(0, limit).map((src) => (src.startsWith('http') ? src : `${SITE}${src}`))
}

function productSchema(product, { path, description, low, high } = {}) {
  const publicPath = path || productPublicPath(product)
  const { low: rangeLow, high: rangeHigh } = range(product)
  const lowPrice = money(low ?? rangeLow)
  const highPrice = money(high ?? rangeHigh)
  const meta = merchantMeta(product.slug)
  const images = productImageList(product)
  const qtyKeys = Object.keys(product.base)
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.h1 || product.name,
    description: description || product.description || product.blurb,
    sku: product.slug,
    mpn: `STEVDAN-${product.slug.toUpperCase()}`,
    brand: { '@type': 'Brand', name: SITE_NAME },
    url: `${SITE}${publicPath}`,
    image: images,
    category: meta.productType,
    material: product.stocks?.[0]?.label,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'USD',
      lowPrice,
      highPrice,
      offerCount: qtyKeys.length * product.sizes.length * product.stocks.length,
      availability: 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      url: `${SITE}${publicPath}`,
      seller: { '@id': `${SITE}/#organization` },
      hasMerchantReturnPolicy: returnPolicySchema(),
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: {
          '@type': 'MonetaryAmount',
          value: String(MERCHANT_SHIPPING.ground),
          currency: 'USD',
        },
        shippingDestination: {
          '@type': 'DefinedRegion',
          addressCountry: 'US',
        },
        deliveryTime: {
          '@type': 'ShippingDeliveryTime',
          handlingTime: {
            '@type': 'QuantitativeValue',
            minValue: 3,
            maxValue: 5,
            unitCode: 'd',
          },
          transitTime: {
            '@type': 'QuantitativeValue',
            minValue: 1,
            maxValue: 6,
            unitCode: 'd',
          },
        },
      },
    },
  }
}

function relatedProductCards(currentSlug, limit = 6) {
  const pool = [
    ...products.filter((item) => allowedRootProducts.has(item.slug)),
    ...digitalProducts().filter((item) => !MERCHANT_CANONICAL_OVERRIDES[item.slug]?.excludeDigital),
    scarfProduct,
  ].filter((item) => item.slug !== currentSlug)
  const family = productFamilyPath(currentSlug)
  const ranked = pool.sort((a, b) => {
    const aFamily = productFamilyPath(a.slug, a.category).href === family.href ? 0 : 1
    const bFamily = productFamilyPath(b.slug, b.category).href === family.href ? 0 : 1
    return aFamily - bFamily
  })
  return dragRail(
    ranked
      .slice(0, limit)
      .map((item) => {
        const { low } = range(item)
        const href = productPublicPath(item)
        const shot = item.file
          ? `<img src="/images/digital/${item.file}" alt="${esc(item.name)} product sample" loading="lazy">`
          : item.slug === 'scarves'
            ? `<img src="/images/scarves/head-main.webp" alt="Printed scarf product sample" loading="lazy">`
            : productShot(item)
        return `<a class="shop-card" href="${href}">
      <span class="shot">${shot}</span>
      <span class="card-copy">
        <strong>${esc(item.name)}</strong>
        <span class="card-blurb">${esc(item.blurb || item.text || '')}</span>
        <em class="card-price">From $${money(low)}</em>
        <em class="ready">Start order</em>
      </span>
    </a>`
      })
      .join(''),
    { hint: 'Drag to see more', trackClass: 'related-grid' },
  )
}

function supportLinkBlock(product) {
  const guideSlugs = productGuideMap[product.slug] || digitalGuideLinks[product.slug] || []
  const answerSlugs = productAnswerMap[product.slug] || digitalAnswerLinks[product.slug] || []
  const guideLinks = guideSlugs
    .map((slug) => guides.find((guide) => guide.slug === slug))
    .filter(Boolean)
    .map((guide) => `<a href="/guides/${guide.slug}.html">${esc(guide.h1)}</a>`)
    .join('')
  const answerLinks = answerSlugs
    .map((slug) => answers.find(([answerSlug]) => answerSlug === slug))
    .filter(Boolean)
    .map(([slug, question]) => `<a href="/answers/${slug}.html">${esc(question)}</a>`)
    .join('')
  const family = productFamilyPath(product.slug, product.category)
  return `${
    answerLinks
      ? `<h2>Quick answers buyers ask</h2><div class="text-links">${answerLinks}<a href="/answers/">More printing answers</a></div>`
      : ''
  }
  <h2>File guides</h2>
  <div class="text-links">${guideLinks || guides
    .slice(0, 3)
    .map((guide) => `<a href="/guides/${guide.slug}.html">${esc(guide.h1)}</a>`)
    .join('')}<a href="/guides/print-ready-pdf.html">All file guides</a></div>
  <h2>Keep exploring</h2>
  <div class="text-links">
    <a href="${family.href}">${esc(family.name)} category</a>
    <a href="/shop.html">Full print shop</a>
    <a href="/digital-print.html">Digital print catalog</a>
    <a href="/nationwide-printing.html">Nationwide commercial printing</a>
    <a href="/shipping.html">Shipping and delivery</a>
    <a href="/how-it-works.html">How ordering works</a>
    <a href="/wholesale.html">Business accounts</a>
    <a href="/kits/index.html">Industry starter kits</a>
    <a href="/compare/index.html">Compare options</a>
    <a href="/markets/index.html">U.S. market pages</a>
  </div>`
}

function xmlEsc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function merchantFeedItems() {
  const sellable = allSellableProducts(products)
  return sellable.filter((product) => {
    if (product.path?.startsWith('/digital/') && MERCHANT_CANONICAL_OVERRIDES[product.slug]?.excludeDigital) return false
    return true
  })
}

function writeMerchantFeed() {
  const items = merchantFeedItems()
  const rssItems = items
    .map((product) => {
      const { low } = range(product)
      const meta = merchantMeta(product.slug)
      const path = productPublicPath(product)
      const images = productImageList(product)
      const title = `${product.name} printing | Stevdan Prints`
      const description = product.description || product.blurb || product.text || title
      const extraImages = images
        .slice(1)
        .map((src) => `      <g:additional_image_link>${xmlEsc(src)}</g:additional_image_link>`)
        .join('\n')
      return `    <item>
      <g:id>${xmlEsc(product.slug)}</g:id>
      <g:title>${xmlEsc(title)}</g:title>
      <g:description>${xmlEsc(description)}</g:description>
      <g:link>${SITE}${path}</g:link>
      <g:image_link>${xmlEsc(images[0])}</g:image_link>
${extraImages ? `${extraImages}\n` : ''}      <g:availability>in_stock</g:availability>
      <g:price>${money(low)} USD</g:price>
      <g:brand>${xmlEsc(SITE_NAME)}</g:brand>
      <g:condition>new</g:condition>
      <g:identifier_exists>no</g:identifier_exists>
      <g:mpn>STEVDAN-${xmlEsc(product.slug.toUpperCase())}</g:mpn>
      <g:google_product_category>${xmlEsc(meta.googleProductCategory)}</g:google_product_category>
      <g:product_type>${xmlEsc(meta.productType)}</g:product_type>
      <g:custom_label_0>live-pricing</g:custom_label_0>
      <g:custom_label_1>${xmlEsc(product.category || productFamilyPath(product.slug).name)}</g:custom_label_1>
      <g:custom_label_2>free-ground-at-${MERCHANT_SHIPPING.freeAt}</g:custom_label_2>
      <g:shipping>
        <g:country>US</g:country>
        <g:service>Ground</g:service>
        <g:price>${MERCHANT_SHIPPING.ground.toFixed(2)} USD</g:price>
      </g:shipping>
      <g:shipping>
        <g:country>US</g:country>
        <g:service>Faster</g:service>
        <g:price>${MERCHANT_SHIPPING.faster.toFixed(2)} USD</g:price>
      </g:shipping>
      <g:shipping>
        <g:country>US</g:country>
        <g:service>Free ground ($${MERCHANT_SHIPPING.freeAt}+ print)</g:service>
        <g:price>0.00 USD</g:price>
      </g:shipping>
    </item>`
    })
    .join('\n')
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${xmlEsc(SITE_NAME)} product feed</title>
    <link>${SITE}/</link>
    <description>Live-priced commercial print products from Stevdan Prints for Google Merchant Center. Ground shipping free at $${MERCHANT_SHIPPING.freeAt} print total — also configure that threshold in Merchant Center shipping settings.</description>
${rssItems}
  </channel>
</rss>
`
  writeFileSync(join(publicDir, 'merchant-feed.xml'), xml)
  const tsvHeader = [
    'id',
    'title',
    'description',
    'link',
    'image_link',
    'additional_image_link',
    'availability',
    'price',
    'brand',
    'condition',
    'identifier_exists',
    'mpn',
    'google_product_category',
    'product_type',
    'custom_label_0',
    'custom_label_1',
    'custom_label_2',
    'shipping',
  ].join('\t')
  const tsvRows = items.map((product) => {
    const { low } = range(product)
    const meta = merchantMeta(product.slug)
    const images = productImageList(product)
    const cells = [
      product.slug,
      `${product.name} printing | Stevdan Prints`,
      (product.description || product.blurb || product.text || product.name).replace(/\t|\n/g, ' '),
      `${SITE}${productPublicPath(product)}`,
      images[0],
      images.slice(1).join(','),
      'in_stock',
      `${money(low)} USD`,
      SITE_NAME,
      'new',
      'no',
      `STEVDAN-${product.slug.toUpperCase()}`,
      meta.googleProductCategory,
      meta.productType,
      'live-pricing',
      product.category || productFamilyPath(product.slug).name,
      `free-ground-at-${MERCHANT_SHIPPING.freeAt}`,
      `US::Ground:${MERCHANT_SHIPPING.ground.toFixed(2)} USD,US::Faster:${MERCHANT_SHIPPING.faster.toFixed(2)} USD,US::Free ground ($${MERCHANT_SHIPPING.freeAt}+ print):0.00 USD`,
    ]
    return cells.join('\t')
  })
  writeFileSync(join(publicDir, 'merchant-feed.tsv'), `${tsvHeader}\n${tsvRows.join('\n')}\n`)
  return items.length
}

function photoSet(srcs, alt) {
  const unique = [...new Set(srcs.filter(Boolean))]
  if (!unique.length) return ''
  const thumbs =
    unique.length < 2
      ? ''
      : `<div class="photo-thumbs">${unique
          .map(
            (src, index) =>
              `<button type="button" data-src="${src}" aria-pressed="${index === 0 ? 'true' : 'false'}" aria-label="Photo ${index + 1} of ${unique.length}"><img src="${src}" alt=""></button>`,
          )
          .join('')}</div>`
  return `<div class="photo-set" data-photo-set>
    <img class="photo-main" src="${unique[0]}" alt="${esc(alt)}">
    ${thumbs}
  </div>`
}

function galleryPhotos(slug, primary) {
  return [...new Set([primary, ...(galleries[slug] || [])].filter(Boolean))]
}

const pricedCovers = {
  'business-cards': ['business-cards', '/images/digital/business-cards.webp'],
  postcards: ['postcards', '/images/digital/postcards.webp'],
  'die-cut-postcards': ['sticker-diecut', '/images/digital/sticker-diecut.webp'],
  flyers: ['flyers', '/images/digital/flyers.webp'],
  posters: ['tent-card', '/images/digital/tent-card.webp'],
  stickers: ['sticker-diecut', '/images/digital/sticker-diecut.webp'],
  banners: ['banners', '/images/digital/banners.webp'],
  stationery: ['letterheads', '/images/digital/letterheads.webp'],
  'window-graphics': ['door-hanger', '/images/digital/gallery/door-hanger-2.webp'],
  packaging: ['packaging', '/images/digital/packaging-inserts.webp'],
}

function productPhotos(slug) {
  const cover = pricedCovers[slug]
  return cover ? galleryPhotos(cover[0], cover[1]) : []
}

function productShot(product) {
  const photos = productPhotos(product.slug)
  if (photos.length) return `<img src="${photos[0]}" alt="${esc(product.name)} printed by Stevdan Prints">`
  return `<div class="piece paper card" role="img" aria-label="${esc(product.name)}"><b>${esc(product.name)}</b></div>`
}

function jsonLd(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
}

function normalizePublicPath(path) {
  if (path === '/index.html') return '/'
  if (path.endsWith('/index.html')) return `${path.slice(0, -'index.html'.length)}`
  return path
}

function normalizeHtmlPaths(html) {
  return html.replace(/\/(answers|blog|cases|compare|education|kits)\/index\.html/g, '/$1/')
}

function head({
  title,
  description,
  path,
  canonicalPath,
  robots = 'index, follow',
  schemas = [],
  image = `${SITE}/images/digital/business-cards.webp`,
  ogType = 'website',
  imageAlt = 'Business cards printed at Stevdan Prints in Hicksville',
}) {
  const url = `${SITE}${normalizePublicPath(canonicalPath || path)}`
  const imageUrl = image.startsWith('http') ? image : `${SITE}${image}`
  return `<!DOCTYPE html>
<html lang="en-US">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="${robots}">
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="${esc(ogType)}">
  <meta property="og:site_name" content="${esc(SITE_NAME)}">
  <meta property="og:image" content="${esc(imageUrl)}">
  <meta property="og:image:alt" content="${esc(imageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(imageUrl)}">
  <meta name="twitter:image:alt" content="${esc(imageAlt)}">
  <meta property="og:locale" content="en_US">
  <meta name="theme-color" content="#14324d">
  <script>
    (function () {
      try {
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        document.documentElement.classList.remove('has-motion')
      } catch (e) {}
    })()
  </script>
  <link rel="icon" href="/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/src/styles.css">
  <link rel="stylesheet" href="/src/store.css">
  ${schemas.map((schema) => jsonLd(schema)).join('\n  ')}
</head>`
}

function brandMark() {
  return `<svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="6.25" fill="none" stroke="currentColor" stroke-width="1.25"/><circle cx="16" cy="16" r="1.45" fill="#0f3f3c"/><path d="M16 2.2v5.15M16 24.65v5.15M2.2 16h5.15M24.65 16h5.15" stroke="currentColor" stroke-width="1.25"/></svg>`
}

function productMenu() {
  const thumbs = {
    '/business-cards.html': '/images/digital/business-cards.webp',
    '/stationery.html': '/images/digital/letterheads.webp',
    '/digital/letterheads.html': '/images/digital/letterheads.webp',
    '/digital/envelopes.html': '/images/digital/envelopes.webp',
    '/flyers.html': '/images/digital/flyers.webp',
    '/digital/brochures.html': '/images/digital/brochures.webp',
    '/postcards.html': '/images/digital/postcards.webp',
    '/digital/catalogues.html': '/images/digital/catalogues.webp',
    '/banners.html': '/images/digital/banners.webp',
    '/posters.html': '/images/digital/tent-card.webp',
    '/stickers.html': '/images/digital/sticker-diecut.webp',
    '/digital/sticker-paper.html': '/images/digital/sticker-paper.webp',
    '/digital/sticker-roll.html': '/images/digital/sticker-roll.webp',
    '/digital/sticker-uv-dtf.html': '/images/digital/sticker-uv-dtf.webp',
    '/shop.html': '/images/digital/business-cards.webp',
    '/kits/index.html': '/images/digital/print-kit.webp',
    '/compare/index.html': '/images/digital/flyers.webp',
    '/cases/index.html': '/images/digital/folders.webp',
    '/industries.html': '/images/digital/menus.webp',
  }
  const groups = [
    ['Business essentials', [
      ['/business-cards.html', 'Business cards'],
      ['/stationery.html', 'Letterhead'],
      ['/digital/envelopes.html', 'Envelopes'],
    ]],
    ['Marketing', [
      ['/flyers.html', 'Flyers'],
      ['/digital/brochures.html', 'Brochures'],
      ['/postcards.html', 'Postcards'],
      ['/digital/catalogues.html', 'Booklets'],
    ]],
    ['Signs and displays', [
      ['/banners.html', 'Banners'],
      ['/posters.html', 'Posters'],
    ]],
    ['Stickers and labels', [
      ['/stickers.html', 'Stickers'],
      ['/digital/sticker-paper.html', 'Paper labels'],
      ['/digital/sticker-roll.html', 'Roll labels'],
      ['/digital/sticker-uv-dtf.html', 'DTF transfers'],
    ]],
    ['Paths', [
      ['/shop.html', 'Shop the full catalog'],
      ['/kits/index.html', 'Starter kits'],
      ['/compare/index.html', 'Comparisons'],
      ['/cases/index.html', 'Work examples'],
      ['/industries.html', 'By industry'],
    ]],
  ]
  let step = 0
  const columns = groups
    .map(([title, links]) => {
      const titleStep = step++
      const anchors = links
        .map(([href, label]) => {
          const itemStep = step++
          const image = thumbs[href] || '/images/digital/business-cards.webp'
          return `<a href="${href}" data-thumb="${image}" style="--i:${itemStep}">${label}</a>`
        })
        .join('')
      return `<div><strong style="--i:${titleStep}">${title}</strong>${anchors}</div>`
    })
    .join('')
  return `<div class="mega">
    <button type="button" data-mega aria-expanded="false" aria-controls="product-menu" aria-haspopup="true">All products</button>
    <div id="product-menu" class="mega-panel" hidden>
      ${columns}
      <aside class="mega-preview" aria-hidden="true">
        <img src="/images/digital/business-cards.webp" alt="" data-mega-shot>
        <p data-mega-caption>Business cards</p>
      </aside>
    </div>
  </div>`
}

function promiseBar() {
  return `<div class="promise" role="region" aria-label="Store promises">
  <ul class="promise-list">
    <li>Free Hicksville pickup</li>
    <li>Free artwork check</li>
    <li>Free PDF proof hold</li>
    <li>Ground $8.95 · free at $75</li>
    <li><a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a></li>
  </ul>
</div>`
}

function header() {
  return `<a class="skip" href="#main">Skip to content</a>
<div class="scroll-progress" aria-hidden="true"><span data-scroll-progress></span></div>
${promiseBar()}
<header class="mast">
  <div class="bar">
    <a class="logo" href="/">${brandMark()}<span class="logo-name">Stevdan <em>Prints</em><small>Printed in New York · Shipped nationwide</small></span></a>
    <form class="find" action="/shop.html" role="search" data-product-search>
      <label class="sr" for="q">Search products</label>
      <input id="q" name="q" type="search" placeholder="Search business cards, flyers, stickers" autocomplete="off" enterkeyhint="search">
      <button class="find-go" type="submit" aria-label="Search products">Search</button>
      <div class="find-results" id="search-results" hidden role="listbox" aria-label="Product suggestions"></div>
    </form>
    <a class="mast-phone" href="tel:${SHOP.phoneTel}">
      <span>Customer service</span>
      <strong>${SHOP.phoneDisplay}</strong>
    </a>
    <nav class="account-links" aria-label="Account">
      <a href="/account.html" data-account-link>Sign in</a>
      <button class="sign-out" type="button" data-sign-out hidden>Log out</button>
      <a href="/order-status.html">Track order</a>
      <a class="order-link" href="/cart.html">Cart <span data-cart-count>0</span></a>
    </nav>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
  </div>
  <nav id="site-nav" aria-label="Shop">
    <a class="nav-shop" href="/shop.html">All products</a>
    <a href="/business-cards.html">Business cards</a>
    <a href="/flyers.html">Flyers</a>
    <a href="/digital/brochures.html">Brochures</a>
    <a href="/postcards.html">Postcards</a>
    <a href="/stickers.html">Stickers</a>
    <a href="/banners.html">Banners</a>
    <a href="/stationery.html">Stationery</a>
    <a href="/how-it-works.html">How it works</a>
    <a href="/samples.html">Samples</a>
    <a href="/wholesale.html">Business accounts</a>
    <a href="/call.html">Support</a>
  </nav>
</header>
<nav class="store-nav" aria-label="Shop categories">
  <div class="wrap store-nav-inner">
    ${productMenu()}
    <a href="/business-cards.html">Business cards</a>
    <a href="/flyers.html">Flyers</a>
    <a href="/c/marketing.html">Marketing</a>
    <a href="/postcards.html">Postcards</a>
    <a href="/stickers.html">Stickers</a>
    <a href="/c/signs.html">Signs and banners</a>
    <a href="/stationery.html">Stationery</a>
    <a href="/shop.html">Shop all</a>
  </div>
</nav>
<dialog id="call-desk" class="call-desk" aria-labelledby="call-desk-title">
  <div class="call-desk-panel">
    <header class="call-desk-hero">
      <button class="call-desk-x" type="button" data-close-call aria-label="Close">×</button>
      <span class="call-desk-icon" aria-hidden="true">☎</span>
      <p class="call-desk-eyebrow">Stevdan Prints · Hicksville</p>
      <h2 id="call-desk-title">We'll call you</h2>
      <p class="call-desk-lead">Leave your number and we will call you back during shop hours, usually within a minute.</p>
      <div class="call-desk-pills">
        <span>No hold</span>
        <span>Phone or email</span>
        <span>Ships nationwide</span>
      </div>
    </header>
    <div class="call-desk-body">
      <div class="call-desk-modes" role="tablist" aria-label="How to reach us">
        <a class="call-desk-mode" href="tel:${SHOP.phoneTel}">Call us now</a>
        <button class="call-desk-mode is-active" type="button" data-call-mode="callback" aria-pressed="true">We'll call you</button>
      </div>
      <form id="call-form" class="call-desk-form">
        <label class="sr" for="call-name">Name</label>
        <input id="call-name" name="name" autocomplete="name" placeholder="Your name" required>
        <div class="call-desk-row">
          <label class="sr" for="call-phone">Phone</label>
          <input id="call-phone" name="phone" type="tel" autocomplete="tel" placeholder="Drop your number" required>
          <button class="call-desk-send" type="submit">Send</button>
        </div>
        <label class="sr" for="call-note">What do you need?</label>
        <textarea id="call-note" name="note" rows="3" placeholder="What should we call about? (optional)"></textarea>
        <p id="call-status" class="call-desk-status" role="status"></p>
      </form>
      <p class="call-desk-direct">Prefer to dial? <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a> · <a href="mailto:${EMAIL}">${EMAIL}</a></p>
    </div>
  </div>
</dialog>`
}

function footer() {
  const shop = shopNav.map(([href, label]) => `<a href="${href}">${label}</a>`).join('')
  return `<section class="store-service" aria-label="Store services">
  <div class="wrap store-service-grid">
    <p><strong>Call the print desk</strong><a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a></p>
    <p><strong>Free Hicksville pickup</strong><span>${SHOP.street}, ${SHOP.city}</span></p>
    <p><strong>U.S. shipping</strong><span>Ground $8.95, free at $75. Faster $18.95.</span></p>
    <p><strong>Artwork and proof</strong><span>Free file check. Hold for a free PDF proof.</span></p>
  </div>
</section>
<footer class="foot">
  <div class="wrap foot-grid">
    <div>
      <strong>Stevdan Prints</strong>
      <p>Stevdan Prints, Inc.<br>${SHOP.street}<br>${SHOP.city}, ${SHOP.region} ${SHOP.postal}</p>
      <p><a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a><br><a href="mailto:${EMAIL}">${EMAIL}</a><br><a href="${SHOP.instagram}">Instagram ${SHOP.instagramHandle}</a></p>
    </div>
    <nav aria-label="Shop"><strong>Shop</strong>${shop}</nav>
    <nav aria-label="Help"><strong>Help</strong><a href="/about.html">About</a><a href="/shipping.html">Shipping</a><a href="/proofing.html">Proofing</a><a href="/faq.html">FAQ</a><a href="/call.html">Contact</a></nav>
    <nav aria-label="Explore"><strong>Explore</strong><a href="/kits/index.html">Starter kits</a><a href="/cases/index.html">Work examples</a><a href="/wholesale.html">Business accounts</a><a href="/hicksville-print-pickup.html">Hicksville pickup</a><a href="/long-island-places.html">Long Island towns</a><a href="/nyc-neighborhoods.html">NYC neighborhoods</a><a href="/blog/index.html">Print blog</a></nav>
  </div>
</footer>
<button class="call-fab" type="button" data-open-call hidden data-call-fab>We'll call you</button>
<script type="module" src="/src/shop.js"></script>`
}

function shell(page, body) {
  const bodyClass = page.bodyClass ? ` class="${esc(page.bodyClass)}"` : ''
  return `${head({ ...page, schemas: [...(page.schemas || []), webPageSchema(page)] })}
<body${bodyClass}>
${header()}
<main id="main">
${body}
</main>
${footer()}
</body>
</html>
`
}

function crumbs(items) {
  const visual = items
    .map((item, index) =>
      index === items.length - 1
        ? `<span aria-current="page">${esc(item.name)}</span>`
        : `<a href="${item.path}">${esc(item.name)}</a>`,
    )
    .join('<span aria-hidden="true"> / </span>')
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE}${normalizePublicPath(item.path)}`,
    })),
  }
  return { html: `<nav class="crumbs" aria-label="Breadcrumb">${visual}</nav>`, schema }
}

function returnPolicySchema() {
  return {
    '@type': 'MerchantReturnPolicy',
    '@id': `${SITE}/#return-policy`,
    applicableCountry: 'US',
    returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
    url: `${SITE}/policies.html`,
    additionalProperty: [
      {
        '@type': 'PropertyValue',
        name: 'press-error-reprint',
        value: 'A press error caused by Stevdan Prints is reprinted at no charge.',
      },
      {
        '@type': 'PropertyValue',
        name: 'customer-file-error',
        value: 'A mistake in the customer file is not a free reprint. See /policies.html.',
      },
    ],
  }
}

function orgSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': ['PrintShop', 'OnlineStore', 'LocalBusiness', 'Organization'],
    '@id': `${SITE}/#organization`,
    name: SITE_NAME,
    alternateName: ['Stevdan', 'Stevdan Stationers'],
    legalName: SHOP.legalName,
    slogan: 'Professional business printing, made simple. Printed in New York. Shipped nationwide.',
    url: SITE,
    email: EMAIL,
    telephone: SHOP.phoneTel,
    image: `${SITE}/images/digital/business-cards.webp`,
    logo: `${SITE}/favicon.svg`,
    sameAs: [SHOP.instagram, SHOP.maps],
    priceRange: '$$',
    currenciesAccepted: 'USD',
    paymentAccepted: 'Cash',
    knowsAbout: [
      'commercial printing',
      'business card printing',
      'flyer printing',
      'banner printing',
      'sticker printing',
      'brochure printing',
      'Hicksville NY print shop',
    ],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: SHOP.phoneTel,
        contactType: 'customer service',
        areaServed: 'US',
        availableLanguage: ['English'],
      },
      {
        '@type': 'ContactPoint',
        telephone: SHOP.phoneTel,
        contactType: 'sales',
        areaServed: 'US',
        availableLanguage: ['English'],
      },
    ],
    address: {
      '@type': 'PostalAddress',
      streetAddress: SHOP.street,
      addressLocality: SHOP.city,
      addressRegion: SHOP.region,
      postalCode: SHOP.postal,
      addressCountry: 'US',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: LOCAL_GEO.latitude,
      longitude: LOCAL_GEO.longitude,
    },
    hasMap: SHOP.maps,
    areaServed: {
      '@type': 'Country',
      name: 'United States',
    },
    serviceArea: {
      '@type': 'Country',
      name: 'United States',
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Stevdan Prints nationwide print catalog',
      url: `${SITE}/shop.html`,
      itemListElement: [
        { '@type': 'OfferCatalog', name: 'Business cards', url: `${SITE}/business-cards.html` },
        { '@type': 'OfferCatalog', name: 'Flyers', url: `${SITE}/flyers.html` },
        { '@type': 'OfferCatalog', name: 'Brochures', url: `${SITE}/digital/brochures.html` },
        { '@type': 'OfferCatalog', name: 'Stickers and labels', url: `${SITE}/stickers.html` },
        { '@type': 'OfferCatalog', name: 'Banners', url: `${SITE}/banners.html` },
        { '@type': 'OfferCatalog', name: 'Postcards', url: `${SITE}/postcards.html` },
        { '@type': 'OfferCatalog', name: 'Letterhead', url: `${SITE}/stationery.html` },
        { '@type': 'OfferCatalog', name: 'Posters', url: `${SITE}/posters.html` },
      ],
    },
    hasMerchantReturnPolicy: returnPolicySchema(),
    shippingDetails: {
      '@type': 'OfferShippingDetails',
      shippingRate: {
        '@type': 'MonetaryAmount',
        value: String(MERCHANT_SHIPPING.ground),
        currency: 'USD',
      },
      shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'US' },
      deliveryTime: {
        '@type': 'ShippingDeliveryTime',
        handlingTime: { '@type': 'QuantitativeValue', minValue: 3, maxValue: 5, unitCode: 'd' },
        transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 6, unitCode: 'd' },
      },
    },
    description:
      'Stevdan Prints prints business cards, flyers, banners, stickers, and more at 459 S Broadway, Hicksville, New York. Orders can be picked up there or shipped in the United States. Call (646) 796-8947.',
  }
}

function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE}/#website`,
    name: SITE_NAME,
    alternateName: 'Stevdan Prints',
    url: SITE,
    publisher: { '@id': `${SITE}/#organization` },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE}/shop.html?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }
}

function storeSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    '@id': `${SITE}/#store`,
    name: 'Stevdan Prints nationwide print store',
    url: `${SITE}/shop.html`,
    image: `${SITE}/images/digital/business-cards.webp`,
    telephone: SHOP.phoneTel,
    priceRange: '$$',
    parentOrganization: { '@id': `${SITE}/#organization` },
    areaServed: { '@type': 'Country', name: 'United States' },
    address: {
      '@type': 'PostalAddress',
      streetAddress: SHOP.street,
      addressLocality: SHOP.city,
      addressRegion: SHOP.region,
      postalCode: SHOP.postal,
      addressCountry: 'US',
    },
    description:
      'Online commercial print store with live pricing and nationwide U.S. shipping from Hicksville, New York.',
  }
}

function faqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  }
}

function homeFaqs() {
  return [
    [
      'What is Stevdan Prints?',
      'Stevdan Prints is a commercial print shop at 459 S Broadway in Hicksville, New York. You can order cards, flyers, signs, and stickers online, pick up at the shop, or have the job shipped.',
    ],
    [
      'How do I call the shop?',
      'Call (646) 796-8947, or leave your number and the shop will call you back.',
    ],
    [
      'Do you ship outside New York?',
      'Yes. Orders ship to addresses across the United States. Pickup in Hicksville is free.',
    ],
    ['Can I upload my own design?', 'Yes. A priced product page accepts a PDF, PNG, or JPG. The photos on the page show the product. Your file is what we print.'],
    ['Do you ship nationwide?', 'Yes. Orders ship across the United States from Hicksville, New York. Ground shipping is $8.95, and free when the print total is $75 or more.'],
    ['Which products should I start with?', 'Business cards, flyers, brochures, signs and banners, stickers and labels, postcards, menus, packaging inserts, and multi-location print kits.'],
    ['Where is pickup?', 'Pickup at our Hicksville facility: Stevdan Prints, Inc., 459 S Broadway, Hicksville, NY 11801. Call (646) 796-8947. Current hours are on the Google listing.'],
    [
      'How is an order paid?',
      'Pay cash when the order is delivered, or pay cash when you pick it up in Hicksville. Call (646) 796-8947 if you need help before you order.',
    ],
    [
      'How fast do orders ship?',
      'Most Stevdan Prints orders ship in 1–3 business days. Rush production is available on product pages when you need a faster press schedule.',
    ],
  ]
}

function webPageSchema(page) {
  const publicPath = normalizePublicPath(page.path)
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: page.title,
    description: page.description,
    url: `${SITE}${publicPath}`,
    isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE },
    about: { '@type': 'PrintShop', name: SITE_NAME, url: SITE },
    inLanguage: 'en-US',
  }
}

function write(path, html) {
  const file = join(root, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, normalizeHtmlPaths(html))
}

function storeCards() {
  return products
    .filter((product) => allowedRootProducts.has(product.slug))
    .map((product) => {
      const { low } = range(product)
      const haystack = `${product.name} ${product.blurb} ${product.slug} ${product.h1} ready-to-order priced`.toLowerCase()
      const family =
        ['business-cards', 'postcards', 'die-cut-postcards'].includes(product.slug)
          ? 'cards'
          : ['flyers'].includes(product.slug)
            ? 'marketing'
            : ['posters', 'banners'].includes(product.slug)
              ? 'signs'
              : ['stickers'].includes(product.slug)
                ? 'stickers'
                : ['stationery'].includes(product.slug)
                  ? 'stationery'
                  : 'more'
      return `<a class="store-card" data-reveal="rise" href="/${product.slug}.html" data-product-slug="${product.slug}" data-ready="ready" data-family="${family}" data-search="${esc(haystack)}">
        <span class="shot">${productShot(product)}</span>
        <span class="info">
          <strong>${esc(product.name)}</strong>
          <span>${esc(product.blurb)}</span>
          <em>From $${money(low)}</em>
          <span class="price-note">Live print price · ships or pickup</span>
          <span class="buy">Shop now</span>
        </span>
      </a>`
    })
    .join('')
}

function digitalCard() {
  return `<a class="store-card" data-reveal="rise" href="/digital-print.html">
        <span class="shot"><img src="/images/digital/business-cards.webp" alt="Business cards printed by Stevdan Prints"></span>
        <span class="info">
          <strong>Digital print</strong>
          <span>Marketing materials, stationery, stickers, and labels.</span>
          <span class="buy">Order</span>
        </span>
      </a>`
}

function digitalItems() {
  return digitalProducts().map((item) => ({
    ...item,
    file: item.file,
    text: item.blurb,
  }))
}

function digitalBuilderAttrs(product) {
  const matrix = priceMatrix(product)
  const unit = product.slug === 'scarves' ? 'cm' : 'in'
  const baseDims = parseSizeDims(product.sizes[0])
  const customMax =
    product.slug === 'scarves'
      ? { w: 200, h: 200 }
      : /sticker|label/i.test(product.slug + product.name)
        ? { w: 8, h: 8 }
        : { w: 24, h: 36 }
  return {
    matrix,
    unit,
    baseDims,
    customMax,
    attr: `id="builder" data-slug="${product.slug}" data-name="${esc(product.name)}" data-prices='${JSON.stringify(matrix)}' data-unit="${esc(unit)}" data-base-w="${baseDims.w}" data-base-h="${baseDims.h}" data-max-w="${customMax.w}" data-max-h="${customMax.h}"`,
  }
}

function digitalOrderForm(product) {
  const { unit, baseDims, customMax } = digitalBuilderAttrs(product)
  const sizeOptions = product.sizes
    .map(
      (size, index) =>
        `<option value="${size.id}" data-note="${esc(size.note || '')}"${index === 0 ? ' selected' : ''}>${esc(size.label)}</option>`,
    )
    .join('')
  const stockOptions = product.stocks
    .map(
      (stock, index) =>
        `<option value="${stock.id}"${index === 0 ? ' selected' : ''}>${esc(stock.label)}</option>`,
    )
    .join('')
  const qtyOptions = Object.keys(product.base)
    .map((qty, index) => `<option value="${qty}"${index === 0 ? ' selected' : ''}>${qty}</option>`)
    .join('')
  const defaultPrice = money(priceFor(product, product.sizes[0].id, product.stocks[0].id, Object.keys(product.base)[0]))
  const { low } = range(product)
  const skipCorners = /banner|poster|window|packaging|scarf|brochure|booklet|catalogue|letterhead|envelope|flyer/i.test(
    `${product.slug} ${product.name}`,
  )
  return `<form class="options order-panel" id="options">
      <h2>Configure and price</h2>
      <p class="order-panel-note">Live price from $${money(low)}. Options update the print price. Shipping is added at checkout.</p>
      <div class="buy-total">
        <p class="price-label">Your print price</p>
        <p class="price">$<span id="price" aria-live="polite">${defaultPrice}</span></p>
        <div class="actions">
          <button class="button" type="submit" id="add-cart">Add to cart</button>
          <a class="button ghost" href="#file">Upload artwork</a>
        </div>
      </div>
      <label><span>Size</span><select name="size">${sizeOptions}<option value="custom" data-note="Enter custom width and height below. Price scales from the standard size by area.">Custom size</option></select></label>
      <p id="size-note" class="note">${esc(product.sizes[0].note || '')}</p>
      <div class="custom-size" id="custom-size" hidden>
        <label><span>Width (${esc(unit)})</span><input id="custom-w" name="customW" type="number" inputmode="decimal" min="0.5" step="0.125" max="${customMax.w}" placeholder="${baseDims.w || ''}"></label>
        <label><span>Height (${esc(unit)})</span><input id="custom-h" name="customH" type="number" inputmode="decimal" min="0.5" step="0.125" max="${customMax.h}" placeholder="${baseDims.h || ''}"></label>
        <p class="note">${esc(customSizeNote(baseDims, customMax, unit))}</p>
      </div>
      <label><span>Paper or material</span><select name="stock">${stockOptions}</select></label>
      <label><span>Color sides</span><select name="sides">
        <option value="front" data-factor="1" selected>Front only</option>
        <option value="both" data-factor="1.6">Front and back</option>
      </select></label>
      ${
        skipCorners
          ? ''
          : `<label><span>Finish</span><select name="corners">
        <option value="square" data-factor="1" selected>Square corners</option>
        <option value="rounded" data-factor="1.08">Rounded corners</option>
      </select></label>`
      }
      <label><span>Quantity</span><select name="qty">${qtyOptions}</select></label>
      <label><span>Production time</span><select name="turn">
        <option value="standard" data-factor="1" data-turn-note="Standard production is typically 3–5 business days after the file is approved." selected>Standard · typically 3–5 business days</option>
        <option value="faster" data-factor="1.25" data-turn-note="Faster production is typically 1–2 business days after the file is approved and raises the print price.">Faster · typically 1–2 business days</option>
      </select></label>
      <p id="turn-note" class="note">Standard production is typically 3–5 business days after the file is approved. Faster production shortens the press schedule and raises the print price. Shipping is separate.</p>
      <div class="ship-zip-box">
        <label><span>Estimate arrival by ZIP</span>
          <input id="ship-zip" name="shipZip" inputmode="numeric" autocomplete="postal-code" maxlength="10" placeholder="e.g. 90210">
        </label>
        <fieldset class="ship-method-pick">
          <legend>Delivery method for estimate</legend>
          <label><input type="radio" name="shipEstimateMethod" value="ground" checked> Ground</label>
          <label><input type="radio" name="shipEstimateMethod" value="faster"> Faster shipping</label>
          <label><input type="radio" name="shipEstimateMethod" value="pickup"> Hicksville pickup</label>
        </fieldset>
        <p id="ship-estimate" class="note timing-estimate" aria-live="polite">Enter a U.S. ZIP to estimate production + transit calendar dates from Hicksville.</p>
      </div>
      <label><span>Proof</span><select name="proof">
        <option value="page" data-factor="1" selected>Free artwork check — print after facility review</option>
        <option value="hold" data-factor="1">Free PDF proof — hold for approval before the run</option>
        <option value="design" data-factor="1.08">Design review — a person reviews layout before printing</option>
      </select></label>
      <label><span>Notes for the press</span><textarea name="notes" maxlength="500" placeholder="File name, colors, or a cut path called Cut"></textarea></label>
      <p class="assume">This live print price updates with size, material, sides, finish, production speed, and quantity. Shipping is added at checkout. Ground is $8.95 and free at $75. Pay cash on delivery or cash at pickup. Call (646) 796-8947 if you need help before you order.</p>
      <div class="actions">
        <button class="button" type="submit">Add to cart</button>
        <a class="button ghost" href="/design.html">Get design help</a>
      </div>
    </form>`
}

const nationwideProductContent = {
  'business-cards': {
    headline: 'Business cards printed in Hicksville and shipped across the U.S.',
    intro:
      'Choose 14 pt, 16 pt, or thick stock, upload a print-ready PDF, and request a free PDF proof before production. Most card orders ship in 1–3 business days. Pickup at the Hicksville shop is free.',
    points: [
      ['Stocks and finishes', '16 pt matte, 16 pt gloss, 32 pt thick, rounded corners, and spot UV when you want a glossy highlight on selected areas.'],
      ['File setup', 'Finished size is 3.5 × 2 in. A file with bleed is 3.75 × 2.25 in. Keep type 0.125 in inside the trim. PDF, PNG, or JPG accepted.'],
      ['If the file has a problem', 'The shop flags bleed or resolution issues before press instead of sending the job straight into production.'],
    ],
  },
  postcards: {
    headline: 'Postcards for mailers, counters, and leave-behinds',
    intro:
      'Order 4 × 6 or 5 × 7 postcards online, upload artwork, and hold for a free PDF proof if you want a check before press. Ground shipping is $8.95, free at $75, or pick up in Hicksville.',
    points: [
      ['Sizes', '4 × 6 can fit USPS card postage when thickness stays in range. 5 × 7 is a larger leave-behind that mails at letter or flat postage.'],
      ['What to watch', 'Keep the front simple, put the offer or address area on the back, and leave room for postal markings if the piece will mail.'],
      ['Timing', 'Most postcard orders ship in 1–3 business days after the file is approved.'],
    ],
  },
  'die-cut-postcards': {
    headline: 'Die-cut postcards with a production cut path',
    intro:
      'Shaped postcards need a clean cut path and enough safe space near the edges. Upload the artwork, request a proof, and the shop will check the dieline before cutting.',
    points: [
      ['Cut path', 'Supply a named cut path and keep type away from tight corners so the shape does not clip the message.'],
      ['Who uses them', 'Launches, hospitality, events, and agencies that want a shaped handout or mail piece instead of a plain rectangle.'],
      ['Before upload', 'Review the dieline answers on this page so the shape is ready for press.'],
    ],
  },
  flyers: {
    headline: 'Flyers and handouts with live pricing',
    intro:
      'Pick the size and paper weight, upload a PDF, and see the print price update on the page. Good for menus, street-team drops, office handouts, and short-run promotions that need a fast reorder.',
    points: [
      ['Paper and size', 'Choose the weight for how the flyer will be handled, and size it for racks, counters, or mailers.'],
      ['Artwork tip', 'One clear call to action reads better than a crowded layout. The shop can hold the job for a free PDF proof.'],
      ['Shipping', 'Ground is $8.95 nationwide, free when the print total reaches $75. Local pickup is free.'],
    ],
  },
  posters: {
    headline: 'Posters for walls, windows, and event displays',
    intro:
      'Order large-format posters online when a flyer is not big enough. Match the size to viewing distance, upload a high-resolution file, and ship or pick up from Hicksville.',
    points: [
      ['File quality', 'Prepare artwork at proper resolution with bleed so type and photos stay sharp when enlarged.'],
      ['Layout tip', 'Use fewer words at larger scale. Leave margins so nothing important sits on the trim.'],
      ['Turnaround', 'Most poster orders ship in 1–3 business days after approval.'],
    ],
  },
  stickers: {
    headline: 'Stickers and labels for products and promos',
    intro:
      'Choose white or clear vinyl, confirm whether you need a sticker, roll label, or transfer graphic, then upload a file. The shop checks cut style and material before production.',
    points: [
      ['Materials', 'Match the stock to the surface — product packaging, glass, or giveaway stickers each need a different path.'],
      ['Artwork tip', 'Keep small-size designs simple so fine type and thin lines hold up after cutting.'],
      ['Proofing', 'Request a free PDF proof if you want a check before the job goes to press.'],
    ],
  },
  banners: {
    headline: 'Vinyl banners for storefronts, job sites, and events',
    intro:
      'Hemmed, grommeted vinyl banners with live sizing and pricing. Upload a print-ready file, request a proof if you want one, and ship across the United States or pick up in Hicksville.',
    points: [
      ['Finishing', 'Hems and grommets are part of the order. Leave safe margins so the headline is not crowded by hardware.'],
      ['Readability', 'Choose the finished size for viewing distance and keep the headline short enough to read from the street or lot.'],
      ['File check', 'Use the banner-size and resolution answers on this page before upload so the finished sign reads clearly.'],
    ],
  },
  stationery: {
    headline: 'Letterhead and office stationery',
    intro:
      'Letterhead on writing stock for proposals, invoices, and client packets. Upload a clean layout, request a proof, and reorder the same specs when the office needs more.',
    points: [
      ['Stock', 'Use a writing paper that takes pen and laser cleanly. Keep margins generous so logos and contact lines stay sharp.'],
      ['Consistency', 'Match letterhead, envelopes, and cards when the set needs to look like one office system.'],
      ['Before press', 'Open the writing-paper and file-setup answers below if you are unsure about bleed or margins.'],
    ],
  },
}

function nationwideProductSection(product) {
  const detail = nationwideProductContent[product.slug]
  if (!detail) return ''
  return `<section class="proof-band" aria-labelledby="nationwide-${product.slug}">
    <h2 id="nationwide-${product.slug}">${esc(detail.headline)}</h2>
    <p>${esc(detail.intro)}</p>
    <ul class="steps">${detail.points
      .map(([name, text]) => `<li><strong>${esc(name)}</strong><span>${esc(text)}</span></li>`)
      .join('')}</ul>
    <p><a href="/nationwide-printing.html">Nationwide commercial printing</a> · <a href="/shipping.html">Shipping and delivery</a> · <a href="/how-it-works.html">How ordering works</a></p>
  </section>`
}

function digitalBlurb(item) {
  if (item.description && item.description.length >= 120 && item.description.length <= 160) {
    return item.description
  }
  let description = `Order ${item.name.toLowerCase()} online with live pricing. Free ground shipping at $75. Upload your file and ship nationwide from Hicksville, NY.`
  if (description.length < 120) {
    description = `Stevdan Prints prints ${item.name.toLowerCase()}. ${item.text} Upload your file. Free ground shipping at $75 nationwide.`
  }
  if (description.length > 160) description = `${description.slice(0, 157).replace(/\s+\S*$/, '')}.`
  return description
}

const digitalRecords = []
function writeDigitalProducts() {
  rmSync(join(root, 'digital'), { recursive: true, force: true })
  mkdirSync(join(root, 'digital'), { recursive: true })
  for (const item of digitalItems()) {
    const path = `/digital/${item.slug}.html`
    const title = item.title || `${item.name} | Stevdan Prints`
    const description = digitalBlurb(item)
    const { low, high } = range(item)
    const family = productFamilyPath(item.slug, item.category)
    const crumb = crumbs([
      { name: 'Home', path: '/' },
      { name: family.name, path: family.href },
      { name: 'Digital print', path: '/digital-print.html' },
      { name: item.name, path },
    ])
    const depth = quoteDepth[item.slug]
    const depthBlock = depth
      ? `<section class="depth-band" aria-labelledby="depth-${item.slug}">
  <h2 id="depth-${item.slug}">${esc(depth.headline)}</h2>
  <div class="shop-cards finish-grid">${depth.compare
    .map(
      (entry) => `<div class="shop-card depth-card">
    <img src="${entry.image}" alt="${esc(entry.name)}" loading="lazy">
    <strong>${esc(entry.name)}</strong>
    <span>${esc(entry.text)}</span>
  </div>`,
    )
    .join('')}</div>
  <h3>Common uses</h3>
  <ul class="steps">${depth.uses
    .map(([name, text]) => `<li><strong>${esc(name)}</strong><span>${esc(text)}</span></li>`)
    .join('')}</ul>
  <h3>File tips</h3>
  <ul class="steps">${depth.tips.map((tip) => `<li><span>${esc(tip)}</span></li>`).join('')}</ul>
</section>`
      : ''
    const specs = (item.specs || [])
      .map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`)
      .join('')
    const faqs = item.faqs?.length ? faqHtml(item.faqs) : ''
    const canonicalOverride = MERCHANT_CANONICAL_OVERRIDES[item.slug]
    const robots = canonicalOverride?.excludeDigital ? 'noindex, follow' : 'index, follow'
    const headPath = canonicalOverride?.path || path
    const offer = productSchema(item, { path: headPath, description, low, high })
    write(
      `digital/${item.slug}.html`,
      shell(
        {
          title,
          description,
          path: headPath,
          robots,
          image: `${SITE}/images/digital/${item.file}`,
          schemas: [crumb.schema, offer, ...(item.faqs?.length ? [faqSchema(item.faqs)] : [])],
        },
        `${crumb.html}
<article class="wrap product" style="--accent:${item.color || '#1d4e89'}" data-cms-product="${item.slug}">
  <div class="product-head">
    <p class="kicker">${esc(item.category)} · Live pricing</p>
    <h1>${esc(item.h1 || item.name)}</h1>
    <p class="product-from">From $${money(low)} · Free artwork check · Pickup or U.S. shipping</p>
  </div>
  ${
    canonicalOverride?.excludeDigital
      ? `<p class="note">Looking for the main ${esc(canonicalOverride.label || item.name.toLowerCase())} order page? <a href="${canonicalOverride.path}">Open ${esc(canonicalOverride.label || item.name.toLowerCase())} printing with live pricing</a>.</p>`
      : ''
  }
  <div class="builder" ${digitalBuilderAttrs(item).attr}>
    <div>
      <p class="sample-banner"><span class="sample-label">Product sample</span> Design example photo. Not a named customer project.</p>
      ${photoSet(galleryPhotos(item.slug, `/images/digital/${item.file}`), `${item.name} product sample printed by Stevdan Prints`)}
      <div class="upload-panel" id="artwork">
        <p class="upload-kicker">Upload or design</p>
        <div class="product-start">
          <a class="button buy" href="#file">Upload my design</a>
          <a class="button ghost" href="/studio.html">Design online</a>
          <a class="button ghost" href="/account.html">Reorder</a>
        </div>
        <p class="choose-guide">Need help with artwork? <a href="/design.html">Ask the desk</a> or call <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a>. A person checks the file before it goes to press.</p>
        <label class="upload">
          <span>Upload a PDF, PNG, or JPG</span>
          <input id="file" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg">
        </label>
        <div id="file-check" class="file-check" aria-live="polite" hidden></div>
        <p id="file-note" class="note" aria-live="polite">Product sample photos are examples only. Upload your file up to 40 MB.</p>
        <div id="preview"></div>
      </div>
      <p class="lede" data-cms="blurb">${esc(item.text)}</p>
      ${(item.copy || []).map((paragraph) => `<p data-cms-copy>${esc(paragraph)}</p>`).join('')}
    </div>
    ${digitalOrderForm(item)}
  </div>
  <div class="product-trust" aria-label="Why buyers order this product online">
    <p><strong>Live pricing</strong><span>From $${money(low)}. Updates as you change options.</span></p>
    <p><strong>Free artwork check</strong><span>Size, bleed, and cut paths reviewed before press.</span></p>
    <p><strong>Typical production</strong><span>Standard 3–5 business days. Faster 1–2 after approval.</span></p>
    <p><strong>U.S. shipping</strong><span>Ground $8.95, free at $75. Faster $18.95. Pickup free.</span></p>
  </div>
  <ol class="order-path" aria-label="How this order works">
    <li><strong>Choose</strong><span>Pick the product and the options.</span></li>
    <li><strong>Configure</strong><span>Set size, stock, quantity, and speed.</span></li>
    <li><strong>Upload</strong><span>Send a file or design it online.</span></li>
    <li><strong>Proof</strong><span>Artwork check, or hold for a free PDF proof.</span></li>
    <li><strong>Print</strong><span>Ship in the U.S. or pick up in Hicksville.</span></li>
  </ol>
  ${specs ? `<h2>Specs</h2><dl class="specs">${specs}</dl>` : ''}
  ${faqs ? `<h2>Questions about ${esc(item.name.toLowerCase())}</h2>${faqs}` : ''}
  ${depthBlock}
  <h2>Related products</h2>
  ${relatedProductCards(item.slug, 6)}
  ${supportLinkBlock(item)}
</article>`,
      ),
    )
    if (!canonicalOverride?.excludeDigital) digitalRecords.push([path, title, description])
  }
}

function digitalPageBody() {
  const blocks = digitalCatalog
    .map((group) => {
      const cards = group.items
        .map((item) => {
          const slug = item.file.replace(/\.webp$/, '')
          const product = digitalItems().find((entry) => entry.slug === slug)
          const { low } = range(product)
          const href = MERCHANT_CANONICAL_OVERRIDES[slug]?.path || `/digital/${slug}.html`
          return `<a class="cat-card" href="${href}">
        <img src="/images/digital/${item.file}" alt="${esc(item.name)} from Stevdan Prints">
        <div><strong>${esc(item.name)}</strong><p>${esc(item.text)}</p><em>From $${money(low)}</em><span class="buy">Start order</span></div>
      </a>`
        })
        .join('')
      return `<h2>${esc(group.category)}</h2><p>${esc(group.note)}</p><div class="cat-grid">${cards}</div>`
    })
    .join('')
  return `<p class="lede">Each product has its own page, photo, and live price. Digital printing fits a short run or a job that may change. Offset printing fits a large run that should match from the first piece to the last. Choose options on the product page. We ship nationwide in the United States.</p>
${blocks}
<section class="proof-band" aria-labelledby="digital-next">
  <h2 id="digital-next">Next steps for buyers and partners</h2>
  <div class="text-links">
    <a href="/shop.html">Shop every live-priced product</a>
    <a href="/business-cards.html">Business cards</a>
    <a href="/flyers.html">Flyers</a>
    <a href="/stickers.html">Stickers</a>
    <a href="/stationery.html">Letterhead</a>
    <a href="/scarves.html">Custom scarves</a>
    <a href="/nationwide-printing.html">Nationwide commercial printing</a>
    <a href="/wholesale.html">Open a business account</a>
    <a href="/kits/index.html">Industry starter kits</a>
    <a href="/markets/index.html">U.S. market pages</a>
    <a href="/shipping.html">Shipping</a>
    <a href="/how-it-works.html">How ordering works</a>
  </div>
</section>`
}

function scarfCard() {
  const { low } = range(scarfProduct)
  return `<a class="store-card" data-reveal="rise" href="/scarves.html" data-product-slug="scarves" data-ready="ready" data-family="more" data-search="scarves scarf head neck twill printed fabric apparel ready-to-order priced">
        <span class="shot"><img src="/images/scarves/head-main.webp" alt="Printed head scarf product sample"></span>
        <span class="info">
          <strong>Scarves</strong>
          <span>Head, neck, and twill scarves printed with your artwork.</span>
          <em>From $${money(low)}</em>
          <span class="price-note">Live print price · ships or pickup</span>
          <span class="buy">Shop now</span>
        </span>
      </a>`
}

function scarfShots(files, alt) {
  return photoSet(files.map((file) => `/images/scarves/${file}`), alt)
}

function quoteForm(name) {
  return `<form class="options quote-form" id="quote-form" data-product="${esc(name)}">
    <h2>What should arrive</h2>
    <label><span>Size</span><input name="size" required placeholder="Finished size"></label>
    <label><span>Paper or material</span><input name="material" placeholder="Stock, fabric, or vinyl"></label>
    <label><span>Color sides</span><select name="sides"><option>Front only</option><option>Front and back</option></select></label>
    <label><span>Finish</span><input name="finish" placeholder="Matte, gloss, or none"></label>
    <label><span>Quantity</span><input name="qty" inputmode="numeric" required placeholder="100"></label>
    <label><span>Production time</span><select name="turn"><option>Standard production</option><option>Faster production</option></select></label>
    <p class="note">Faster production shortens the press schedule. Shipping speed is chosen later. The facility confirms the in-hand date before printing.</p>
    <label><span>Proof</span><select name="proof"><option>No separate proof — print after the facility checks the file</option><option>PDF proof — hold for a proof file before the run</option><option>Design review — a person reviews layout before printing</option></select></label>
    <p class="note"><a href="/proofing.html">How proofing works</a></p>
    <label><span>Artwork notes</span><textarea name="notes" maxlength="500" placeholder="File name, colors, or a cut path called Cut"></textarea></label>
    <p class="assume">This product is quoted. The price is confirmed before printing. Ground shipping is $8.95 and free at $75. Pay cash on delivery or cash at pickup. Call (646) 796-8947 if you need help before you order.</p>
    <p><a href="/design.html">Get design help</a></p>
    <button class="button" type="submit">Request a quote</button>
  </form>`
}

function caseStudy({ title, business, product, job, visual, options, href }) {
  return `<article class="case">
    <div class="case-visual">${visual}</div>
    <div>
      <p class="kicker">Featured example</p>
      <h3>${esc(title)}</h3>
      <dl class="case-facts">
        <div><dt>Business type</dt><dd>${esc(business)}</dd></div>
        <div><dt>Product</dt><dd>${esc(product)}</dd></div>
        <div><dt>What the piece does</dt><dd>${esc(job)}</dd></div>
        <div><dt>Available options</dt><dd>${esc(options)}</dd></div>
      </dl>
      <a class="button" href="${href}">Build something like this</a>
    </div>
  </article>`
}

function priceLabelForHref(href) {
  const slug = String(href || '')
    .replace(/^\/digital\//, '')
    .replace(/^\//, '')
    .replace(/\.html$/, '')
  if (!slug || slug.includes('/')) return ''
  const product =
    products.find((item) => item.slug === slug) ||
    digitalProducts().find((item) => item.slug === slug) ||
    (slug === 'scarves' ? scarfProduct : null)
  if (!product?.sizes || !product?.base) return ''
  try {
    const { low } = range(product)
    if (!Number.isFinite(low)) return ''
    return `From $${money(low)}`
  } catch {
    return ''
  }
}

function shopTile({ href, name, text, image, ready, reveal = false, cms = true }) {
  const slug = String(href || '')
    .replace(/^\//, '')
    .replace(/\.html$/, '')
  const slugAttr = cms && slug && !slug.includes('/') ? ` data-product-slug="${esc(slug)}"` : ''
  const revealAttr = reveal ? ' data-reveal="rise"' : ''
  const price = priceLabelForHref(href)
  const action = ready || 'Start order'
  return `<a class="shop-card" href="${href}"${slugAttr}${revealAttr}>
      <span class="shot"><img src="${image}" alt="${esc(name)} printed by Stevdan Prints" loading="lazy"></span>
      <span class="card-copy">
        <strong>${esc(name)}</strong>
        <span class="card-blurb">${esc(text)}</span>
        ${price ? `<em class="card-price">${esc(price)}</em>` : ''}
        <em class="ready">${esc(action)}</em>
      </span>
    </a>`
}

function dragRail(cardsHtml, { hint = 'Drag to browse', trackClass = '' } = {}) {
  const track = ['drag-rail-track', 'shop-cards', trackClass].filter(Boolean).join(' ')
  return `<div class="drag-rail" data-drag-rail data-reveal="rise">
    <div class="drag-rail-bar">
      <p class="drag-rail-hint">${esc(hint)}</p>
      <span class="drag-rail-meter" aria-hidden="true"><span data-rail-meter></span></span>
      <div class="drag-rail-nav">
        <button class="rail-btn" type="button" data-rail-prev aria-label="Scroll products backward">←</button>
        <button class="rail-btn" type="button" data-rail-next aria-label="Scroll products forward">→</button>
      </div>
    </div>
    <div class="${track}" tabindex="0" aria-label="${esc(hint)}">${cardsHtml}</div>
  </div>`
}

function pressPiece({ kind, name, href, image, blurb, x, y, z, rot, w, slot, order }) {
  const price = priceLabelForHref(href) || 'Live price'
  return `<button type="button" class="press-piece press-piece--${kind}" data-press-piece data-slot="${slot}"
      data-name="${esc(name)}" data-href="${href}" data-image="${image}" data-price="${esc(price)}" data-blurb="${esc(blurb)}"
      style="--x:${x};--y:${y};--z:${z};--rot:${rot};--w:${w};--piece-i:${order};z-index:${12 - Math.abs(Number(slot))}">
      <span class="press-piece-cast" aria-hidden="true"></span>
      <span class="press-piece-body">
        <img src="${image}" alt="">
        <span class="press-piece-edge" aria-hidden="true"></span>
        <span class="press-piece-label"><strong>${esc(name)}</strong><small>${esc(price)}</small></span>
      </span>
    </button>`
}

function homePressDesk() {
  return [
    {
      kind: 'cards',
      name: 'Business cards',
      href: '/business-cards.html',
      image: '/images/digital/business-cards.webp',
      blurb: 'Matte, gloss, thick stock, and spot UV. Live prices on the product page.',
      x: 6,
      y: 54,
      z: 48,
      rot: -10,
      w: 30,
    },
    {
      kind: 'flyer',
      name: 'Flyers',
      href: '/flyers.html',
      image: '/images/digital/flyers.webp',
      blurb: 'Offers, handouts, and short-run promotions with live quantity pricing.',
      x: 34,
      y: 4,
      z: 36,
      rot: 5,
      w: 24,
    },
    {
      kind: 'sticker',
      name: 'Stickers',
      href: '/stickers.html',
      image: '/images/digital/sticker-diecut.webp',
      blurb: 'Die-cut, clear, foil, and roll labels. Start the order from the product page.',
      x: 62,
      y: 46,
      z: 52,
      rot: 10,
      w: 26,
    },
    {
      kind: 'banner',
      name: 'Banners',
      href: '/banners.html',
      image: '/images/digital/banners.webp',
      blurb: 'Vinyl banners with hem and grommets. Upload art and ship nationwide.',
      x: 4,
      y: 14,
      z: 18,
      rot: -8,
      w: 26,
    },
    {
      kind: 'brochure',
      name: 'Brochures',
      href: '/digital/brochures.html',
      image: '/images/digital/brochures.webp',
      blurb: 'Folded service pieces. Choose the fold, upload art, and see the print price.',
      x: 40,
      y: 34,
      z: 34,
      rot: 2,
      w: 22,
    },
    {
      kind: 'postcard',
      name: 'Postcards',
      href: '/postcards.html',
      image: '/images/digital/postcards.webp',
      blurb: '4 × 6 and 5 × 7 campaign cards with live pricing.',
      x: 62,
      y: 4,
      z: 24,
      rot: -5,
      w: 24,
    },
  ].map((piece, order, list) => {
    let slot = order
    if (slot > list.length / 2) slot -= list.length
    return pressPiece({ ...piece, slot: String(slot), order })
  }).join('')
}

function homeRailCards() {
  return homeFocusProducts
    .map((item) =>
      shopTile({
        ...item,
        ready: item.ready === 'Priced online' ? 'Shop now' : item.ready,
        cms: item.cms !== false,
      }),
    )
    .join('')
}

function goalTile({ href, name, text, image }) {
  return `<a class="goal goal-photo" href="${href}">
      <img src="${image}" alt="" loading="lazy">
      <strong>${esc(name)}</strong>
      <span>${esc(text)}</span>
    </a>`
}

function kitCard(kit) {
  return `<a class="kit-card" href="${kit.href}">
      <img src="${kit.image}" alt="${esc(kit.name)} design example" loading="lazy">
      <p class="kicker">Design example · starter kit</p>
      <strong>${esc(kit.name)}</strong>
      <span>${esc(kit.text)}</span>
      <em>Build this kit</em>
    </a>`
}

function homePage() {
  const faqs = homeFaqs()
  return shell(
    {
      title: 'Stevdan Prints | Business Printing in Hicksville',
      description:
        'Business cards, flyers, banners, and stickers printed at 459 S Broadway in Hicksville. Live prices, free pickup, and shipping across the United States.',
      path: '/',
      bodyClass: 'is-home',
      schemas: [orgSchema(), websiteSchema(), storeSchema(), faqSchema(faqs)],
    },
    `<section class="store-hero" data-cms-home>
  <div class="wrap store-hero-grid">
    <div class="store-hero-copy">
      <p class="kicker">Print shop · 459 S Broadway, Hicksville</p>
      <h1 data-cms="hero.headline">Business printing, printed in Hicksville.</h1>
      <p class="lede" data-cms="hero.lede">See the print price, upload your file, and pick the job up at 459 S Broadway or ship it anywhere in the U.S. A person checks the artwork before press.</p>
      <div class="hero-pills" aria-label="Shop popular products">
        <a href="/business-cards.html">Business cards</a>
        <a href="/flyers.html">Flyers</a>
        <a href="/stickers.html">Stickers</a>
        <a href="/banners.html">Banners</a>
      </div>
      <div class="actions">
        <a class="button buy" data-cms="hero.cta" href="/shop.html">Shop products</a>
        <a class="button ghost" data-cms="hero.secondary" href="/business-cards.html">Upload artwork</a>
      </div>
      <ul class="store-hero-points">
        <li>Live print prices</li>
        <li>Free Hicksville pickup</li>
        <li>Free artwork check</li>
        <li>Ships nationwide</li>
      </ul>
    </div>
    <div class="store-hero-mosaic" aria-label="Product photos">
      <a class="store-hero-shot is-lead" href="/business-cards.html">
        <img src="/images/digital/business-cards.webp" alt="Business cards product sample printed by Stevdan Prints">
        <span>Business cards · ${esc(priceLabelForHref('/business-cards.html') || 'From $21.00')}</span>
      </a>
      <a class="store-hero-shot" href="/flyers.html">
        <img src="/images/digital/flyers.webp" alt="Flyers product sample printed by Stevdan Prints">
        <span>Flyers · ${esc(priceLabelForHref('/flyers.html') || 'See price')}</span>
      </a>
      <a class="store-hero-shot" href="/stickers.html">
        <img src="/images/digital/sticker-diecut.webp" alt="Stickers product sample printed by Stevdan Prints">
        <span>Stickers · ${esc(priceLabelForHref('/stickers.html') || 'See price')}</span>
      </a>
    </div>
  </div>
</section>
<section class="wrap band store-aisle" aria-labelledby="category-heading">
  <div class="home-section-head">
    <div>
      <p class="kicker">Shop by product</p>
      <h2 id="category-heading">Popular print products</h2>
    </div>
    <a class="button ghost" href="/shop.html">All products</a>
  </div>
  <div class="store-category-grid">
    ${[
      ['/business-cards.html', 'Business cards', '/images/digital/business-cards.webp'],
      ['/flyers.html', 'Flyers', '/images/digital/flyers.webp'],
      ['/digital/brochures.html', 'Brochures', '/images/digital/brochures.webp'],
      ['/postcards.html', 'Postcards', '/images/digital/postcards.webp'],
      ['/stickers.html', 'Stickers and labels', '/images/digital/sticker-diecut.webp'],
      ['/banners.html', 'Banners', '/images/digital/banners.webp'],
      ['/stationery.html', 'Stationery', '/images/digital/letterheads.webp'],
      ['/posters.html', 'Posters', '/images/digital/tent-card.webp'],
    ]
      .map(
        ([href, name, image]) => `<a class="store-category-card" href="${href}">
      <img src="${image}" alt="${esc(name)} printed by Stevdan Prints" loading="lazy">
      <strong>${esc(name)}</strong>
      <em>${esc(priceLabelForHref(href) || 'See price')}</em>
      <span>Shop now</span>
    </a>`,
      )
      .join('')}
  </div>
</section>
<section class="wrap band home-catalog" aria-labelledby="shop-heading">
  <div class="home-section-head" data-reveal="rise">
    <div>
      <p class="kicker" data-cms="catalog.kicker">Ready to order</p>
      <h2 id="shop-heading" data-cms="catalog.heading">Products with live print prices</h2>
      <p class="home-catalog-lede" data-cms="catalog.lede">Pick a product, upload your file, and see the print price before you order.</p>
    </div>
    <a class="button buy" data-magnetic href="/shop.html">Shop all products</a>
  </div>
  <nav class="home-commerce-cats" aria-label="Shop by category" data-reveal="rise">
    <a href="/c/cards.html">Cards</a>
    <a href="/c/marketing.html">Marketing</a>
    <a href="/c/signs.html">Signs</a>
    <a href="/c/stickers.html">Stickers</a>
    <a href="/c/stationery.html">Stationery</a>
    <a href="/shop.html">All products</a>
  </nav>
  <div class="shop-cards home-product-grid store-product-grid">${homeRailCards()}</div>
</section>
<section class="home-assure" aria-label="Why shop Stevdan Prints">
  <div class="wrap home-assure-grid">
    <p data-reveal="rise"><em>01</em><strong>Hicksville pickup</strong><span>Print at 459 S Broadway. Pickup is free when the job is ready.</span></p>
    <p data-reveal="rise"><em>02</em><strong>1–3 day ship</strong><span>Most orders leave in 1–3 business days. Rush production is on every product page.</span></p>
    <p data-reveal="rise"><em>03</em><strong>Free artwork check</strong><span>A person checks size, bleed, and the file before the job goes to press.</span></p>
    <p data-reveal="rise"><em>04</em><strong>Free PDF proof</strong><span>Hold the job for a proof file and approve it before printing.</span></p>
  </div>
</section>
<section class="wrap band" aria-labelledby="materials-heading">
  <h2 id="materials-heading">Choose the material</h2>
  <p>Matte is easier to write on. Gloss makes color brighter. Thick stock feels rigid. Spot UV adds shine on a logo or line. Labels and banner vinyl are separate products.</p>
  <div class="material-grid">
    <a class="material-tile" href="/business-cards.html"><strong>Matte</strong><span>Soft card stock. Easier to write on.</span></a>
    <a class="material-tile" href="/business-cards.html"><strong>Gloss</strong><span>Brighter color and more reflection.</span></a>
    <a class="material-tile" href="/business-cards.html"><strong>Thick stock</strong><span>32 pt cards that feel rigid in the hand.</span></a>
    <a class="material-tile" href="/business-cards.html"><strong>Spot UV</strong><span>Shine on a logo or line while the rest stays soft.</span></a>
    <a class="material-tile" href="/stickers.html"><strong>Labels</strong><span>Die-cut, clear, and roll labels.</span></a>
    <a class="material-tile" href="/banners.html"><strong>Banner vinyl</strong><span>13 oz vinyl with hem and grommets.</span></a>
  </div>
  <p><a href="/samples.html">Request samples</a> if you want to feel the stock before a large run.</p>
</section>
<section class="wrap band" aria-labelledby="work-heading">
  <div class="home-section-head">
    <div>
      <h2 id="work-heading">Product photos, proofs, and completed jobs</h2>
    </div>
    <a class="button ghost" href="/cases/index.html">View project examples</a>
  </div>
  <p>See samples from the Hicksville shop, proofing options, and finished jobs. Customer stories are published only with written permission.</p>
  <div class="home-trust-strip home-trust-signals">
    <a class="home-trust-score" href="/operations.html"><strong>1–3 days</strong><span>Typical ship window · rush available</span></a>
    <a class="home-trust-score" href="/proofing.html"><strong>Free proof</strong><span>PDF proof hold before press</span></a>
    <a class="home-trust-score" href="/reviews.html"><strong>Google</strong><span>Read live customer reviews</span></a>
    <a class="button ghost" href="${SHOP.maps}" rel="noopener">Open Google listing</a>
  </div>
  <div class="kit-grid">${facilityExamples
    .map(
      (item) => `<a class="kit-card" data-reveal="rise" href="/cases/${item.slug}.html">
      <img src="${item.image}" alt="${esc(item.title)}" loading="lazy">
      <p class="kicker">${esc(item.label)}</p>
      <strong>${esc(item.title)}</strong>
      <span>${esc(item.text)}</span>
      <em>View example</em>
    </a>`,
    )
    .join('')}</div>
</section>
<section class="home-flow" aria-labelledby="flow-heading">
  <div class="wrap">
    <p class="kicker" data-reveal="rise">How it works</p>
    <h2 id="flow-heading" data-reveal="line">Choose, configure, upload, proof, print</h2>
    <ol class="home-flow-steps">
      <li data-reveal="rise"><strong>Choose</strong><span>Pick cards, flyers, stickers, banners, brochures, menus, or a kit.</span></li>
      <li data-reveal="rise"><strong>Configure</strong><span>Set size, stock, quantity, finish, and production speed. The print price updates on the page.</span></li>
      <li data-reveal="rise"><strong>Upload</strong><span>Send a PDF, PNG, or JPG, or design the piece in the browser.</span></li>
      <li data-reveal="rise"><strong>Proof</strong><span>The file is checked. Hold for a free PDF proof if you want to approve it before press.</span></li>
      <li data-reveal="rise"><strong>Print</strong><span>The job prints in Hicksville, then ships in the U.S. or waits for free pickup.</span></li>
    </ol>
    <div class="actions">
      <a class="button buy" href="/shop.html">Shop products</a>
      <a class="button ghost" href="/how-it-works.html">How ordering works</a>
    </div>
  </div>
</section>
<section class="wrap band home-samples" aria-labelledby="samples-heading">
  <div class="home-split">
    <div>
      <h2 id="samples-heading">Request a material sample kit</h2>
      <p>Compare paper, vinyl, and finishes before a large nationwide run. Samples ship from the Hicksville facility.</p>
      <div class="actions">
        <a class="button buy" href="/samples.html">Request samples</a>
        <a class="button ghost" href="/operations.html">See turnaround standards</a>
      </div>
    </div>
    <img src="/images/digital/business-cards.webp" alt="Printed business card samples from Stevdan Prints" loading="lazy">
  </div>
</section>
<section class="home-business" aria-labelledby="business-heading">
  <div class="wrap home-split">
    <div>
      <h2 id="business-heading">Business accounts that save time</h2>
      <p>Wholesale production, agency partners, recurring commercial accounts, and multi-location distribution — with a one-business-day reply during shop hours.</p>
      <div class="actions">
        <a class="button buy" href="/wholesale.html">Open a business account</a>
        <a class="button ghost" href="/corporate.html">Ask for a rep</a>
      </div>
    </div>
    <ul class="home-business-points">
      <li>Saved artwork and reorders for repeat jobs</li>
      <li>Store-by-store shipping from Hicksville</li>
      <li>Print kits for franchises and campaigns</li>
      <li>Published proof, reprint, and turnaround rules</li>
    </ul>
  </div>
</section>
<section class="wrap band" aria-labelledby="local-places-heading">
  <h2 id="local-places-heading">Long Island towns and New York City neighborhoods</h2>
  <p>Orders print at 459 S Broadway, Hicksville. Nassau can pick up there. Suffolk and the five boroughs ship, or someone drives to the facility.</p>
  <p><a href="/long-island-places.html">Long Island towns</a> · <a href="/nyc-neighborhoods.html">NYC neighborhoods</a> · <a href="/hicksville.html">Hicksville facility</a> · <a href="/long-island.html">Long Island</a> · <a href="/new-york-city.html">New York City</a></p>
</section>
<section class="wrap band home-contact" aria-labelledby="contact-heading">
  <h2 id="contact-heading">Location, shipping, and support</h2>
  <div class="home-contact-grid">
    <div>
      <strong>Facility</strong>
      <p>Stevdan Prints, Inc.<br>459 S Broadway<br>Hicksville, NY 11801</p>
    </div>
    <div>
      <strong>Call or write</strong>
      <p><a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a><br><a href="mailto:${EMAIL}">${EMAIL}</a><br><a href="/call.html">We'll call you</a></p>
    </div>
    <div>
      <strong>Turnaround</strong>
      <p>Most orders ship in 1–3 business days<br>Rush options on every product<br>Free Hicksville pickup</p>
    </div>
    <div>
      <strong>Quality</strong>
      <p><a href="/operations.html">Turnaround standards</a><br><a href="/policies.html">Proof and reprint policy</a><br><a href="/proofing.html">Proofing options</a></p>
    </div>
  </div>
</section>
<section class="wrap band" aria-labelledby="start-heading">
  <h2 id="start-heading">Start an order or ask the print desk</h2>
  <p>Upload your file, choose the stock, and see the price before you order. Pick up in Hicksville or ship anywhere in the U.S.</p>
  <div class="actions">
    <a class="button buy" href="/shop.html">Start an order</a>
    <a class="button ghost" href="/call.html">Ask the print desk</a>
  </div>
</section>`,
  )
}

function faqHtml(faqs) {
  return `<div class="faqs">${faqs
    .map(
      ([q, a]) => `<details>
      <summary>${esc(q)}</summary>
      <p>${esc(a)}</p>
    </details>`,
    )
    .join('')}</div>`
}

function parseSizeDims(size) {
  const source = `${size?.label || ''} ${size?.note || ''} ${size?.id || ''}`
  const match = source.match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)/i)
  return match ? { w: Number(match[1]), h: Number(match[2]) } : { w: 0, h: 0 }
}

function customSizeNote(baseDims, customMax, unit, suffix = '') {
  const max = `Max ${customMax.w} × ${customMax.h} ${unit}.`
  if (!baseDims.w || !baseDims.h) {
    return `Custom sizes are confirmed by the facility before press. ${max}`
  }
  return `Custom sizes are priced from the ${baseDims.w} × ${baseDims.h} ${unit} size. ${max}${suffix}`
}

function productUnit(product) {
  return product.slug === 'banners' ? 'ft' : 'in'
}

function productTemplate(slug) {
  const files = {
    'business-cards': ['/templates/business-card.svg', 'blank business card template'],
    postcards: ['/templates/postcard-4x6.svg', 'blank 4 × 6 postcard template'],
    flyers: ['/templates/flyer-letter.svg', 'blank letter flyer template'],
    stickers: ['/templates/sticker-2x2.svg', 'blank 2 × 2 sticker template'],
    banners: ['/templates/banner-2x4.svg', 'blank 2 × 4 ft banner template'],
    stationery: ['/templates/letterhead.svg', 'blank letterhead template'],
    posters: ['/templates/poster-18x24.svg', 'blank 18 × 24 poster template'],
  }
  const file = files[slug]
  if (!file) return ''
  return ` · <a href="${file[0]}" download>Download a ${file[1]}</a>`
}

function customSizeMax(product) {
  const unit = productUnit(product)
  if (product.slug === 'banners') return { w: 10, h: 40 }
  if (product.slug === 'posters' || product.slug === 'window-graphics') return { w: 48, h: 96 }
  if (product.slug === 'packaging') return { w: 24, h: 36 }
  if (product.slug === 'stickers') return { w: 8, h: 8 }
  if (product.slug === 'business-cards') return { w: 4, h: 3 }
  if (unit === 'in') return { w: 24, h: 36 }
  return { w: 10, h: 40 }
}

function productPage(product) {
  const path = `/${product.slug}.html`
  const { low, high } = range(product)
  const matrix = priceMatrix(product)
  const unit = productUnit(product)
  const baseDims = parseSizeDims(product.sizes[0])
  const customMax = customSizeMax(product)
  const family = productFamilyPath(product.slug)
  const crumb = crumbs([
    { name: 'Home', path: '/' },
    { name: family.name, path: family.href },
    { name: product.name, path },
  ])
  const sizeOptions = product.sizes
    .map((size, index) => `<option value="${size.id}" data-note="${esc(size.note)}"${index === 0 ? ' selected' : ''}>${esc(size.label)}</option>`)
    .join('')
  const stockOptions = product.stocks
    .map((stock, index) => `<option value="${stock.id}"${index === 0 ? ' selected' : ''}>${esc(stock.label)}</option>`)
    .join('')
  const qtyOptions = Object.keys(product.base)
    .map((qty, index) => `<option value="${qty}"${index === 0 ? ' selected' : ''}>${qty}</option>`)
    .join('')
  const photos = productPhotos(product.slug)
  const specs = product.specs
    .map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`)
    .join('')
  const copy = product.copy.map((paragraph) => `<p data-cms-copy>${esc(paragraph)}</p>`).join('')
  const offer = productSchema(product, { path, description: product.description, low, high })
  const defaultPrice = money(priceFor(product, product.sizes[0].id, product.stocks[0].id, Object.keys(product.base)[0]))
  const materialTiles = product.stocks
    .map((stock) => {
      const tip =
        /matte/i.test(stock.label)
          ? 'Soft look. Easier to write on.'
          : /gloss/i.test(stock.label)
            ? 'Brighter color. More reflection.'
            : /spot\s*uv|uv/i.test(stock.label)
              ? 'Shine on a logo or line while the rest stays soft.'
              : /32\s*pt|thick/i.test(stock.label)
                ? 'A rigid card people notice in the hand.'
                : /vinyl|banner/i.test(stock.label)
                  ? 'Outdoor-ready with hem and grommets when ordered as a banner.'
                  : /film|clear/i.test(stock.label)
                    ? 'Shows the glass or surface through the print.'
                    : /kraft|uncoated/i.test(stock.label)
                      ? 'Natural feel for packaging and tags.'
                      : 'Select this option in the builder above.'
      return `<div class="material-tile">
        <strong>${esc(stock.label)}</strong>
        <span>${esc(tip)}</span>
      </div>`
    })
    .join('')
  const finishNote = ['banners', 'posters', 'window-graphics', 'packaging'].includes(product.slug)
    ? ''
    : `<div class="material-tile"><strong>Square or rounded corners</strong><span>Rounded corners are cut after printing. Keep type out of the corners.</span></div>`
  const depth = productDepth[product.slug]
  const depthBlock = depth
    ? `<section class="depth-band" aria-labelledby="depth-${product.slug}">
    <h2 id="depth-${product.slug}">${esc(depth.headline)}</h2>
    <div class="shop-cards finish-grid">${depth.compare
      .map(
        (item) => `<div class="shop-card depth-card">
      <img src="${item.image}" alt="${esc(item.name)}" loading="lazy">
      <strong>${esc(item.name)}</strong>
      <span>${esc(item.text)}</span>
    </div>`,
      )
      .join('')}</div>
    <h3>Common uses</h3>
    <ul class="steps">${depth.uses
      .map(([name, text]) => `<li><strong>${esc(name)}</strong><span>${esc(text)}</span></li>`)
      .join('')}</ul>
    <h3>File tips</h3>
    <ul class="steps">${depth.tips.map((tip) => `<li><span>${esc(tip)}</span></li>`).join('')}</ul>
  </section>`
    : ''
  const relatedKits = designExamples
    .filter((kit) => kit.products.some(([, href]) => href === path || href === `/${product.slug}.html`))
    .slice(0, 3)
  const kitLinks = relatedKits.length
    ? `<h2>Starter kits that use ${esc(product.name.toLowerCase())}</h2>
  <div class="kit-grid">${relatedKits
    .map(
      (kit) => `<a class="kit-card" href="/kits/${kit.slug}.html">
      <img src="${kit.image}" alt="${esc(kit.title)} design example" loading="lazy">
      <p class="kicker">Design example · ${esc(kit.label)}</p>
      <strong>${esc(kit.title)}</strong>
      <span>${esc(kit.goal)}</span>
      <em>Build this kit</em>
    </a>`,
    )
    .join('')}</div>`
    : ''
  const pricedDescription = (() => {
    const from = `From $${money(low)}. `
    if (product.description.includes('From $')) return product.description
    const next = `${from}${product.description}`
    if (next.length >= 120 && next.length <= 160) return next
    return product.description
  })()
  const qtyKeys = Object.keys(product.base)
  const templateLink = productTemplate(product.slug)
  return shell(
    {
      title: product.title,
      description: pricedDescription,
      path,
      robots: noindexRootProducts.has(product.slug) ? 'noindex, follow' : 'index, follow',
      schemas: [crumb.schema, offer, faqSchema(product.faqs)],
    },
    `${crumb.html}
<article class="wrap product" style="--accent:${product.color}" data-cms-product="${product.slug}">
  <div class="product-head">
    <p class="kicker">Custom printing · Nationwide shipping</p>
    <h1>${esc(product.h1)}</h1>
    <p class="product-from">From $${money(low)} · Free artwork check · Pickup or U.S. shipping</p>
  </div>
  <div class="builder" id="builder" data-slug="${product.slug}" data-name="${esc(product.name)}" data-prices='${JSON.stringify(matrix)}' data-unit="${esc(unit)}" data-base-w="${baseDims.w}" data-base-h="${baseDims.h}" data-max-w="${customMax.w}" data-max-h="${customMax.h}">
    <div>
      ${photos.length ? `<p class="sample-banner"><span class="sample-label">Product sample</span> Design example photos. Not a named customer project.</p>${photoSet(photos, `${product.name} product sample printed by Stevdan Prints`)}` : `<div class="piece paper card" role="img" aria-label="${esc(product.name)}"><b>${esc(product.name)}</b></div>`}
      <div class="upload-panel" id="artwork">
        <p class="upload-kicker">Upload or design</p>
        <div class="product-start">
          <a class="button buy" href="#file">Upload my design</a>
          <button class="button ghost" type="button" data-open-studio>Design online</button>
          <a class="button ghost" href="/account.html">Reorder</a>
        </div>
        <ol class="upload-ways">
          <li><strong>Upload artwork</strong><span>PDF, PNG, or JPG. Automatic file review runs instantly.</span></li>
          <li><strong>Design online</strong><span>Build a simple layout with trim and bleed guides, then apply it.</span></li>
          <li><strong>Reorder</strong><span>Save this job, then order the same options again. Upload the file again.</span></li>
        </ol>
        <p class="choose-guide">Need help with artwork? <a href="/design.html">Ask the desk</a> or call <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a>. A person checks the file before it goes to press.</p>
        <label class="upload">
          <span>Upload a PDF, PNG, or JPG</span>
          <input id="file" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg">
        </label>
        <div id="file-check" class="file-check" aria-live="polite" hidden></div>
        <p id="file-note" class="note" aria-live="polite">${photos.length ? 'Product sample photos are examples only. Upload your file up to 40 MB.' : 'Upload a PDF, PNG, or JPG up to 40 MB.'}</p>
        <div id="preview"></div>
        <details class="studio-panel" id="studio">
          <summary>Design in browser</summary>
          <p class="note">Simple browser layout tool with trim, bleed, and safe-area guides. Export replaces the upload for this order.</p>
          <div class="studio-grid">
            <canvas id="studio-canvas" width="720" height="420" aria-label="Print layout canvas"></canvas>
            <div class="studio-controls">
              <label><span>Headline</span><input id="studio-headline" type="text" maxlength="80" placeholder="Business name or offer"></label>
              <label><span>Supporting line</span><input id="studio-sub" type="text" maxlength="100" placeholder="Phone, URL, or short offer"></label>
              <label><span>Background</span><input id="studio-bg" type="color" value="${product.color}"></label>
              <label><span>Text color</span><input id="studio-ink" type="color" value="#ffffff"></label>
              <label><span>Logo or photo</span><input id="studio-image" type="file" accept="image/png,image/jpeg"></label>
              <div class="actions">
                <button class="button" type="button" id="studio-apply">Use this design</button>
                <button class="button ghost" type="button" id="studio-clear">Clear art</button>
              </div>
              <p id="studio-note" class="note" aria-live="polite"></p>
            </div>
          </div>
        </details>
      </div>
    </div>
    <form class="options order-panel" id="options">
      <h2>Configure and price</h2>
      <p class="order-panel-note">Choose size, stock, quantity, and speed. The print price updates here. Quantities run from ${esc(qtyKeys[0])} to ${esc(qtyKeys.at(-1))}.</p>
      <div class="buy-total">
        <p class="price-label">Your print price</p>
        <p class="price">$<span id="price" aria-live="polite">${defaultPrice}</span></p>
        <div class="actions">
          <button class="button" id="add-to-order" type="submit">Add to cart</button>
          <a class="button ghost" href="#file">Upload artwork</a>
        </div>
      </div>
      <label><span>Size</span><select name="size">${sizeOptions}<option value="custom" data-note="${baseDims.w && baseDims.h ? 'Enter custom width and height below. Price scales from the standard size by area.' : 'Enter custom width and height below. The facility confirms the size before press.'}">Custom size</option></select></label>
      <p id="size-note" class="note">${esc(product.sizes[0].note)}</p>
      <div class="custom-size" id="custom-size" hidden>
        <label><span>Width (${esc(unit)})</span><input id="custom-w" name="customW" type="number" inputmode="decimal" min="0.5" step="0.125" max="${customMax.w}" placeholder="${baseDims.w || ''}"></label>
        <label><span>Height (${esc(unit)})</span><input id="custom-h" name="customH" type="number" inputmode="decimal" min="0.5" step="0.125" max="${customMax.h}" placeholder="${baseDims.h || ''}"></label>
        <p class="note">${esc(customSizeNote(baseDims, customMax, unit, ' Facility confirms unusual sizes before press.'))}</p>
      </div>
      <label><span>Paper or material</span><select name="stock">${stockOptions}</select></label>
      <label><span>Color sides</span><select name="sides">
        <option value="front" data-factor="1" selected>Front only</option>
        <option value="both" data-factor="1.6">Front and back</option>
      </select></label>
      ${['banners', 'posters', 'window-graphics', 'packaging'].includes(product.slug) ? '' : `<label><span>Finish</span><select name="corners">
        <option value="square" data-factor="1" selected>Square corners</option>
        <option value="rounded" data-factor="1.08">Rounded corners</option>
      </select></label>`}
      <label><span>Quantity</span><select name="qty">${qtyOptions}</select></label>
      <label><span>Production time</span><select name="turn">
        <option value="standard" data-factor="1" data-turn-note="Standard production is typically 3–5 business days after the file is approved." selected>Standard · typically 3–5 business days</option>
        <option value="faster" data-factor="1.25" data-turn-note="Faster production is typically 1–2 business days after the file is approved and raises the print price.">Faster · typically 1–2 business days</option>
      </select></label>
      <p id="turn-note" class="note">Standard production is typically 3–5 business days after the file is approved. Faster production shortens the press schedule and raises the print price. Shipping is separate, and the facility confirms the in-hand date before printing.</p>
      <div class="ship-zip-box">
        <label><span>Estimate arrival by ZIP</span>
          <input id="ship-zip" name="shipZip" inputmode="numeric" autocomplete="postal-code" maxlength="10" placeholder="e.g. 90210">
        </label>
        <fieldset class="ship-method-pick">
          <legend>Delivery method for estimate</legend>
          <label><input type="radio" name="shipEstimateMethod" value="ground" checked> Ground</label>
          <label><input type="radio" name="shipEstimateMethod" value="faster"> Faster shipping</label>
          <label><input type="radio" name="shipEstimateMethod" value="pickup"> Hicksville pickup</label>
        </fieldset>
        <p id="ship-estimate" class="note timing-estimate" aria-live="polite">Enter a U.S. ZIP to estimate production + transit calendar dates from Hicksville.</p>
      </div>
      <label><span>Proof</span><select name="proof">
        <option value="page" data-factor="1" selected>Free artwork check — print after facility review</option>
        <option value="hold" data-factor="1">Free PDF proof — hold for approval before the run</option>
        <option value="design" data-factor="1.08">Design review — a person reviews layout before printing</option>
      </select></label>
      <p class="note">Artwork check is free on every order. PDF proof is free when you hold the job. Approve held proofs on <a href="/proof-approval.html">proof approval</a>. <a href="/proofing.html">How proofing works</a>.</p>
      <label><span>Notes for the press</span><textarea name="notes" maxlength="500" placeholder="Names, colors, or a cut path called Cut"></textarea></label>
      <p class="assume">This live print price updates with size, material, sides, finish, production speed, and quantity. Shipping is added at checkout. Ground is $8.95 and free at $75. Pay cash on delivery or cash at pickup. Call (646) 796-8947 if you need help before you order.</p>
      <p id="form-error" class="error" role="alert"></p>
      <div class="actions">
        <button class="button" type="submit">Add to cart</button>
        <button class="button ghost" id="save-design" type="button">Save for reorder</button>
      </div>
      <p id="save-note" class="note" aria-live="polite"></p>
      <p class="reorder-hint">Need the same job again later? Save this design, keep the approved PDF, and use <a href="/account.html">your account</a>, <a href="/order-status.html">order status</a>, or <a href="/answers/how-to-reorder-the-same-print-job.html">the reorder guide</a>.</p>
    </form>
  </div>
  <div class="product-trust" aria-label="Why buyers order this product online">
    <p><strong>Live pricing</strong><span>From $${money(low)}. Updates as you change options.</span></p>
    <p><strong>Free artwork check</strong><span>Size, bleed, and cut paths reviewed before press.</span></p>
    <p><strong>Typical production</strong><span>Standard 3–5 business days. Faster 1–2 after approval.</span></p>
    <p><strong>U.S. shipping</strong><span>Ground $8.95, free at $75. Faster $18.95. Pickup free.</span></p>
  </div>
  <ol class="order-path" aria-label="How this order works">
    <li><strong>Choose</strong><span>Pick the product and the options.</span></li>
    <li><strong>Configure</strong><span>Set size, stock, quantity, and speed.</span></li>
    <li><strong>Upload</strong><span>Send a file or design it online.</span></li>
    <li><strong>Proof</strong><span>Artwork check, or hold for a free PDF proof.</span></li>
    <li><strong>Print</strong><span>Ship in the U.S. or pick up in Hicksville.</span></li>
  </ol>
  <section class="proof-band" aria-labelledby="proof-${product.slug}">
    <h2 id="proof-${product.slug}">Proofing for this product</h2>
    <p>Choose a mode in the builder above. Production does not start until the chosen path is clear. <a href="/proofing.html">Read the full proofing guide</a> · <a href="/proof-approval.html">Approve a held PDF proof</a>.</p>
    <ul class="steps">
      <li><strong>Free artwork check</strong><span>You confirm the file on this page. The facility still checks size, bleed, and cut paths, then prints.</span></li>
      <li><strong>Free PDF proof</strong><span>We hold the run and send a proof file. You approve or request a change on the proof approval page before ink hits the stock.</span></li>
      <li><strong>Design review</strong><span>A person reviews layout, margins, and readability. Use this when the file is close but not finished.</span></li>
    </ul>
  </section>
  <section class="proof-band timing-band" aria-labelledby="timing-${product.slug}">
    <h2 id="timing-${product.slug}">Turnaround and delivery</h2>
    <ul class="steps">
      <li><strong>Standard production</strong><span>Typically 3–5 business days after the file is approved for press.</span></li>
      <li><strong>Faster production</strong><span>Typically 1–2 business days after approval. Raises the print price and shortens the press schedule only.</span></li>
      <li><strong>Shipping is separate</strong><span>Ground is $8.95 and free at $75. Faster shipping is $18.95. Pickup at the Hicksville facility is free when ready.</span></li>
      <li><strong>In-hand date</strong><span>The facility confirms the expected in-hand date before printing when the schedule is tight.</span></li>
    </ul>
    <p><a href="/compare/standard-vs-faster-production.html">Compare standard vs faster production</a> · <a href="/shipping.html">Shipping details</a> · <a href="/samples.html">Request samples</a></p>
    <p>Long Island and New York City orders use the same product page. See <a href="/long-island-places.html">Long Island towns</a> and <a href="/nyc-neighborhoods.html">NYC neighborhoods</a>.</p>
  </section>
  <section class="materials-band" aria-labelledby="materials-${product.slug}">
    <h2 id="materials-${product.slug}">Materials and finishes</h2>
    <p>Compare what you can select on this product. <a href="/samples.html">Request samples</a> if you want to feel the stock first.</p>
    <div class="material-grid">${materialTiles}${finishNote}</div>
    <h3>Which option should I choose?</h3>
    <ul class="steps">${product.stocks
      .map((stock) => {
        const tip =
          /matte/i.test(stock.label)
            ? 'Choose this when people need to write on the piece or you want a softer look.'
            : /gloss/i.test(stock.label)
              ? 'Choose this when color should look brighter and a little shine is fine.'
              : /spot\s*uv|uv/i.test(stock.label)
                ? 'Choose this when one logo or line should shine and the rest of the piece stays soft.'
                : /32\s*pt|thick/i.test(stock.label)
                  ? 'Choose this when the card should feel rigid and heavier in the hand.'
                  : /vinyl|banner/i.test(stock.label)
                    ? 'Choose this for an outdoor or event banner that needs hem and grommets.'
                    : /film|clear/i.test(stock.label)
                      ? 'Choose this when the surface behind the print should still show.'
                      : /kraft|uncoated/i.test(stock.label)
                        ? 'Choose this for a natural paper feel on packaging or tags.'
                        : 'Select this option in the builder if it matches the job.'
        return `<li><strong>${esc(stock.label)}</strong><span>${esc(tip)}</span></li>`
      })
      .join('')}</ul>
  </section>
  <section class="proof-band" aria-labelledby="specs-${product.slug}">
    <h2 id="specs-${product.slug}">Specifications</h2>
    <dl class="specs">${specs}</dl>
    <p>Accepted files are PDF, PNG, or JPG. Quantities run from ${esc(qtyKeys[0])} to ${esc(qtyKeys.at(-1))}. <a href="/guides/print-ready-pdf.html">File preparation guide</a>${templateLink}.</p>
  </section>
  ${depthBlock}
  ${nationwideProductSection(product)}
  ${copy}
  ${kitLinks}
  <h2>Related products</h2>
  ${relatedProductCards(product.slug, 6)}
  <h2>Questions about ${esc(product.name.toLowerCase())}</h2>
  ${faqHtml(product.faqs)}
  ${supportLinkBlock(product)}
  ${
    comparisons.some((item) => item.product === path)
      ? `<h2>Compare options before you order</h2>
  <div class="text-links">${comparisons
    .filter((item) => item.product === path || (product.slug === 'business-cards' && item.product === '/business-cards.html'))
    .slice(0, 4)
    .map((item) => `<a href="/compare/${item.slug}.html">${esc(item.h1)}</a>`)
    .join('')}<a href="/compare/index.html">All comparisons</a></div>`
      : `<p class="band-foot"><a href="/compare/index.html">Compare stocks, sizes, and production speeds</a></p>`
  }
</article>`,
  )
}

function guidePage(guide) {
  const path = `/guides/${guide.slug}.html`
  const crumb = crumbs([
    { name: 'Home', path: '/' },
    { name: 'Guides', path: '/guides/print-ready-pdf.html' },
    { name: guide.h1, path },
  ])
  const steps = guide.steps
    .map(([title, text]) => `<li><strong>${esc(title)}</strong><span>${esc(text)}</span></li>`)
    .join('')
  const howTo = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: guide.h1,
    description: guide.description,
    step: guide.steps.map(([name, text], index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name,
      text,
    })),
  }
  const article = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.h1,
    description: guide.description,
    datePublished: '2026-11-28',
    dateModified: '2026-11-28',
    author: { '@type': 'Organization', name: SITE_NAME, url: SITE },
    mainEntityOfPage: `${SITE}${path}`,
  }
  const shopLinks = products
    .slice(0, 4)
    .map((product) => `<a href="/${product.slug}.html">${esc(product.h1)}</a>`)
    .join('')
  return shell(
    {
      title: `${guide.title} | Stevdan Prints`,
      description: guide.description,
      path,
      schemas: [crumb.schema, howTo, article],
    },
    `${crumb.html}
<article class="wrap sheet">
  <p class="kicker">Print guide</p>
  <h1>${esc(guide.h1)}</h1>
  <p class="lede">${esc(guide.lede)}</p>
  <ol class="steps">${steps}</ol>
  <h2>Order from this guide</h2>
  <div class="text-links">${shopLinks}</div>
</article>`,
  )
}

function simplePage({ title, description, path, canonicalPath, h1, kicker, body, schemas = [], robots = 'index, follow', articleClass = 'wrap sheet', bodyClass = '' }) {
  const crumb = crumbs([
    { name: 'Home', path: '/' },
    { name: h1, path },
  ])
  return shell(
    { title, description, path, canonicalPath, robots, bodyClass, schemas: [crumb.schema, ...schemas] },
    `${crumb.html}
<article class="${articleClass}">
  <p class="kicker" data-reveal="rise">${kicker}</p>
  <h1 data-reveal="line">${esc(h1)}</h1>
  ${body}
</article>`,
  )
}

const lengths = []
function remember(title, description, path) {
  lengths.push({ path, title: title.length, description: description.length })
}

mkdirSync(guideDir, { recursive: true })
mkdirSync(publicDir, { recursive: true })
rmSync(join(root, 'services.html'), { force: true })
rmSync(join(root, 'quote.html'), { force: true })
rmSync(join(root, 'c'), { recursive: true, force: true })

write('index.html', homePage())
write(
  '404.html',
  shell(
    {
      title: 'Page Not Found | Stevdan Prints',
      description:
        'That Stevdan Prints page was not found. Shop products, open starter kits, or call the Hicksville printing facility.',
      path: '/404.html',
      robots: 'noindex, follow',
    },
    `<article class="wrap sheet">
  <p class="kicker">404</p>
  <h1>That page was not found</h1>
  <p class="lede">The link may be old, or the page moved. Try the shop, a starter kit, the print blog, or call the Hicksville press.</p>
  <p class="actions">
    <a class="button buy" href="/shop.html">Shop products</a>
    <a class="button ghost" href="/kits/index.html">Browse starter kits</a>
    <a class="button ghost" href="/blog/index.html">Print blog</a>
  </p>
  <p><a href="/">Back to home</a> · <a href="/call.html">We'll call you</a> · <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a></p>
</article>`,
  ),
)
rmSync(join(publicDir, '404.html'), { force: true })
for (const product of products) write(`${product.slug}.html`, productPage(product))
noindexRootProducts.add('product')
write(
  'product.html',
  productPage({
    slug: 'product',
    name: 'Print product',
    h1: 'Print product',
    title: 'Print Product | Stevdan Prints',
    description:
      'Order a print product from Stevdan Prints. Choose size, material, and quantity, upload your file, and see the print price.',
    blurb: 'Choose size, material, and quantity.',
    color: '#1d4e89',
    sizes: [{ id: 'standard', label: 'Standard', factor: 1, note: 'Finished size set by the shop.' }],
    stocks: [{ id: 'standard', label: 'Standard stock', factor: 1 }],
    base: { 100: 25 },
    specs: [['File types', 'PDF, PNG, or JPG']],
    copy: [
      'Upload your file and choose the options for this product.',
      'The price updates as you choose size, material, and quantity.',
    ],
    faqs: [['Can I upload my own artwork?', 'Yes. Upload a PDF, PNG, or JPG. A person checks the file before press.']],
  }),
)
write(
  'work.html',
  simplePage({
    title: 'Work Example | Stevdan Prints',
    description: 'Facility print example from Stevdan Prints in Hicksville. Photos show shop work, not a named customer story.',
    path: '/work.html',
    h1: 'Work example',
    kicker: 'Facility example',
    robots: 'noindex, follow',
    articleClass: 'wrap sheet',
    body: `<div data-cms-work>
  <p class="lede">Facility example from the Hicksville shop.</p>
  <div class="kit-hero-gallery"></div>
  <p class="actions"><a class="button buy" href="/cases/index.html">All work examples</a></p>
</div>`,
  }),
)
for (const guide of guides) write(`guides/${guide.slug}.html`, guidePage(guide))

const howFaqs = [
  ['What can I order?', 'Business cards, postcards, die-cut postcards, flyers, posters, stickers, banners, and letterhead.'],
  ['Do I need my own design?', 'You can upload a PDF, PNG, or JPG. If the file is not ready, ask for design help and a person reviews it before printing.'],
]
write(
  'how-it-works.html',
  simplePage({
    title: 'How Custom Printing Orders Work | Stevdan Prints',
    description:
      'See how a Stevdan Prints order works: choose a product, pick a design or upload a file, set the options, and ship it in the U.S.',
    path: '/how-it-works.html',
    h1: 'How custom printing orders work',
    kicker: 'Ordering',
    schemas: [faqSchema(howFaqs)],
    body: `<p class="lede">An order is a product, a design or a file, a quantity, and a U.S. address. The price is on the product page before you add it.</p>
<ol class="steps">
  <li><strong>Open a product</strong><span>Each product page is one kind of print, with the sizes and stocks that page can price.</span></li>
  <li><strong>Upload the file</strong><span>Send a PDF, PNG, or JPG. The photos on the page show the product. Your file is what we print.</span></li>
  <li><strong>Set size, stock, and quantity</strong><span>The price changes when those change. Notes are for names, colors, or a cut path.</span></li>
  <li><strong>Ship it nationwide</strong><span>Ground shipping is $8.95, or free at $75. Faster shipping is $18.95.</span></li>
  <li><strong>Pay cash on delivery or at pickup</strong><span>Pay when the order arrives, or pay when you collect it in Hicksville. Call (646) 796-8947 if you need help before you order.</span></li>
</ol>
${faqHtml(howFaqs)}`,
  }),
)

write(
  'shipping.html',
  simplePage({
    title: 'Print Shipping Rates and Pickup | Stevdan Prints',
    description:
      'Stevdan Prints ships print orders nationwide in the United States. Ground shipping is $8.95 and free at $75. Faster shipping is $18.95.',
    path: '/shipping.html',
    h1: 'Nationwide shipping',
    kicker: 'Shipping',
    body: `<p class="lede">Print orders ship to U.S. addresses from the Hicksville press. Ground shipping is $8.95 and free when the print total is $75 or more.</p>
<dl class="specs">
  <div><dt>Pickup</dt><dd>Free at 459 S Broadway, Hicksville, NY 11801. Nassau County jobs can pick up when the ticket is ready.</dd></div>
  <div><dt>Ground</dt><dd>$8.95 nationwide. Free when the print total is $75 or more.</dd></div>
  <div><dt>Faster</dt><dd>$18.95 carrier upgrade. Not free at $75.</dd></div>
  <div><dt>Hours</dt><dd><a href="${SHOP.maps}">Current hours are on the Google listing</a>. Call <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a> before a same-day pickup.</dd></div>
</dl>
<p>The $75 free-ground rule uses the print total only. Shipping charges are not part of that total. Faster shipping stays $18.95 even when the print total is $75 or more.</p>
<p>Choose pickup or shipping at checkout. Pickup is free at the Hicksville facility. There is no second storefront in another city, so orders outside Hicksville ship from that facility.</p>
<p>We email tracking when a shipped order leaves, or when a pickup order is ready. Pay cash on delivery or cash at pickup. Production starts after the facility reviews the file. A free artwork check and a free PDF proof hold are available before press.</p>
<p>Upload a PDF, PNG, or JPG on the product page. Call <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a> if a delivery date is tight or the address needs a note for the carrier.</p>
<p><a class="button" href="/shop.html">Shop products</a> <a class="button ghost" href="/hicksville-print-pickup.html">Hicksville pickup</a> <a class="button ghost" href="/call.html">Ask about shipping</a></p>`,
  }),
)

const nationwideFaqs = [
  [
    'Can I order from another state?',
    'Yes. You can order online from anywhere in the United States. The job is printed in Hicksville, New York, and shipped to your address.',
  ],
  [
    'Do you have stores in other cities?',
    'No. Printing is done at the Hicksville facility. Orders from other cities are shipped from there.',
  ],
  [
    'Which products are in the nationwide catalog?',
    'Business cards, postcards, flyers, brochures, booklets, stickers, labels, posters, banners, letterhead, envelopes, window graphics, packaging, and custom scarves.',
  ],
  [
    'How much is nationwide shipping?',
    'Ground shipping is $8.95 nationwide and free when the print total reaches $75. Faster shipping is $18.95. Hicksville pickup is free.',
  ],
  ['Can I upload my own artwork?', 'Yes. Product pages accept PDF, PNG, and JPG files, and the help pages explain bleed, safe margins, dielines, and proofing.'],
  ['How do I compare options before ordering?', 'Use the comparison pages, answer library, and product FAQs to review sizes, materials, and finishing choices before you place the order.'],
]
write(
  'nationwide-printing.html',
  simplePage({
    title: 'Nationwide Commercial Printing | Stevdan Prints',
    description:
      'Order cards, flyers, banners, and stickers online from Stevdan Prints. Jobs print in Hicksville, NY, and ship across the United States. Pickup is free.',
    path: '/nationwide-printing.html',
    h1: 'Print online and ship nationwide',
    kicker: 'United States',
    schemas: [faqSchema(nationwideFaqs), orgSchema(), storeSchema()],
    body: `<p class="lede">Order cards, flyers, banners, and stickers from anywhere in the United States. The job is printed in Hicksville, New York, and shipped to your address. Pickup at the shop is free.</p>
<dl class="specs">
  <div><dt>What we print</dt><dd>Business cards, postcards, flyers, brochures, booklets, stickers, labels, posters, banners, letterhead, and envelopes.</dd></div>
  <div><dt>How orders work</dt><dd>Choose a product, upload artwork, set the options for that page, and complete the order with shipping to a U.S. address.</dd></div>
  <div><dt>Shipping</dt><dd>Ground shipping is $8.95 nationwide and free when the print total reaches $75. Faster shipping is $18.95. Pickup in Hicksville is free.</dd></div>
</dl>
<h2>How a nationwide order works</h2>
<p>Choose a product, upload your file, and review the live price. The shop checks the file, prints the job in Hicksville, and ships it to a U.S. address. Pickup at the facility is free.</p>
<p>Shipping rates and pickup details are collected on the <a href="/nationwide-print-store.html">shipping and pickup</a> page if you want them in one place.</p>
<h2>Shop the nationwide catalog</h2>
<div class="text-links">
  <a href="/business-cards.html">Business cards</a>
  <a href="/postcards.html">Postcards</a>
  <a href="/flyers.html">Flyers</a>
  <a href="/digital/brochures.html">Brochures</a>
  <a href="/digital/catalogues.html">Booklets</a>
  <a href="/stickers.html">Stickers and labels</a>
  <a href="/posters.html">Posters</a>
  <a href="/banners.html">Banners</a>
  <a href="/stationery.html">Letterhead</a>
  <a href="/digital/envelopes.html">Envelopes</a>
  <a href="/shop.html">Full store</a>
</div>
<h2>Help with an order</h2>
<div class="text-links">
  <a href="/shipping.html">Nationwide shipping</a>
  <a href="/operations.html">Capacity, QC, and turnaround</a>
  <a href="/wholesale.html">Business accounts</a>
  <a href="/how-it-works.html">How ordering works</a>
  <a href="/proofing.html">Proofing</a>
  <a href="/answers/index.html">Printing answers</a>
  <a href="/compare/index.html">Compare stocks and sizes</a>
  <a href="/education/index.html">Education library</a>
</div>
<h2>Major U.S. markets we ship to</h2>
<p>These market pages explain how nationwide ordering works for major cities. Every page ships from Hicksville. None of them are local storefronts.</p>
<div class="text-links">${usMarkets.map((market) => `<a href="/markets/${market.slug}.html">${esc(market.city)}, ${esc(market.region)}</a>`).join('')}<a href="/markets/index.html">All U.S. market pages</a></div>
${faqHtml(nationwideFaqs)}
<p><a class="button" href="/shop.html">Shop the nationwide store</a> <a class="button ghost" href="/nationwide-print-store.html">Shipping and pickup</a> <a class="button ghost" href="/wholesale.html">Business accounts</a></p>`,
  }),
)

write(
  'nationwide-print-store.html',
  simplePage({
    title: 'Shipping and Pickup | Stevdan Prints',
    description:
      'Stevdan Prints shipping and pickup details: ground rates, free ship at $75, free Hicksville pickup, and how to place an online print order.',
    path: '/nationwide-print-store.html',
    h1: 'Shipping and pickup',
    kicker: 'Hicksville print shop',
    schemas: [faqSchema(nationwideFaqs), orgSchema(), storeSchema()],
    body: `<p class="lede">Orders print in Hicksville and ship across the United States. Use this page for shipping rates, pickup, and how an online order moves.</p>
<dl class="specs">
  <div><dt>Ground shipping</dt><dd>$8.95 · free at $75 print total</dd></div>
  <div><dt>Faster shipping</dt><dd>$18.95</dd></div>
  <div><dt>Pickup</dt><dd>Free at 459 S Broadway, Hicksville, NY 11801</dd></div>
  <div><dt>Phone</dt><dd><a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a></dd></div>
</dl>
<h2>What you can order</h2>
<p>Live-priced commercial print: business cards, postcards, flyers, brochures, booklets, stickers, labels, posters, banners, letterhead, envelopes, window graphics, packaging, and custom scarves.</p>
<div class="text-links">
  <a href="/business-cards.html">Business cards</a>
  <a href="/flyers.html">Flyers</a>
  <a href="/digital/brochures.html">Brochures</a>
  <a href="/stickers.html">Stickers</a>
  <a href="/banners.html">Banners</a>
  <a href="/shop.html">Open the full store</a>
</div>
<h2>How to order</h2>
<ol class="steps">
  <li><strong>Open a product page</strong><span>Choose size, material, quantity, and production speed. The print price updates live.</span></li>
  <li><strong>Upload artwork</strong><span>PDF, PNG, or JPG. Free artwork check before press.</span></li>
  <li><strong>Ship nationwide</strong><span>Enter a U.S. address, or choose free Hicksville pickup.</span></li>
</ol>
${faqHtml(nationwideFaqs)}
<p><a class="button buy" href="/shop.html">Shop nationwide</a> <a class="button ghost" href="/nationwide-printing.html">Nationwide printing overview</a> <a class="button ghost" href="/call.html">Call the store</a></p>
<p><a href="/stevdan-prints-printing.html">Contact the shop</a> · <a href="/shipping.html">Shipping</a> · <a href="/policies.html">Proof and reprint policy</a> · <a href="/about.html">About</a></p>`,
  }),
)

const allFaqs = [
  ...homeFaqs(),
  ['Which file types can I upload?', 'PDF, PNG, and JPG. PDF is the best file for type and for a die line.'],
  ['What is bleed?', 'Bleed is extra artwork past the cut line, usually 0.125 in, so a short cut does not leave a white edge. Read the print-ready PDF guide.'],
  ['Can I order die-cut postcards?', 'Yes. Upload a PDF with a closed path named Cut, or describe the outline in the notes.'],
  ['Do you offer pickup?', 'Yes. Pickup is free at 459 S Broadway, Hicksville, NY 11801. Shipping covers the rest of the United States.'],
  ['How do I get a call back?', 'Open We’ll call you, leave your number, and Send opens an email to the facility. Or dial (646) 796-8947.'],
  ['Where are the long print guides?', 'The print blog and education library have 125 guides on paper, files, banners, packaging, and more.'],
]
write(
  'faq.html',
  simplePage({
    title: 'Custom Printing FAQ | Stevdan Prints',
    description:
      'Answers on uploading print files, bleed, postcard postage, U.S. shipping, and how a Stevdan Prints order ticket is saved.',
    path: '/faq.html',
    h1: 'Custom printing questions',
    kicker: 'FAQ',
    schemas: [faqSchema(allFaqs)],
    body: `<p class="lede">Short answers for files, shipping, pickup, and how an order ticket works. For deeper guides, open the print blog.</p>
${faqHtml(allFaqs)}
<p><a class="button" href="/guides/print-ready-pdf.html">Print-ready PDF guide</a> <a class="button ghost" href="/answers/index.html">More printing answers</a> <a class="button ghost" href="/call.html">We'll call you</a></p>`,
  }),
)

writeDigitalProducts()

write(
  'digital-print.html',
  simplePage({
    title: 'Marketing Materials and Stationery | Stevdan Prints',
    description:
      'Stevdan Prints prints marketing materials, labels, stickers, brochures, booklets, and business stationery. Send the artwork. We ship nationwide.',
    path: '/digital-print.html',
    h1: 'Digital print and stationery',
    kicker: 'Digital',
    body: digitalPageBody(),
  }),
)

write(
  'scarves.html',
  simplePage({
    title: scarfProduct.title,
    description: scarfProduct.description,
    path: '/scarves.html',
    robots: 'index, follow',
    h1: scarfProduct.h1,
    kicker: 'Scarves · Live pricing',
    image: `${SITE}/images/scarves/head-main.webp`,
    schemas: [
      faqSchema(scarfProduct.faqs),
      productSchema(scarfProduct, {
        path: '/scarves.html',
        description: scarfProduct.description,
        low: range(scarfProduct).low,
        high: range(scarfProduct).high,
      }),
    ],
    body: `<p class="lede">Stevdan Prints prints scarves for fashion labels, boutiques, events, and companies. Live pricing starts at $${money(range(scarfProduct).low)}. Choose a head scarf, neck scarf, or twill scarf, pick fabric and quantity, then upload artwork.</p>
<article class="product" style="--accent:${scarfProduct.color}" data-cms-product="scarves">
<div class="builder" ${digitalBuilderAttrs(scarfProduct).attr}>
  <div>
    ${scarfShots(['scarf-satin.webp'], 'Custom printed scarf by Stevdan Prints')}
    <div class="upload-panel">
      <label class="upload">
        <span>Upload a PDF, PNG, or JPG</span>
        <input id="file" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg">
      </label>
      <div id="file-check" class="file-check" aria-live="polite" hidden></div>
      <p id="file-note" class="note" aria-live="polite">Upload scarf artwork up to 40 MB.</p>
      <div id="preview"></div>
    </div>
  </div>
  ${digitalOrderForm(scarfProduct)}
</div>
<h2>Related products</h2>
${relatedProductCards('scarves', 6)}
${supportLinkBlock(scarfProduct)}
</article>
<h2 id="head">Head scarf</h2>
<p>A head scarf is worn over the head and shoulders. Set sizes are 90 by 90 cm square, 180 by 30 cm, 180 by 70 cm, and 190 by 65 cm. Any other size can be made. The square suits a folded head covering. The longer sizes drape over the shoulders. Modest fashion labels and boutiques order it when they need a printed headscarf in their own pattern.</p>
${scarfShots(['head-main.webp', 'head-chiffon.webp', 'head-viscose.webp', 'head-silk.webp', 'head-crepe.webp', 'head-georgette.webp'], 'Printed head scarf')}
<h2 id="neck">Neck scarf</h2>
<p>A neck scarf is smaller, tied at the collar or worn as a headband. Set sizes are 70 by 70 cm square, 95 by 5 cm, and 138 by 13 cm, or a custom size. The square suits a folded neck scarf. The slim sizes suit a necktie or headband. Fashion lines, uniforms, and gift sets order it.</p>
${scarfShots(['neck-silk.webp', 'neck-rayon.webp', 'neck-chiffon.webp', 'neck-georgette.webp', 'neck-crepe.webp'], 'Printed neck scarf')}
<h2 id="twill">Twill scarf</h2>
<p>A twill scarf is a long, narrow scarf tied on a handbag, wrist, ponytail, or shoe strap. Set sizes are 85 by 10 cm, 110 by 8 cm, and 160 by 8 cm, or a custom size. The 8 to 10 cm width is narrower than a head scarf or a neck scarf. It suits accessory ties and small printed gifts.</p>
${scarfShots(['twill-1.webp', 'twill-2.webp', 'twill-headband.webp', 'twill-wrist.webp', 'twill-ankle.webp', 'twill-tie.webp'], 'Printed twill scarf')}
<h2 id="personalized">Personalized scarf</h2>
<p>Send your own artwork instead of a set layout. Stevdan Prints can also help with the design. You choose the scarf type, fabric, size, and print placement. A logo can repeat across the scarf, sit in a border, or print once. We review the file before the run so placement and color are agreed.</p>
${scarfShots(['personalized.webp'], 'Personalized scarf printed with a customer design')}
<h2>Fabrics</h2>
<h3>Stretch crepe</h3>
<ul>
<li>Flexible, for stretch and comfort</li>
<li>Light, flowing, and soft, and still strong</li>
<li>Used for scarves and garments</li>
</ul>
${scarfShots(['fabric-crepe.webp'], 'Stretch crepe fabric')}
<h3>Silk sensation</h3>
<ul>
<li>Soft and smooth, with a sheen</li>
<li>Slightly translucent, with a slinky drape</li>
<li>A substitute for silk, not silk itself</li>
<li>Strong enough for everyday use</li>
</ul>
${scarfShots(['fabric-silk.webp'], 'Silk sensation fabric')}
<h3>Poly cotton</h3>
<ul>
<li>A blend of cotton and polyester</li>
<li>A natural look with a traditional texture</li>
<li>Sturdy and structured</li>
</ul>
${scarfShots(['fabric-polycotton.webp'], 'Poly cotton fabric')}
<h2>Packaging</h2>
<p>Six packing styles. Use them for gifts, retail, or event giveaways. Thread with tag suits stock that will be resold.</p>
<h3>Fully packed</h3>
${scarfShots(['pack-full-3.webp'], 'Fully packed scarf')}
<h3>Wrap around</h3>
${scarfShots(['pack-wrap-1.webp', 'pack-wrap-2.webp'], 'Wrap around scarf packaging')}
<h3>Packing box</h3>
${scarfShots(['pack-box-1.webp', 'pack-box-2.webp', 'pack-box-3.webp'], 'Scarf in a packing box')}
<h3>Top and bottom</h3>
${scarfShots(['pack-top-1.webp', 'pack-top-2.webp'], 'Top and bottom scarf packaging')}
<h3>Micro wrap around</h3>
${scarfShots(['pack-micro-1.webp', 'pack-micro-2.webp'], 'Micro wrap around scarf packaging')}
<h3>Thread with tag</h3>
${scarfShots(['pack-tag.webp'], 'Scarf finished with thread and a tag')}
<h2>How an order moves</h2>
<p>Choose size and fabric in the builder above, upload artwork, and add to cart. Stevdan Prints confirms the print method and packaging, then prints, packs, and ships nationwide.</p>
<p><a class="button" href="#builder">Build a scarf order</a> <a class="button ghost" href="/corporate.html">Business scarf programs</a></p>
<h2>Questions</h2>
${faqHtml([
  ['What is the difference between a head scarf, neck scarf, and twill scarf?', 'A head scarf is the largest and is worn over the head and shoulders. A neck scarf is smaller and is worn at the neck or as a headband. A twill scarf is a narrow band tied to a bag, wrist, or shoe. All three can be made in a custom size.'],
  ['What fabrics can scarves be printed on?', 'Stretch crepe, silk sensation, or poly cotton. Stretch crepe is flexible. Silk sensation is soft with a sheen and is a substitute for silk, not silk itself. Poly cotton is a sturdy cotton-polyester blend.'],
  ['Can I print my own design?', 'Yes. Send your logo, artwork, or pattern. Stevdan Prints reviews it before printing and you choose the scarf type, fabric, size, and where the print sits.'],
  ['What packaging is available?', 'Six styles: fully packed, wrap around, packing box, top and bottom, micro wrap around, and thread with tag.'],
  ['Do you ship scarves?', 'Yes. Stevdan Prints ships scarf orders nationwide in the United States.'],
])}`,
  }),
)

function shopCatalogSchema() {
  const items = [
    ...products.filter((product) => allowedRootProducts.has(product.slug)).map((product) => ({
      name: product.name,
      path: `/${product.slug}.html`,
    })),
    ...digitalItems()
      .filter((item) => !['business-cards', 'flyers'].includes(item.slug))
      .map((item) => ({ name: item.name, path: `/digital/${item.slug}.html` })),
    { name: scarfProduct.name, path: '/scarves.html' },
  ]
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${SITE}/shop.html#catalog`,
    name: 'Stevdan Prints nationwide print catalog',
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${SITE}${item.path}`,
      name: item.name,
    })),
  }
}

write(
  'shop.html',
  simplePage({
    title: 'Print Catalog with Live Prices | Stevdan Prints',
    description:
      'Shop business cards, flyers, stickers, and banners printed in Hicksville. Live prices, file upload, free pickup, and U.S. shipping.',
    path: '/shop.html',
    h1: 'Shop print products',
    kicker: 'Live print prices',
    articleClass: 'wrap sheet shop-page',
    schemas: [orgSchema(), storeSchema(), shopCatalogSchema()],
    body: `<div class="storefront-hero shop-intro">
  <p class="lede">Choose a product, see the print price, upload your file, and ship nationwide or pick up in Hicksville. Ground shipping is $8.95, free at $75.</p>
</div>
<div class="shop-layout">
<div class="shop-dock" aria-label="Store shortcuts">
  <p class="shop-rail-label">Shop by category</p>
  <div class="family-filters" role="group" aria-label="Filter by category">
    <button type="button" class="ready-filter" data-family-filter="all" aria-pressed="true">Every category</button>
    <button type="button" class="ready-filter" data-family-filter="cards" aria-pressed="false">Cards</button>
    <button type="button" class="ready-filter" data-family-filter="marketing" aria-pressed="false">Marketing</button>
    <button type="button" class="ready-filter" data-family-filter="signs" aria-pressed="false">Signs</button>
    <button type="button" class="ready-filter" data-family-filter="stickers" aria-pressed="false">Stickers</button>
    <button type="button" class="ready-filter" data-family-filter="stationery" aria-pressed="false">Stationery</button>
    <button type="button" class="ready-filter" data-family-filter="more" aria-pressed="false">More</button>
  </div>
</div>
<section id="by-product" class="shop-path-block" aria-labelledby="product-shop-heading">
  <div class="shop-section-head">
    <div>
      <h2 id="product-shop-heading">All products</h2>
      <p>Live print prices. Product photos are samples. Upload your file on the product page.</p>
    </div>
    <p class="shop-count" id="shop-count" aria-live="polite"></p>
  </div>
  <p class="search-empty" id="search-empty" hidden>No products match that search. Try <button type="button" data-clear-search>clearing the search</button>, or browse cards, flyers, banners, and stickers below.</p>
  <div class="store-grid">${storeCards()}${scarfCard()}${digitalItems()
    .filter((item) => !['business-cards', 'flyers'].includes(item.slug))
    .map((item) => {
      const { low } = range(item)
      const haystack = `${item.name} ${item.category} ${item.text} ${item.slug} ready-to-order priced`.toLowerCase()
      return `<a class="store-card" data-reveal="rise" href="/digital/${item.slug}.html" data-product-slug="${item.slug}" data-ready="ready" data-family="${/sticker|label/i.test(item.slug + item.category) ? 'stickers' : /letterhead|envelope|stationery/i.test(item.slug + item.category) ? 'stationery' : /brochure|catalogue|booklet|flyer/i.test(item.slug + item.category) ? 'marketing' : 'more'}" data-search="${esc(haystack)}">
        <span class="shot"><img src="/images/digital/${item.file}" alt="${esc(item.name)} product sample" loading="lazy"></span>
        <span class="info">
          <strong>${esc(item.name)}</strong>
          <span>${esc(item.category)}. ${esc(item.text)}</span>
          <em>From $${money(low)}</em>
          <span class="price-note">Live print price · ships or pickup</span>
          <span class="buy">Shop now</span>
        </span>
      </a>`
    })
    .join('')}</div>
</section>
</div>
<section id="by-goal" class="shop-path-block" aria-labelledby="goal-shop-heading">
  <h2 id="goal-shop-heading">Shop by goal</h2>
  <p>Need a job done fast? Start with the outcome, then open the matching products.</p>
  <div class="goal-grid">${shopGoals.map(goalTile).join('')}</div>
</section>
<section id="by-industry" class="shop-path-block" aria-labelledby="industry-shop-heading">
  <h2 id="industry-shop-heading">Shop by industry kit</h2>
  <p>Use a starter kit when you want a matching set instead of one product.</p>
  <div class="kit-grid">${industryKits.map(kitCard).join('')}</div>
</section>
<div class="storefront-help">
  <a href="/how-it-works.html">How ordering works</a>
  <a href="/shipping.html">Shipping</a>
  <a href="/proofing.html">Proofing</a>
  <a href="/compare/index.html">Compare options</a>
  <a href="/nationwide-printing.html">Nationwide printing</a>
  <a href="/nationwide-print-store.html">Shipping and pickup</a>
  <a href="/digital-print.html">Digital catalog</a>
  <a href="/wholesale.html">Business accounts</a>
  <a href="/kits/index.html">Starter kits</a>
  <a href="/markets/index.html">U.S. markets</a>
  <a href="/answers/index.html">Printing answers</a>
</div>`,
  }),
)

write(
  'design.html',
  simplePage({
    title: 'Design Help for Print Files | Stevdan Prints',
    description:
      'Get design help before a file goes on press. Stevdan Prints checks size, bleed, and type, then prints and ships the job anywhere in the United States.',
    path: '/design.html',
    h1: 'Get design help',
    kicker: 'Design services',
    body: `<p class="lede">Send a file that is not ready, or describe the piece you need. A person reviews size, bleed, and type before it is printed. This form opens an email to the facility. It does not charge a card.</p>
<p>Need a quick start instead? Open the <a href="/studio.html">browser design tool</a> on a product page, or upload a file for automatic artwork review.</p>
<form id="design-form" class="checkout">
  <label><span>Name</span><input name="name" autocomplete="name" required></label>
  <label><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
  <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel" required></label>
  <label><span>What should the piece do?</span><textarea name="note" rows="4" required></textarea></label>
  <button class="button" type="submit">Email design help</button>
</form>
<p>Or call <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a>.</p>`,
  }),
)

write(
  'studio.html',
  simplePage({
    title: 'Browser Print Design Tool | Stevdan Prints',
    description:
      'Design simple print layouts in your browser with trim, bleed, and safe guides. Apply the art on a Stevdan product page, then hold for a free PDF proof.',
    path: '/studio.html',
    h1: 'Browser design tool',
    kicker: 'Online layouts',
    body: `<p class="lede">Build a simple layout online with trim, bleed, and safe-area guides. This is not a full Adobe replacement — it is a fast way to start when you do not have a finished PDF yet.</p>
<ul class="steps">
  <li><strong>Open any product page</strong><span>Business cards, flyers, postcards, posters, stickers, banners, and more.</span></li>
  <li><strong>Expand Design in browser</strong><span>Add a headline, supporting line, colors, and an optional logo or photo.</span></li>
  <li><strong>Use this design</strong><span>The layout becomes the artwork for that cart line. You can still request a free PDF proof.</span></li>
</ul>
<p><a class="button buy" href="/business-cards.html">Start on business cards</a> <a class="button ghost" href="/shop.html">Browse products</a> <a class="button ghost" href="/design.html">Need human design help</a></p>`,
  }),
)

write(
  'proof-approval.html',
  simplePage({
    title: 'Approve a Free PDF Proof | Stevdan Prints',
    description:
      'Approve a held Stevdan Prints PDF proof or request a change before production starts. Free PDF proof hold is available on every product builder.',
    path: '/proof-approval.html',
    h1: 'Approve a free PDF proof',
    kicker: 'Proofing',
    body: `<p class="lede">When you choose free PDF proof on a product page, the job is held until you approve it or request a change. This page shows held proofs saved in this browser.</p>
<div id="proof-approval-root"></div>
<p class="note">No held proof yet? Open a product, choose <strong>Free PDF proof</strong>, place the order, then return here or to <a href="/order-status.html">order status</a>.</p>
<p><a class="button buy" href="/shop.html">Shop products</a> <a class="button ghost" href="/proofing.html">How proofing works</a></p>`,
  }),
)

write(
  'samples.html',
  simplePage({
    title: 'Material Samples for Print | Stevdan Prints',
    description:
      'Request paper, vinyl, and finish samples from Stevdan Prints before a large nationwide run. Compare stocks, then order online.',
    path: '/samples.html',
    h1: 'Material samples before you order',
    kicker: 'Samples',
    body: `<p class="lede">Feel the stock before a large nationwide order. Sample requests help you compare paper, vinyl, and finishes so the first full run matches what you expected.</p>
<div class="platform-rail shop-rail" aria-label="Sample ordering path">
  <div class="platform-rail-grid">
    <p><strong>Request the stocks</strong><span>Tell us which papers or vinyls you want to feel.</span></p>
    <p><strong>Compare finishes</strong><span>Matte, gloss, thick card, and banner stocks.</span></p>
    <p><strong>Then order online</strong><span>Use live pricing on the product pages.</span></p>
    <p><strong>Reorder later</strong><span>Keep the approved file for matching reprints.</span></p>
  </div>
</div>
<h2>Popular sample requests</h2>
<ul class="steps">
  <li><strong>Business card stocks</strong><span>16 pt matte, 16 pt gloss, 32 pt thick, and spot UV examples.</span></li>
  <li><strong>Marketing papers</strong><span>Flyer and postcard stocks before a campaign run.</span></li>
  <li><strong>Sticker and label materials</strong><span>White vinyl, clear vinyl, and paper label options.</span></li>
  <li><strong>Banner vinyl</strong><span>13 oz vinyl feel before a large outdoor or event order.</span></li>
</ul>
<form id="sample-form" class="checkout">
  <label><span>Name</span><input name="name" autocomplete="name" required></label>
  <label><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
  <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel" required></label>
  <label><span>What should we send?</span><textarea name="note" rows="4" required placeholder="16 pt matte and gloss cards, 13 oz banner vinyl, clear sticker stock"></textarea></label>
  <button class="button" type="submit">Email a sample request</button>
</form>
<p>After samples, open the <a href="/shop.html">nationwide print store</a>, or jump to <a href="/business-cards.html">business cards</a>, <a href="/flyers.html">flyers</a>, <a href="/stickers.html">stickers</a>, or <a href="/banners.html">banners</a>. For matching reprints later, read <a href="/answers/how-to-reorder-the-same-print-job.html">how to reorder the same print job</a>.</p>`,
  }),
)

const googleClientId = process.env.GOOGLE_CLIENT_ID || ''
write(
  'account.html',
  shell(
    {
      title: 'Create an Account | Stevdan Prints',
      description:
        'Create a Stevdan Prints account and sign in. Cloud accounts sync orders across devices when KV is connected; this browser keeps a backup.',
      path: '/account.html',
      robots: 'noindex, follow',
    },
    `<section class="login-stage" id="account-gate">
  <div class="login-visual" aria-hidden="true">
    <img src="/images/digital/business-cards.webp" alt="">
    <img src="/images/digital/brochures.webp" alt="">
    <img src="/images/digital/flyers.webp" alt="">
    <img src="/images/digital/sticker-diecut.webp" alt="">
  </div>
  <div class="login-panel">
    <form id="account-form" class="login-card" data-mode="signin">
      <p class="kicker">Stevdan Prints</p>
      <h1 id="account-title">Sign in</h1>
      <p class="lede" id="account-lede">Upload the artwork, see it, then check out.</p>
      <div id="google-button" data-client-id="${esc(googleClientId)}" ${googleClientId ? '' : 'hidden'}></div>
      ${
        googleClientId
          ? `<button class="google-btn" id="google-fallback" type="button" hidden>
        <svg viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.6 9.2c0-.6-.1-1.2-.2-1.8H9v3.4h4.8c-.2 1.1-.8 2-1.8 2.7v2.2h2.9c1.7-1.6 2.7-3.9 2.7-6.5z"/><path fill="#34A853" d="M9 18c2.4 0 4.5-.8 6-2.2l-2.9-2.2c-.8.6-1.9.9-3.1.9-2.4 0-4.4-1.6-5.1-3.8H.9v2.3C2.4 16 5.5 18 9 18z"/><path fill="#FBBC05" d="M3.9 10.7c-.2-.6-.3-1.2-.3-1.7s.1-1.2.3-1.7V5H.9C.3 6.2 0 7.6 0 9s.3 2.8.9 4l3-2.3z"/><path fill="#EA4335" d="M9 3.6c1.3 0 2.5.5 3.4 1.3l2.6-2.6C13.5.9 11.4 0 9 0 5.5 0 2.4 2 1 5l3 2.3C4.6 5.2 6.6 3.6 9 3.6z"/></svg>
        Continue with Google
      </button>
      <p class="login-or">or use email</p>`
          : `<p class="login-or">Sign in with email on this browser</p>`
      }
      <label class="name-field" hidden><span>Name</span><input name="name" autocomplete="name"></label>
      <label><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
      <label><span>Password</span><input name="password" type="password" autocomplete="current-password" minlength="8" required></label>
      <button class="button buy" id="account-submit" type="submit">Continue</button>
      <button class="text-btn" id="account-mode" type="button">Create an account</button>
      <p id="account-status" class="note" role="status"></p>
    </form>
  </div>
</section>
<script src="https://accounts.google.com/gsi/client" async></script>
<section class="wrap band" id="account-home" hidden>
  <p id="account-hello"></p>
  <p id="account-note" class="note" role="status"></p>
  <button class="button buy" id="sign-out" type="button" data-sign-out>Log out</button>
  <div id="saved-designs"></div>
  <div id="account-orders"></div>
</section>`,
  ),
)

write(
  'order-status.html',
  simplePage({
    title: 'Print Order Status | Stevdan Prints',
    description:
      'Check a Stevdan Prints print order from this browser or the cloud order API. Proof, press, and ship updates appear when the facility confirms them.',
    path: '/order-status.html',
    robots: 'noindex, follow',
    h1: 'Order status',
    kicker: 'Orders',
    body: `<p class="lede">Orders save to the cloud API at checkout, with a browser backup. Enter the order email below to load tickets on another phone when KV storage is connected.</p>
<div id="status-root"></div>`,
  }),
)

write(
  'reviews.html',
  simplePage({
    title: 'Customer Reviews | Stevdan Prints',
    description:
      'Read Stevdan Prints customer reviews on Google, see turnaround and proofing promises, and browse real facility project examples from the Hicksville press.',
    path: '/reviews.html',
    h1: 'Customer reviews',
    kicker: 'Customer reviews',
    body: `<p class="lede">Read customer reviews on the Google listing, and see the turnaround, proofing, and sample work behind an order.</p>
<div class="catalog-list">
  <div class="catalog-row"><strong>1–3 business days</strong><span>Most orders ship in this window. Rush options are on every product page.</span><em>Turnaround</em></div>
  <div class="catalog-row"><strong>Free PDF proof</strong><span>Hold for a proof before press, plus a free artwork check on every file.</span><em>Proofing</em></div>
  <div class="catalog-row"><strong>Google reviews</strong><span>Read every review on the live Google Business Profile for Stevdan Prints in Hicksville.</span><em>Reviews</em></div>
</div>
<p>This page does not copy review text onto the site. Open the live listing to read reviews in Google’s own interface. Ratings and counts change as new reviews arrive.</p>
<p>The shop is Stevdan Prints, Inc., 459 S Broadway, Hicksville, NY 11801. Call <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a>. Pickup is free at that address when the facility marks the job ready. Other orders ship in the United States. Ground shipping is $8.95 and free at a $75 print total.</p>
<p>If you ordered and want to leave a review, use the Google listing for this Hicksville shop. A review helps the next buyer see the real facility, the proof process, and how the job arrived.</p>
<p class="actions"><a class="button buy" href="${SHOP.maps}" rel="noopener">Open the Google listing</a> <a class="button ghost" href="${SHOP.maps}" rel="noopener">Leave a Google review</a></p>
<h2>Real work, not stock stories</h2>
<p>Browse labeled facility examples and completed project pages. Named customer stories publish only with written permission. Sample photos show print from the Hicksville shop. They are not paid testimonials.</p>
<p><a class="button" href="/cases/index.html">View project examples</a> <a class="button ghost" href="/samples.html">Request samples</a> <a class="button ghost" href="/operations.html">Turnaround standards</a></p>
<p><a href="/proofing.html">Proofing options</a> · <a href="/policies.html">Proof and reprint policy</a> · <a href="/shop.html">Shop products</a></p>`,
  }),
)

write(
  'seo-ops.html',
  simplePage({
    title: 'SEO Ops Checklist | Stevdan Prints',
    description:
      'Stevdan Prints checklist for brand-name SEO, Google Business Profile, citations, Merchant feeds, reviews, and case studies before organic growth.',
    path: '/seo-ops.html',
    robots: 'noindex, follow',
    h1: 'SEO ops checklist',
    kicker: 'Organic growth',
    body: `<p class="lede">The website already has product, education, and market pages. Organic growth now depends on consistent public identity, review velocity, real customer proof, and citations — not more generic SEO pages.</p>
<div class="home-trust-strip">
  <a class="home-trust-score" href="/reviews.html"><strong>${esc(SHOP.googleRating)}</strong><span>Current Google aggregate from ${esc(String(SHOP.googleReviewCount))} reviews</span></a>
  <a class="button ghost" href="${SHOP.maps}" rel="noopener">Open Google listing</a>
</div>

<h2 id="nap">1. Canonical NAP (use everywhere)</h2>
<dl class="specs">
  <div><dt>Legal name</dt><dd>${esc(SHOP.legalName)}</dd></div>
  <div><dt>Brand name</dt><dd>${esc(SITE_NAME)}</dd></div>
  <div><dt>Address</dt><dd>${esc(SHOP.street)}, ${esc(SHOP.city)}, ${esc(SHOP.region)} ${esc(SHOP.postal)}</dd></div>
  <div><dt>Phone</dt><dd><a href="tel:${SHOP.phoneTel}">${esc(SHOP.phoneDisplay)}</a></dd></div>
  <div><dt>Email</dt><dd><a href="mailto:${EMAIL}">${esc(EMAIL)}</a></dd></div>
  <div><dt>Website</dt><dd><a href="${SITE}">${esc(SITE.replace('https://', ''))}</a></dd></div>
  <div><dt>Instagram</dt><dd><a href="${SHOP.instagram}" rel="noopener">${esc(SHOP.instagramHandle)}</a></dd></div>
  <div><dt>Promise line</dt><dd>Professional business printing, made simple. Printed in New York. Shipped nationwide.</dd></div>
</dl>
<p>If any directory still shows a different phone, address, or website domain, correct it to this block. Conflicting NAP is currently a bigger ranking risk than missing content.</p>

<h2 id="gbp">2. Google Business Profile checklist</h2>
<ol class="steps">
  <li><strong>Claim and verify</strong><span>Confirm the live listing matches the NAP above and points to ${esc(SITE.replace('https://', ''))}.</span></li>
  <li><strong>Primary category</strong><span>Commercial printer / Print shop. Add secondary categories only when accurate.</span></li>
  <li><strong>Products</strong><span>List reorder products: business cards, flyers, brochures, banners, stickers, postcards, menus, packaging inserts.</span></li>
  <li><strong>Photos</strong><span>Facility, press, finishing, pickup counter, and finished product samples — no stock people shots.</span></li>
  <li><strong>Weekly posts</strong><span>One post per week: finished work, turnaround tip, sample kit, or a turnaround tip.</span></li>
  <li><strong>Q&amp;A</strong><span>Seed real answers for shipping, pickup, proofing, and file types. Reply to every new question.</span></li>
  <li><strong>Review replies</strong><span>Reply to every Google review within two business days.</span></li>
</ol>

<h2 id="citations">3. Citation cleanup list</h2>
<p>Update each listing to the canonical NAP. Prefer removal or correction over leaving duplicates.</p>
<ul class="steps">
  <li><strong>Google Business Profile</strong><span>Primary local ranking surface.</span></li>
  <li><strong>Apple Maps / Bing Places</strong><span>Match name, address, phone, website.</span></li>
  <li><strong>Yelp</strong><span>Same NAP; remove old phone numbers.</span></li>
  <li><strong>Facebook + Instagram</strong><span>Bio must say nationwide printing from Hicksville, not only NYC.</span></li>
  <li><strong>LinkedIn Company</strong><span>Business-buyer facing; same website and phone.</span></li>
  <li><strong>BBB / Chamber / Long Island directories</strong><span>Only claim real memberships; keep NAP identical.</span></li>
  <li><strong>Data aggregators</strong><span>Correct stale records that still show old phones or domains.</span></li>
</ul>
<form id="citation-form" class="checkout">
  <h3>Log a citation fix</h3>
  <label><span>Directory / site</span><input name="directory" required placeholder="e.g. Yelp, Apple Maps, old domain listing"></label>
  <label><span>What was wrong</span><textarea name="issue" rows="3" required placeholder="Wrong phone, old website, duplicate listing..."></textarea></label>
  <label><span>Status</span>
    <select name="status" required>
      <option value="">Select</option>
      <option>Needs update</option>
      <option>Update submitted</option>
      <option>Verified correct</option>
      <option>Duplicate to remove</option>
    </select>
  </label>
  <label><span>Your name</span><input name="name" autocomplete="name" required></label>
  <button class="button" type="submit">Email citation note</button>
</form>

<h2 id="reviews">4. Review ask after every completed job</h2>
<p>Target: grow from ${esc(String(SHOP.googleReviewCount))} reviews toward 50–100+ before expecting strong commercial-print organic visibility.</p>
<ol class="steps">
  <li><strong>Close the job</strong><span>Confirm delivery or Hicksville pickup and customer satisfaction.</span></li>
  <li><strong>Send the ask same day</strong><span>Email or text with the Google review link. Do not offer payment for reviews.</span></li>
  <li><strong>One reminder</strong><span>If no review in 7 days, send one polite follow-up, then stop.</span></li>
  <li><strong>Track</strong><span>Log reviews per 100 completed jobs on a simple sheet.</span></li>
</ol>
<form id="review-ask-form" class="checkout">
  <h3>Send a review request email</h3>
  <label><span>Customer name</span><input name="customer" autocomplete="name" required></label>
  <label><span>Customer email</span><input name="email" type="email" autocomplete="email" required></label>
  <label><span>Order / job</span><input name="job" required placeholder="Order number or product"></label>
  <label><span>Message</span><textarea name="note" rows="5" required>Hi — thanks for printing with Stevdan Prints. If the job landed well, would you leave a short Google review? It helps other businesses find a reliable New York printer that ships nationwide.

${SHOP.maps}

Thank you,
Stevdan Prints
${SHOP.phoneDisplay}</textarea></label>
  <button class="button" type="submit">Open review request email</button>
</form>
<p class="band-foot">Direct review link: <a href="${SHOP.maps}" rel="noopener">${esc(SHOP.maps)}</a></p>

<h2 id="cases">5. Customer stories and facility examples</h2>
<ol class="steps">
  <li><strong>Ask top recurring customers</strong><span>Need company name, city/state, products, quantity, turnaround, and photo permission.</span></li>
  <li><strong>Collect written approval</strong><span>Use the on-site permission form. Do not invent stories.</span></li>
  <li><strong>Publish 5 first</strong><span>Goal before launch: at least five named case studies across different states or industries.</span></li>
  <li><strong>Reuse for GBP and LinkedIn</strong><span>Each published case becomes a post and a local-proof asset for market pages.</span></li>
</ol>
<p><a class="button" href="/cases/index.html#permission">Open case-study permission form</a> <a class="button ghost" href="/cases/index.html">Facility examples</a> <a class="button ghost" href="/photo-brief.html">Photo brief</a></p>

<h2 id="metrics">6. Weekly metrics to watch</h2>
<ul class="steps">
  <li><strong>Google reviews</strong><span>New reviews this week and reply rate.</span></li>
  <li><strong>GBP</strong><span>Calls, direction requests, website clicks, photo views.</span></li>
  <li><strong>Search Console</strong><span>Queries with impressions but weak CTR — fix titles/meta first, do not mass-create pages.</span></li>
  <li><strong>Leads</strong><span>Sample requests, wholesale forms, and first orders from organic landing pages.</span></li>
  <li><strong>Citations</strong><span>Number of listings still mismatched vs NAP above.</span></li>
</ul>
<h2 id="gsc">7. Current Search Console baseline (Dec 7, 2026)</h2>
<p>Last 3 months on stevdanprints.com: <strong>6 clicks</strong>, <strong>992 impressions</strong>, <strong>0.6% CTR</strong>, average position <strong>50.7</strong>. Almost all impressions arrived in the last ~10 days — Google is discovering the site; it is not yet ranking or converting.</p>
<ol class="steps">
  <li><strong>Open Queries</strong><span>Sort by impressions. Fix titles and descriptions for high-impression / low-CTR terms first.</span></li>
  <li><strong>Open Pages</strong><span>Find which URLs get impressions. Strengthen those pages; do not create hundreds of new ones yet.</span></li>
  <li><strong>Brand vs non-brand</strong><span>If most queries are branded, push GBP, reviews, and citations. If product queries appear at position 40–60, improve those product pages and earn links.</span></li>
  <li><strong>Near-term targets</strong><span>Raise CTR above 2% on top impression queries, move average position under 30 on core product terms, and grow review count in parallel.</span></li>
</ol>
<h2 id="ranking">7b. Ranking boost playbook (from this GSC snapshot)</h2>
<p>Position ~50 with sub-1% CTR means two jobs: win the click when shown, then earn links/reviews so Google trusts the page enough to move it up.</p>
<ol class="steps">
  <li><strong>CTR titles on money pages</strong><span>Product titles now lead with the product + “Online / Live Prices,” and metas lead with free shipping at $75. Re-check Queries weekly; rewrite only pages with impressions and &lt;2% CTR.</span></li>
  <li><strong>Keep place pages honest</strong><span>Long Island towns and New York City neighborhoods have pages so a local search can land on the right place. Each page must say the only facility is Hicksville. Product pages still carry the buying queries: <a href="/shop.html">shop</a>, <a href="/business-cards.html">business cards</a>, <a href="/flyers.html">flyers</a>, <a href="/banners.html">banners</a>, <a href="/stickers.html">stickers</a>.</span></li>
  <li><strong>Index + Shopping</strong><span>In GSC: confirm Sitemap is “Success,” fix any “Crawled – currently not indexed,” and open Shopping → Product snippets / Merchant opportunities after the feed is fetching.</span></li>
  <li><strong>Reviews to 50+</strong><span>From ${esc(String(SHOP.googleReviewCount))} reviews toward 50–100. Review velocity moves local and brand queries faster than another education article.</span></li>
  <li><strong>One external mention per week</strong><span>Chamber, supplier, partner, or customer LinkedIn post naming Stevdan Prints + stevdanprints.com with the canonical NAP.</span></li>
  <li><strong>Measure in 14 days</strong><span>Same GSC window: CTR on top 10 impression queries, clicks on product URLs, and average position on those queries — not sitewide vanity averages alone.</span></li>
</ol>
<p><a class="button buy" href="/shop.html">Open store</a> <a class="button ghost" href="/business-cards.html">Business cards</a> <a class="button ghost" href="/seo-ops.html#reviews">Review ask</a></p>
<h2 id="brand">8. Brand name SEO — get found when people search “Stevdan”</h2>
<p>Organic product pages alone will not fix brand-name search. Google needs one clear entity: the same name, phone, website, and address everywhere.</p>
<ol class="steps">
  <li><strong>Hicksville shop page</strong><span>Share <a href="/stevdan-prints-printing.html">/stevdan-prints-printing.html</a> when someone needs the facility address, phone, pickup, or rush contact path.</span></li>
  <li><strong>Correct the phone</strong><span>Public phone is <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a> only. Reject directories still showing (917) 669-6481 or other numbers.</span></li>
  <li><strong>Correct the spelling</strong><span>Spelling is Stevdan (not Stevedan). Ask directories to fix misspellings.</span></li>
  <li><strong>Correct the website</strong><span>Site is stevdanprints.com. Retire or redirect old domains such as stevdangraphics.com when you control them.</span></li>
  <li><strong>Google Business Profile</strong><span>Primary name “Stevdan Prints.” Website field = stevdanprints.com. Phone = ${SHOP.phoneDisplay}. Categories include Print shop / Commercial printer.</span></li>
  <li><strong>Ask for branded reviews and mentions</strong><span>Customers should write “Stevdan Prints” in Google reviews and on LinkedIn/Facebook posts so the name attaches to printing.</span></li>
</ol>
<p><a class="button buy" href="/stevdan-prints-printing.html">Open Hicksville page</a> <a class="button ghost" href="${SHOP.maps}" rel="noopener">Google listing</a> <a class="button ghost" href="/about.html">About page</a></p>

<h2 id="merchant">9. Google Merchant Center product feed</h2>
<p>Every live-priced product is exported for Merchant Center submission. Custom print items use <code>identifier_exists=no</code>, condition <code>new</code>, availability <code>in_stock</code>, brand Stevdan Prints, and U.S. ground/faster shipping.</p>
<ol class="steps">
  <li><strong>Feed URL</strong><span>Primary: <a href="/merchant-feed.xml">/merchant-feed.xml</a>. Tab backup: <a href="/merchant-feed.tsv">/merchant-feed.tsv</a>. Feed includes ground, faster, free-ground-at-$75 labels, and additional product images.</span></li>
  <li><strong>Fetch schedule</strong><span>In Merchant Center → Products → Feeds, add a scheduled fetch of the XML URL daily after deploys.</span></li>
  <li><strong>Shipping rules</strong><span>Match site policy: ground $8.95, free at $75 print total, faster $18.95, Hicksville pickup free. Also set the $75 free-ground threshold in Merchant Center shipping settings (feed labels alone are not enough).</span></li>
  <li><strong>Duplicate control</strong><span>Digital flyers canonicalize to <a href="/flyers.html">/flyers.html</a>. Digital letterheads canonicalize to <a href="/stationery.html">/stationery.html</a>. Only one SKU per product is submitted.</span></li>
  <li><strong>On-page SEO</strong><span>Each product page has Product schema (sku/mpn, InStock, NewCondition, shippingDetails, gallery images), category breadcrumbs, related products, guides, and answers links. Returns follow the reprint policy on <a href="/policies.html">/policies.html</a> (no standard returns).</span></li>
  <li><strong>Store and help links</strong><span>Keep equity flowing through <a href="/shop.html">shop</a>, <a href="/digital-print.html">digital catalog</a>, <a href="/nationwide-printing.html">nationwide printing</a>, <a href="/nationwide-print-store.html">shipping and pickup</a>, <a href="/markets/index.html">U.S. markets</a>, <a href="/kits/index.html">kits</a>, <a href="/wholesale.html">wholesale</a>, and industry pages.</span></li>
</ol>
<p><a class="button buy" href="/merchant-feed.xml">Open merchant feed</a> <a class="button ghost" href="/shop.html">Shop all products</a> <a class="button ghost" href="/wholesale.html">Business accounts</a></p>

<h2 id="ai">10. Store summary files</h2>
<p>Keep the short store summary and shipping pages accurate so assistants and directories repeat the same phone, address, and product list.</p>
<ol class="steps">
  <li><strong>Shipping and pickup page</strong><span>Keep <a href="/nationwide-print-store.html">/nationwide-print-store.html</a> and <a href="/nationwide-printing.html">/nationwide-printing.html</a> aligned with live rates and pickup rules.</span></li>
  <li><strong>llms.txt</strong><span>Keep <a href="/llms.txt">/llms.txt</a> accurate: name, phone, facility, shipping, product list, and deep links.</span></li>
  <li><strong>Public crawlers</strong><span>robots.txt allows major search and assistant crawlers under the same public rules as Googlebot. Private carts/admin stay disallowed.</span></li>
  <li><strong>Schema</strong><span>Organization is typed as PrintShop + OnlineStore. Shop and nationwide pages publish a Store entity. Product offers include shipping and return policy.</span></li>
  <li><strong>Merchant + GBP</strong><span>Keep Merchant Center feed fetch live and Google Business categories/products current.</span></li>
  <li><strong>Off-site mentions</strong><span>Ask partners and customers to name “Stevdan Prints” with stevdanprints.com and the same phone and address every time.</span></li>
</ol>
<p><a class="button buy" href="/nationwide-print-store.html">Open shipping and pickup</a> <a class="button ghost" href="/llms.txt">Open llms.txt</a> <a class="button ghost" href="/shop.html">Open the store</a></p>
<p><a class="button buy" href="/launch.html">Turnaround & ordering</a> <a class="button ghost" href="/reviews.html">Reviews page</a> <a class="button ghost" href="/operations.html">Operations</a></p>`,
  }),
)

write(
  'photo-brief.html',
  simplePage({
    title: 'Photography Brief for Print Assets | Stevdan Prints',
    description:
      'Shot list for facility, product, staff, finishing, packaging, and pickup photography. A brief for building the Stevdan Prints asset library — not fake photos.',
    path: '/photo-brief.html',
    robots: 'noindex, follow',
    h1: 'Photography brief',
    kicker: 'Asset library',
    body: `<p class="lede">This page is a production brief for real photography. It is not a gallery of invented customer jobs. Use it when shooting the facility and finished product library.</p>
<h2>Facility</h2>
<ol class="steps">
  <li><strong>Press floor overview</strong><span>Wide shot of digital and large-format areas with clean aisles.</span></li>
  <li><strong>Canon Colorado and Versant</strong><span>Close work on each press with a readable job on the bed or console.</span></li>
  <li><strong>Cutting and finishing</strong><span>Summa or table work with cut paths and stacked sheets in frame.</span></li>
</ol>
<h2>Product</h2>
<ol class="steps">
  <li><strong>Hero product on white</strong><span>Cards, menus, stickers, banners, and packaging as product samples — labeled as samples on the site.</span></li>
  <li><strong>Detail crops</strong><span>Corners, spot UV, kiss-cut edges, grommets, and fold scores.</span></li>
  <li><strong>Scale reference</strong><span>A hand or ruler when size is hard to read from a flat shot.</span></li>
</ol>
<h2>Staff</h2>
<ol class="steps">
  <li><strong>Prepress review</strong><span>A person checking a PDF or printed proof at a desk.</span></li>
  <li><strong>Press operator</strong><span>Loading media or inspecting a sheet without staging fake customers.</span></li>
</ol>
<h2>Finishing</h2>
<ol class="steps">
  <li><strong>Fold, stitch, laminate</strong><span>Hands on finishing gear with the piece clearly identifiable.</span></li>
  <li><strong>Quality check</strong><span>Color and registration check under even light.</span></li>
</ol>
<h2>Packaging</h2>
<ol class="steps">
  <li><strong>Banded stacks</strong><span>Finished cards or flyers ready for the box.</span></li>
  <li><strong>Labeled cartons</strong><span>Outbound boxes with job labels visible, no invented brand names.</span></li>
</ol>
<h2>Pickup</h2>
<ol class="steps">
  <li><strong>Hicksville counter</strong><span>Pickup desk and ready shelf at 459 S Broadway.</span></li>
  <li><strong>Will-call handoff</strong><span>Bagaged order leaving the counter — still a facility shot, not a staged customer testimonial.</span></li>
</ol>
<p class="kit-disclaimer">Until new photos are shot and approved, the site keeps using labeled product samples and facility examples. Do not publish fake customer portraits or invented job photos.</p>
<p class="actions"><a class="button buy" href="/cases/index.html">Facility work examples</a> <a class="button ghost" href="/samples.html">Request material samples</a></p>`,
  }),
)

write(
  'launch.html',
  simplePage({
    title: 'Print Turnaround & Online Ordering | Stevdan Prints',
    description:
      'Order print online from Stevdan Prints today. Most orders ship in 1–3 business days. Rush options available. Pay cash on delivery or at pickup.',
    path: '/launch.html',
    robots: 'index, follow',
    h1: 'Order online now — most jobs ship in 1–3 days',
    kicker: 'Turnaround',
    body: `<p class="lede">Professional business printing, made simple. Printed in New York. Shipped nationwide. <strong>Most orders ship in 1–3 business days. Rush options available.</strong></p>
<figure class="launch-slide">
  <img src="/images/digital/business-cards.webp" alt="Stevdan Prints product samples ready to ship nationwide" width="1600" height="900" loading="eager">
</figure>
<h2>Four ways to start</h2>
<ol class="steps">
  <li><strong>Shop Products</strong><span>Browse live-priced cards, flyers, banners, stickers, and more. <a href="/shop.html">Open the store</a>.</span></li>
  <li><strong>Design It Online</strong><span>Build simple layouts in the browser with trim and bleed guides. <a href="/studio.html">Open the design tool</a>.</span></li>
  <li><strong>Upload a File</strong><span>Send a PDF, PNG, or JPG on any product page. <a href="/business-cards.html">Start with business cards</a> or <a href="/shop.html">pick another product</a>.</span></li>
  <li><strong>Get Design Help</strong><span>Ask a person to review layout before press. <a href="/design.html">Request design help</a>.</span></li>
</ol>
<h2>Payment that feels normal</h2>
<ol class="steps">
  <li><strong>Cash on delivery</strong><span>Pay when the shipped order arrives.</span></li>
  <li><strong>Cash at pickup</strong><span>Pay when you collect the job at 459 S Broadway, Hicksville.</span></li>
  <li><strong>Need help first</strong><span>Call (646) 796-8947 or leave a number and the shop will call you back.</span></li>
</ol>
<h2>Proofing and quality</h2>
<ol class="steps">
  <li><strong>Free artwork check</strong><span>Size, bleed, and cut paths reviewed before press.</span></li>
  <li><strong>Free PDF proof hold</strong><span>Hold the job for a proof file when you want to confirm the run. <a href="/proofing.html">Proofing options</a>.</span></li>
  <li><strong>Real project examples</strong><span>Browse labeled facility work. <a href="/cases/index.html">View examples</a>.</span></li>
</ol>
<p><a class="button buy" href="/shop.html">Shop products</a> <a class="button ghost" href="/operations.html">Turnaround standards</a> <a class="button ghost" href="/">Back to home</a></p>`,
  }),
)

write(
  'platform.html',
  simplePage({
    title: 'Cloud Print Backend Status | Stevdan Prints',
    description:
      'Stevdan Prints cloud order backend status: database, file storage, proof workflow, accounts, and monitoring readiness before national advertising.',
    path: '/platform.html',
    robots: 'noindex, follow',
    h1: 'Cloud backend status',
    kicker: 'National readiness',
    body: `<p class="lede">Stevdan keeps a fast Vite/Vercel storefront and adds a real order API so tickets are not trapped in one browser. Connect KV, Blob, and email before national ads.</p>
<div id="platform-health" class="file-check"><p class="file-check-title">Checking /api/health…</p></div>
<ul class="steps">
  <li><strong>Orders API</strong><span><code>POST /api/orders</code> creates a cloud ticket with access token and status history.</span></li>
  <li><strong>Accounts API</strong><span><code>POST /api/accounts</code> registers or signs in and returns cloud orders for that email.</span></li>
  <li><strong>Files API</strong><span><code>POST /api/files</code> stores artwork previews in Vercel Blob when connected.</span></li>
  <li><strong>Proof + status</strong><span><code>POST /api/proof</code> and admin/status updates keep the same cloud record.</span></li>
  <li><strong>Health</strong><span><code>GET /api/health</code> confirms the API is up. Detailed KV/Blob/Stripe checks stay behind admin sign-in.</span></li>
</ul>
<p><a class="button buy" href="/admin.html">Open admin dashboard</a> <a class="button ghost" href="/ops.html">Simple ops form</a> <a class="button ghost" href="/order-status.html">Order status</a></p>
<script>
(() => {
  const root = document.querySelector('#platform-health')
  if (!root) return
  fetch('/api/health')
    .then((res) => res.json())
    .then((data) => {
      const row = (label, ok, detail) =>
        '<li data-state="' + (ok ? 'pass' : 'warn') + '"><strong>' + label + '</strong><span>' + detail + '</span></li>'
      const checks = data.checks || null
      root.innerHTML =
        '<p class="file-check-title">Live health</p><ul>' +
        row('API', data.ok, data.ok ? 'Responding' : 'Down') +
        row('Store mode', data.mode === 'cloud', data.mode || 'unknown') +
        (checks
          ? row('KV database', checks.kv, checks.kv ? 'Connected' : 'Set KV_REST_API_URL + token') +
            row('Blob files', checks.blob, checks.blob ? 'Connected' : 'Set BLOB_READ_WRITE_TOKEN') +
            row('Email', checks.email, checks.email ? 'Resend connected' : 'Set RESEND_API_KEY') +
            row('Admin login', checks.adminLogin, checks.adminLogin ? 'ADMIN_USERNAME + ADMIN_PASSWORD set' : 'Set ADMIN_USERNAME + ADMIN_PASSWORD') +
            row('Stripe', checks.stripe, checks.stripe ? 'Connected' : 'Optional until card checkout goes live')
          : row('Integration details', false, 'Sign in at /admin.html to see KV, Blob, Stripe, and email wiring')) +
        '</ul><p class="note">' + (data.reason || '') + '</p>'
    })
    .catch(() => {
      root.innerHTML = '<p>Health endpoint unreachable in this environment.</p>'
    })
})()
</script>`,
  }),
)

write(
  'ops.html',
  simplePage({
    title: 'Facility Ops Console | Stevdan Prints',
    description:
      'Facility ops console for Stevdan Prints staff to update proof, printing, and shipped status on cloud print orders for nationwide online orders.',
    path: '/ops.html',
    bodyClass: 'ops-page',
    robots: 'noindex, follow',
    h1: 'Facility ops console',
    kicker: 'Staff only',
    body: `<p class="lede">Quick status form for one order. Prefer the <a href="/admin.html">admin dashboard</a> with username/password. This page still accepts an optional <code>STAFF_API_KEY</code> for simple API updates — do not publish that key.</p>
<form id="ops-form" class="checkout">
  <label><span>Staff key</span><input name="staffKey" type="password" autocomplete="off" required></label>
  <label><span>Order id</span><input name="orderId" required placeholder="SD-123456"></label>
  <label><span>Proof status</span><select name="proof">
    <option value="">Leave unchanged</option>
    <option>waiting</option>
    <option>hold</option>
    <option>approved</option>
    <option>change</option>
    <option>page-check</option>
  </select></label>
  <label><span>Printing</span><select name="printing">
    <option value="">Leave unchanged</option>
    <option>waiting</option>
    <option>printing</option>
    <option>printed</option>
    <option>problem</option>
  </select></label>
  <label><span>Shipped</span><select name="shipped">
    <option value="">Leave unchanged</option>
    <option>waiting</option>
    <option>shipped</option>
    <option>picked-up</option>
  </select></label>
  <label><span>Tracking</span><input name="tracking" placeholder="Carrier tracking id"></label>
  <label><span>Note</span><textarea name="note" rows="3" maxlength="300"></textarea></label>
  <button class="button" type="submit">Update cloud order</button>
  <p id="ops-note" class="note" aria-live="polite"></p>
</form>
<pre id="ops-result" class="note" style="white-space:pre-wrap"></pre>
<script>
(() => {
  const form = document.querySelector('#ops-form')
  const note = document.querySelector('#ops-note')
  const out = document.querySelector('#ops-result')
  form && form.addEventListener('submit', (event) => {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(form).entries())
    note.textContent = 'Updating…'
    fetch('/api/status', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-staff-key': data.staffKey },
      body: JSON.stringify({
        orderId: data.orderId,
        proof: data.proof || undefined,
        printing: data.printing || undefined,
        shipped: data.shipped || undefined,
        tracking: data.tracking || undefined,
        note: data.note || undefined,
      }),
    })
      .then((response) => response.json())
      .then((result) => {
        note.textContent = result.reason || (result.ok ? 'Updated.' : 'Update failed.')
        out.textContent = JSON.stringify(result.order || result, null, 2)
      })
      .catch(() => {
        note.textContent = 'Ops API unreachable.'
      })
  })
})()
</script>`,
  }),
)

write(
  'admin.html',
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Admin Dashboard | Stevdan Prints</title>
  <meta name="robots" content="noindex, nofollow">
  <meta name="description" content="Stevdan Prints facility admin dashboard for orders, products, pictures, prices, and homepage.">
  <link rel="icon" href="/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/src/styles.css">
</head>
<body class="admin-page">
  <a class="skip" href="#admin-app">Skip to admin</a>
  <main id="admin-app"></main>
  <script type="module" src="/src/admin.js"></script>
</body>
</html>
`,
)

const aboutBrandFaqs = [
  [
    'Where is the shop?',
    'Stevdan Prints is at 459 S Broadway, Hicksville, NY 11801. Pickup is at that address. Orders also ship across the United States.',
  ],
  [
    'What does the shop print?',
    'Business cards, postcards, flyers, brochures, stickers, banners, letterhead, and related commercial print. Product pages show the sizes, stocks, and live prices.',
  ],
  [
    'How do I place an order?',
    'Open a product page, choose the options, upload a PDF, PNG, or JPG, and check out. You can also call (646) 796-8947 for a file check, rush question, or pickup time.',
  ],
]
write(
  'about.html',
  simplePage({
    title: 'About Stevdan Prints | Hicksville, NY',
    description:
      'Stevdan Prints is a Hicksville, NY print shop. Order cards, flyers, banners, and stickers online, pick up at 459 S Broadway, or ship across the United States.',
    path: '/about.html',
    h1: 'About Stevdan Prints',
    kicker: 'Hicksville print shop',
    schemas: [faqSchema(aboutBrandFaqs), orgSchema()],
    body: `<p class="lede">Stevdan Prints is a commercial print shop in Hicksville, New York. We produce business cards, flyers, banners, stickers, signage, brochures, and other printed materials for local businesses and customers across the United States. Customers can order online, upload artwork, request a proof, ship nationwide, or pick up locally.</p>
<h2>From Stevdan Stationers to Hicksville</h2>
<p>The company grew out of Stevdan Stationers, a family stationery shop in Greenwich Village. That history runs more than forty years. Printing, finishing, packing, and pickup now happen at the Hicksville facility, and finished orders ship from there to addresses across the United States.</p>
<h2>What the shop prints</h2>
<p>Everyday commercial work runs on equipment kept in the building. A Xerox Versant 280 handles digital color for cards, postcards, flyers, letterhead, brochures, and short booklets. A Canon Colorado UVgel prints banners, window film, vinyl signs, and posters. Summa cutting is used for stickers, decals, and die-cut shapes. Folding, basic binding, inspection, and packing happen in the same facility.</p>
<ul class="steps">
  <li><strong>Cards and stationery</strong><span>Business cards, letterhead, and envelopes for everyday office use.</span></li>
  <li><strong>Marketing print</strong><span>Flyers, brochures, postcards, and booklets for offers and mail.</span></li>
  <li><strong>Signs and stickers</strong><span>Banners, window graphics, posters, and cut vinyl labels.</span></li>
</ul>
<h2>How an order is handled</h2>
<p>You choose the product, upload a file, and see the price before checkout. The shop checks the file and can hold the job for a PDF proof. If the artwork has a bleed or resolution problem, the shop flags it before press instead of sending it straight into production. Most orders ship in 1–3 business days. Ground shipping is $8.95 and free when the print total reaches $75. Pickup in Hicksville is free.</p>
<p>Paper, vinyl, and finish samples are available if you want to compare stock before a larger run. Business accounts can keep artwork on file for repeat jobs.</p>
<h2>Visit or call</h2>
<p>Stevdan Prints, Inc.<br>459 S Broadway<br>Hicksville, NY 11801<br><a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a><br><a href="mailto:${EMAIL}">${EMAIL}</a></p>
<p>Current hours are on the <a href="${SHOP.maps}" rel="noopener">Google listing</a>. Call before a same-day pickup.</p>
${faqHtml(aboutBrandFaqs)}
<p class="note">This website and online ordering system were developed with AI-assisted tools. All artwork review, customer support, production, and fulfillment are handled by the Stevdan Prints team.</p>
<p><a class="button buy" href="/shop.html">Shop products</a> <a class="button ghost" href="/samples.html">Request samples</a> <a class="button ghost" href="/call.html">Call the shop</a></p>
<p><a href="/operations.html">Turnaround and equipment</a> · <a href="/wholesale.html">Business accounts</a> · <a href="/hicksville-print-pickup.html">Hicksville pickup</a></p>`,
  }),
)

write(
  'stevdan-prints-printing.html',
  simplePage({
    title: 'Hicksville Print Shop | Stevdan Prints',
    description:
      'Visit or contact the Stevdan Prints Hicksville facility for pickup, file checks, rush questions, and commercial print orders shipped across the United States.',
    path: '/stevdan-prints-printing.html',
    canonicalPath: '/hicksville.html',
    robots: 'noindex, follow',
    h1: 'Hicksville print shop and nationwide ordering',
    kicker: 'Hicksville facility',
    schemas: [faqSchema(aboutBrandFaqs), orgSchema()],
    body: `<p class="lede">Visit or contact our Hicksville facility for pickup, file checks, rush questions, and commercial print orders shipped across the United States.</p>
<dl class="specs">
  <div><dt>Phone</dt><dd><a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a></dd></div>
  <div><dt>Email</dt><dd><a href="mailto:${EMAIL}">${EMAIL}</a></dd></div>
  <div><dt>Address</dt><dd>459 S Broadway, Hicksville, NY 11801</dd></div>
  <div><dt>Hours</dt><dd><a href="${SHOP.maps}" rel="noopener">Current hours on the Google listing</a></dd></div>
</dl>
<h2>What to order</h2>
<div class="text-links">
  <a href="/business-cards.html">Business card printing</a>
  <a href="/flyers.html">Flyer printing</a>
  <a href="/digital/brochures.html">Brochure printing</a>
  <a href="/stickers.html">Sticker printing</a>
  <a href="/banners.html">Banner printing</a>
  <a href="/postcards.html">Postcard printing</a>
  <a href="/stationery.html">Letterhead printing</a>
  <a href="/shop.html">Full product shop</a>
</div>
<h2>Talk to the shop</h2>
<p>Call <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a> for a file check, rush question, pickup time, or wholesale account. Prefer a callback? Use <a href="/call.html">We’ll call you</a>.</p>
${faqHtml(aboutBrandFaqs)}
<p><a class="button buy" href="/shop.html">Shop products</a> <a class="button ghost" href="/about.html">About the shop</a> <a class="button ghost" href="${SHOP.maps}" rel="noopener">Google listing</a></p>
<p><a href="/shipping.html">Shipping</a> · <a href="/hicksville-print-pickup.html">Hicksville pickup</a> · <a href="/reviews.html">Reviews</a></p>`,
  }),
)

write(
  'stevdan-graphics-printing.html',
  shell(
    {
      title: 'Page moved | Stevdan Prints',
      description: 'This page moved. Contact the Hicksville print shop or open the product shop on stevdanprints.com.',
      path: '/stevdan-graphics-printing.html',
      robots: 'noindex, follow',
      schemas: [],
    },
    `<article class="wrap sheet">
  <p class="kicker">Moved</p>
  <h1>This page moved</h1>
  <p class="lede">Contact details for the Hicksville shop are on the <a href="/hicksville.html">Hicksville print shop</a> page.</p>
  <p><a class="button buy" href="/hicksville.html">Open the Hicksville page</a> <a class="button ghost" href="/shop.html">Shop products</a></p>
</article>`,
  ),
)

write(
  'services.html',
  simplePage({
    title: 'Print Services, Ships Nationwide | Stevdan Prints',
    description:
      'Commercial printing, large-format graphics, signage, custom branding, and print finishing from the Hicksville shop. Stevdan Prints ships nationwide.',
    path: '/services.html',
    h1: 'Print services from the Hicksville shop',
    kicker: 'What we produce',
    body: `<p class="lede">Stevdan Prints prints commercial jobs at 459 S Broadway, Hicksville, NY 11801. Order online, upload a file, and pick the job up for free or ship it in the United States.</p>
<div class="catalog-list">
  <a class="catalog-row" href="/business-cards.html"><strong>Commercial and digital printing</strong><span>Business cards, flyers, brochures, booklets, postcards, and publications.</span><em>Order</em></a>
  <a class="catalog-row" href="/posters.html"><strong>Large-format printing</strong><span>Posters, banners, adhesive vinyl, window graphics, and wall murals.</span><em>Order</em></a>
  <a class="catalog-row" href="/banners.html"><strong>Signage and displays</strong><span>Coroplast signs, storefront graphics, promotional displays, and commercial signage.</span><em>Order</em></a>
  <a class="catalog-row" href="/window-graphics.html"><strong>Custom graphics and branding</strong><span>Window graphics, decals, magnets, labels, and branded print.</span><em>Order</em></a>
  <a class="catalog-row" href="/production.html"><strong>Design and finishing</strong><span>Artwork preparation, layout support, cutting, folding, and binding.</span><em>See</em></a>
</div>
<p>Live prices are on each product page. A person checks the artwork before press, and a free PDF proof can be held for approval. Ground shipping is $8.95 and free when the print total reaches $75. Faster shipping is $18.95. Payment is cash on delivery or cash at pickup.</p>
<p><a href="/shop.html">Shop the catalog</a> · <a href="/hicksville.html">Hicksville print shop</a> · <a href="/shipping.html">Shipping rates</a> · <a href="/call.html">Call ${SHOP.phoneDisplay}</a></p>`,
  }),
)

write(
  'production.html',
  simplePage({
    title: 'Print Production Equipment | Stevdan Prints',
    description:
      'Canon Colorado UVgel, Xerox Versant 280, Summa vinyl cutting, and DTF apparel. See which products each press supports and what ships from Hicksville.',
    path: '/production.html',
    h1: 'Production',
    kicker: 'The floor',
    body: `<p class="lede">Equipment matters when it connects to a finished piece. Below is what each press produces in-house, what finishing follows, and which products you can order today.</p>
<ol class="steps">
  <li><strong>Canon Colorado UVgel</strong><span>Large-format UVgel for banners, window film, vinyl signs, and posters. Dual-roll media with matte or gloss. Produced in Hicksville; installation for window film is at your site.</span></li>
  <li><strong>Xerox Versant 280</strong><span>Digital color for business cards, postcards, flyers, stationery, brochures, and short-run booklets. Folding and saddle-stitch finish in-house when the piece needs it.</span></li>
  <li><strong>Summa vinyl cutting</strong><span>Contour cut for stickers, decals, lettering, and die-cut shapes. Cut paths must be named Cut in the file.</span></li>
  <li><strong>DTF and custom apparel</strong><span>Transfers for shirts and uniforms. Apparel blanks may be sourced; the graphic is produced here. Quote-led until priced apparel pages ship.</span></li>
</ol>
<h2>What each capability produces</h2>
<div class="catalog-list">
  <a class="catalog-row" href="/banners.html"><strong>Banners and large format</strong><span>Colorado UVgel · hem and grommets · outdoor vinyl.</span><em>Order</em></a>
  <a class="catalog-row" href="/window-graphics.html"><strong>Window graphics</strong><span>Clear or white film · sized to the pane · ships rolled.</span><em>Order</em></a>
  <a class="catalog-row" href="/business-cards.html"><strong>Cards and postcards</strong><span>Versant 280 · matte, gloss, thick, or spot UV.</span><em>Order</em></a>
  <a class="catalog-row" href="/flyers.html"><strong>Flyers and stationery</strong><span>Digital color · short runs · matching envelopes on request.</span><em>Order</em></a>
  <a class="catalog-row" href="/stickers.html"><strong>Stickers and cut vinyl</strong><span>Summa cutting · die-cut outlines · indoor or outdoor film.</span><em>Order</em></a>
  <a class="catalog-row" href="/packaging.html"><strong>Packaging</strong><span>Printed boards and sleeves · dielines checked before the run.</span><em>Order</em></a>
</div>
<h2>In-house versus partner</h2>
<ul class="steps">
  <li><strong>In-house</strong><span>Digital color, large-format UVgel, vinyl cutting, folding, basic binding, inspection, packing, and Hicksville pickup.</span></li>
  <li><strong>Partner or sourced</strong><span>Specialty foils, some apparel blanks, and installation labor at remote storefronts when you hire an installer.</span></li>
</ul>
<h2>How a job moves</h2>
<ol class="steps">
  <li><strong>Artwork and prepress</strong><span>Size, bleed, resolution, and cut paths. Choose no separate proof, a PDF proof, or design review. <a href="/proofing.html">Proofing modes</a>.</span></li>
  <li><strong>Print production</strong><span>Color, material, and the press that fits the piece.</span></li>
  <li><strong>Finishing and inspection</strong><span>Cutting, folding, binding, and a quality check against the approved file.</span></li>
  <li><strong>Pickup or delivery</strong><span>Packed at 459 S Broadway, or shipped nationwide.</span></li>
</ol>
<p>Facility photography of presses and finishing expands as new photos are approved. Until then, product sample photos show the finished work type, not a named client job.</p>
<p><a class="button" href="/shop.html">Shop products</a> <a class="button ghost" href="/operations.html">Capacity, QC, and turnaround</a> <a class="button ghost" href="/hicksville.html">Hicksville facility</a></p>`,
  }),
)

write(
  'operations.html',
  simplePage({
    title: 'Capacity, QC, and Turnaround | Stevdan Prints',
    description:
      'See Stevdan Prints production equipment, quality checks, typical turnaround, rush options, reprint handling, and how nationwide orders run from Hicksville.',
    path: '/operations.html',
    h1: 'Capacity, quality control, and turnaround',
    kicker: 'Operations',
    body: `<p class="lede">Nationwide buyers deserve clear operating facts. This page states what Stevdan Prints can confirm today — without inventing capacity numbers or a multi-facility network we do not run.</p>
<h2>Where work is produced</h2>
<p>All online orders are produced at <strong>459 S Broadway, Hicksville, NY 11801</strong>. There is no second owned production site. Pickup is available at that address only. Orders ship to U.S. street addresses from Hicksville.</p>
<h2>Equipment in-house</h2>
<ul class="steps">
  <li><strong>Canon Colorado UVgel</strong><span>Large-format banners, window film, vinyl signs, and posters.</span></li>
  <li><strong>Xerox Versant 280</strong><span>Digital color for cards, postcards, flyers, stationery, brochures, and short-run booklets.</span></li>
  <li><strong>Summa vinyl cutting</strong><span>Contour cut stickers, decals, lettering, and die-cut shapes.</span></li>
  <li><strong>DTF transfers</strong><span>Apparel graphics produced here; blanks may be sourced.</span></li>
  <li><strong>Finishing</strong><span>Folding, basic binding, inspection, packing, and Hicksville pickup.</span></li>
</ul>
<p>Full press-to-product mapping lives on the <a href="/production.html">production equipment</a> page.</p>
<h2>In-house versus partner work</h2>
<ul class="steps">
  <li><strong>In-house</strong><span>Digital color, large-format UVgel, vinyl cutting, folding, basic binding, inspection, packing, and pickup.</span></li>
  <li><strong>Partner or sourced</strong><span>Specialty foils, some apparel blanks, and on-site installation at remote locations when you hire an installer.</span></li>
</ul>
<p>We do not publish a separate overflow network yet. Large or peak-season runs should be confirmed with the facility before artwork is locked so schedule and backup options are clear.</p>
<h2>Capacity and color consistency</h2>
<p>Daily and weekly capacity depends on product mix, finishing, and proof holds. We do not publish fixed unit counts here because they change with the schedule. For recurring multi-location volume, contact us first so we can confirm lead time against the calendar.</p>
<p>Color consistency benefits from a single production base: the same presses and finishing path handle nationwide destinations. Jobs that use partner specialty processes are called out before the run.</p>
<h2>Published service targets</h2>
<ol class="steps">
  <li><strong>Standard production</strong><span>Typically 3–5 business days after the file is approved for press. Shipping is separate.</span></li>
  <li><strong>Faster production</strong><span>Typically 1–2 business days after approval. Raises the print price and shortens the press schedule only.</span></li>
  <li><strong>Proof path</strong><span>Every order gets a facility file check. Choose no separate proof, a PDF proof, or design review. Production timing starts after approval or a passing facility check. <a href="/proofing.html">Proofing options</a>.</span></li>
  <li><strong>Callback response</strong><span>During shop hours, callback requests are returned within a minute. <a href="/call.html">We'll call you</a>.</span></li>
  <li><strong>Business-account response</strong><span>Wholesale and business-account inquiries get a reply within one business day during shop hours. <a href="/wholesale.html">Business accounts</a>.</span></li>
  <li><strong>Shipping</strong><span>Ground $8.95 · free at $75 print total. Faster carrier $18.95. Free Hicksville pickup. <a href="/shipping.html">Shipping details</a>.</span></li>
</ol>
<p>These are typical operating targets, not a contractual service-level agreement. The facility confirms the in-hand date before printing when a deadline is critical.</p>
<h2>Quality control</h2>
<ol class="steps">
  <li><strong>Prepress</strong><span>Size, bleed, resolution, cut paths, and safety margins.</span></li>
  <li><strong>Press</strong><span>Material and color matched to the approved file path.</span></li>
  <li><strong>Finishing inspection</strong><span>Cutting, folding, binding, and a quality check against the approved file before pack-out.</span></li>
</ol>
<h2>Reprint, damage, and escalation</h2>
<p>If the printed piece does not match the approved file because of a press error, we reprint it. If the file itself has the mistake, the reprint is a new order. Read the full <a href="/policies.html">proof and reprint policy</a>.</p>
<p>For damage or loss in transit, contact the facility with the order number as soon as the shipment arrives. Escalation contacts:</p>
<ul class="steps">
  <li><strong>Phone</strong><span><a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a></span></li>
  <li><strong>Email</strong><span><a href="mailto:${EMAIL}">${EMAIL}</a></span></li>
  <li><strong>Facility</strong><span>Stevdan Prints, Inc., 459 S Broadway, Hicksville, NY 11801</span></li>
</ul>
<p><a class="button buy" href="/shop.html">Shop products</a> <a class="button ghost" href="/wholesale.html">Open a business account</a> <a class="button ghost" href="/corporate.html">Ask for a rep</a></p>`,
  }),
)

write(
  'proofing.html',
  simplePage({
    title: 'Print Proofing Options | Stevdan Prints',
    description:
      'Choose no separate proof, a PDF proof, or a design review before Stevdan Prints prints. See what we check, who approves, and when production starts.',
    path: '/proofing.html',
    h1: 'How proofing works',
    kicker: 'Before the press',
    body: `<p class="lede">Every order gets a facility file check. Product pages also run an automatic client-side artwork review when you upload. You choose how much review happens before ink hits the stock. Production starts only when that path is clear.</p>
<h2>Three proof modes</h2>
<ol class="steps">
  <li><strong>Free artwork check</strong><span>You confirm the file on the product page. Automatic review flags format, size, and resolution risks. We still check size, bleed, and cut paths. If the file fails that check, we email you before printing.</span></li>
  <li><strong>Free PDF proof</strong><span>We hold the job and send a proof file with a version number. You approve it or request a change on <a href="/proof-approval.html">proof approval</a>. Printing starts after approval.</span></li>
  <li><strong>Design review</strong><span>A person reviews margins, type size, and readability before the run. Choose this when the file is close but not finished, or when you want layout help without a full redesign. <a href="/design.html">Design help</a> covers larger artwork work.</span></li>
</ol>
<h2>What we check on every file</h2>
<ul class="steps">
  <li><strong>Size and bleed</strong><span>Finished size plus 0.125 in bleed when the product needs it.</span></li>
  <li><strong>Resolution</strong><span>Images sharp enough for the viewing distance of the piece.</span></li>
  <li><strong>Cut paths</strong><span>Die-cut and sticker jobs need a path named Cut.</span></li>
  <li><strong>Safety</strong><span>Type and logos stay clear of trim and corners.</span></li>
</ul>
<h2>Who approves</h2>
<p>You approve the PDF proof or design-review notes. The facility does not print a held job until you say yes. On the no-separate-proof path, your product-page confirmation plus a passing facility check is the green light.</p>
<h2>Revisions</h2>
<p>A change request after a PDF proof creates the next version. Small layout notes in design review stay on the same ticket. A new design or a wrong phone number in the file is customer responsibility; a press mismatch against the approved file is reprinted. <a href="/policies.html">Proof and reprint policy</a>.</p>
<h2>When production starts</h2>
<p>Standard or faster production timing begins after proof approval, or after the facility check on the no-separate-proof path. Shipping is separate and chosen at checkout.</p>
<p><a class="button buy" href="/shop.html">Shop products</a> <a class="button ghost" href="/policies.html">Proof and reprint policy</a> <a class="button ghost" href="/call.html">We'll call you</a></p>`,
  }),
)

write(
  'wholesale.html',
  simplePage({
    title: 'Business Accounts and Wholesale | Stevdan Prints',
    description:
      'Open a Stevdan Prints business account for wholesale production, print partners, and recurring multi-location print. Reply within one business day.',
    path: '/wholesale.html',
    h1: 'Business accounts and wholesale',
    kicker: 'Business accounts',
    body: `<p class="lede" data-reveal="rise">Stevdan Prints supports recurring commercial volume, print-shop partners, and multi-location buyers who need one production base shipping nationwide from Hicksville.</p>
<p data-reveal="rise">Business-account and wholesale inquiries get a reply within <strong>one business day</strong> during shop hours. Urgent production questions can use <a href="/call.html">We'll call you</a> for a same-day callback.</p>
<h2 data-reveal="line">Programs</h2>
<ol class="steps">
  <li data-reveal="rise"><strong>Wholesale print production</strong><span>Marketing materials, publications, signage, and custom graphics for businesses that need a reliable production source.</span></li>
  <li data-reveal="rise"><strong>Print partners and agencies</strong><span>Overflow large-format, die-cut, and specialty work with clear file handoff and nationwide ship-to addresses.</span></li>
  <li data-reveal="rise"><strong>Recurring commercial accounts</strong><span>Branded materials on a schedule, with one shop coordinating reorders and multi-product runs.</span></li>
  <li data-reveal="rise"><strong>Multi-location distribution</strong><span>Ship store-by-store or office-by-office from Hicksville. Saved artwork and branded portals are available for qualified accounts after onboarding.</span></li>
</ol>
<h2 data-reveal="line">What onboarding covers</h2>
<ul class="steps">
  <li data-reveal="rise"><strong>Account pricing</strong><span>Quoted for volume, mix, and frequency — not a public discount code.</span></li>
  <li data-reveal="rise"><strong>Sample kit</strong><span>Stocks and finishes before the first large run. <a href="/samples.html">Request samples</a>.</span></li>
  <li data-reveal="rise"><strong>Service targets</strong><span>Production windows, proof path, and shipping rules on the <a href="/operations.html">operations page</a>.</span></li>
  <li data-reveal="rise"><strong>Escalation contacts</strong><span>${SHOP.phoneDisplay} and ${EMAIL} for live jobs.</span></li>
</ul>
<h2 data-reveal="line">Request a business account</h2>
<form id="wholesale-form" class="checkout">
  <label><span>Company</span><input name="company" autocomplete="organization" required></label>
  <label><span>Your name</span><input name="name" autocomplete="name" required></label>
  <label><span>Work email</span><input name="email" type="email" autocomplete="email" required></label>
  <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel" required></label>
  <label><span>Program</span>
    <select name="program" required>
      <option value="">Select one</option>
      <option>Wholesale production</option>
      <option>Print partner / agency</option>
      <option>Recurring commercial account</option>
      <option>Multi-location / franchise</option>
      <option>Not sure yet</option>
    </select>
  </label>
  <label><span>Locations to ship (approx.)</span><input name="locations" inputmode="numeric" placeholder="e.g. 1, 12, 40"></label>
  <label><span>What do you need?</span><textarea name="note" rows="4" required placeholder="Products, monthly volume, deadlines, or white-label needs"></textarea></label>
  <p id="wholesale-status" class="error" role="alert"></p>
  <button class="button" type="submit">Request business account</button>
</form>
<p>Prefer email? <a href="mailto:${EMAIL}">${EMAIL}</a> · Or <a href="/corporate.html">ask for a corporate rep</a> for messy multi-product jobs.</p>
<p><a class="button ghost" href="/industries.html">Industry programs</a> <a class="button ghost" href="/operations.html">Capacity and turnaround</a></p>`,
  }),
)

write(
  'industries.html',
  simplePage({
    title: 'Industries We Print For | Stevdan Prints',
    description:
      'Printing and signage programs for restaurants, real estate, contractors, salons, events, packaging brands, and print partners nationwide.',
    path: '/industries.html',
    h1: 'Industries we serve',
    kicker: 'Who the work is for',
    body: `<p class="lede">Open a starter kit for a common job, or browse the trade pages. These are product paths for nationwide buyers — not claims about a named client.</p>
<div class="kit-grid">${industryKits.map(kitCard).join('')}</div>
<h2>Trade pages</h2>
<ol class="steps">
  <li><strong>Restaurants</strong><span>Menus, flyers, window film, tent cards. <a href="/restaurants.html">Restaurant printing</a>.</span></li>
  <li><strong>Real estate</strong><span>Listing flyers, postcards, cards, office film. <a href="/real-estate.html">Real estate printing</a>.</span></li>
  <li><strong>Contractors</strong><span>Site banners, posters, crew cards. <a href="/contractors.html">Contractor printing</a>.</span></li>
  <li><strong>Salons</strong><span>Appointment cards, posters, window film. <a href="/salons.html">Salon printing</a>.</span></li>
  <li><strong>Events</strong><span>Entrance banners, programs, save-the-dates. <a href="/events.html">Event printing</a>.</span></li>
  <li><strong>Packaging brands</strong><span>Mailers, labels, matching cards. <a href="/packaging-brands.html">Packaging printing</a>.</span></li>
  <li><strong>Print partners</strong><span>Overflow large-format and die-cut work. <a href="/wholesale.html">Business accounts</a>.</span></li>
</ol>
<h2>National volume programs</h2>
<p>Franchise groups, multi-unit restaurants, real-estate networks, agencies, and distributors should open a business account instead of treating every job as a one-off cart order.</p>
<p><a class="button" href="/wholesale.html">Open a business account</a> <a class="button ghost" href="/corporate.html">Ask for a rep</a> <a class="button ghost" href="/operations.html">Capacity and turnaround</a></p>
<p>The pictures on each product page are facility examples. A finished client project is not shown until the facility has permission to publish it. Read the <a href="/policies.html">proof and reprint policy</a> before you send a file.</p>`,
  }),
)

write(
  'cart.html',
  shell(
    {
      title: 'Your Print Order | Stevdan Prints',
      description: 'Review the print jobs in your Stevdan Prints order before you add a U.S. shipping address.',
      path: '/cart.html',
      robots: 'noindex, follow',
    },
    `<article class="wrap sheet cart-page">
  <p class="kicker">Your cart</p>
  <h1>Review your print order</h1>
  <div id="cart-root"></div>
  <p id="cart-empty">The cart is empty. <a href="/shop.html">Shop products</a> or <a href="/business-cards.html">start with business cards</a>.</p>
</article>`,
  ),
)

write(
  'checkout.html',
  shell(
    {
      title: 'Checkout | Stevdan Prints',
      description: 'Enter a U.S. address. Pay cash on delivery or cash at pickup. Call the Hicksville shop if you need help with the order.',
      path: '/checkout.html',
      robots: 'noindex, follow',
    },
    `<article class="wrap sheet">
  <h1>Checkout</h1>
  <p class="lede">Look at the artwork, enter contact details, then place the order. Guest checkout works. Pay cash on delivery or cash at pickup. Call (646) 796-8947 if you need help with the order.</p>
  <div id="checkout-account"></div>
  <form id="checkout" class="checkout">
    <h2>Your artwork</h2>
    <div id="checkout-lines"></div>
    <fieldset>
      <legend>Contact</legend>
      <label><span>Name</span><input name="name" autocomplete="name" required></label>
      <label><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
      <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel" required></label>
    </fieldset>
    <fieldset>
      <legend>Shipping</legend>
      <label class="choice"><input type="radio" name="ship" value="pickup" checked> Pickup at our Hicksville facility, free</label>
      <label class="choice"><input type="radio" name="ship" value="ground"> Ground, ships nationwide, $8.95 (free at $75)</label>
      <label class="choice"><input type="radio" name="ship" value="faster"> Faster, $18.95</label>
    </fieldset>
    <fieldset id="address-fields">
      <legend>Ship to</legend>
      <label><span>Street</span><input name="street" autocomplete="address-line1"></label>
      <label><span>City</span><input name="city" autocomplete="address-level2"></label>
      <label><span>State</span><input name="state" autocomplete="address-level1" maxlength="2" placeholder="NY"></label>
      <label><span>ZIP code</span><input name="zip" autocomplete="postal-code" inputmode="numeric"></label>
    </fieldset>
    <fieldset>
      <legend>Payment</legend>
      <label class="choice"><input type="radio" name="pay" value="cod" checked> <span id="cod-label">Cash on delivery or cash at pickup. Pay when the order arrives or when you collect it.</span></label>
      <p id="pay-note" class="note">Pay cash when the order arrives or when you pick it up in Hicksville. Call (646) 796-8947 if you need help with payment.</p>
    </fieldset>
    <p id="checkout-total" class="price" aria-live="polite"></p>
    <p id="checkout-due" class="note"></p>
    <p id="checkout-error" class="error" role="alert"></p>
    <button class="button" type="submit">Place cash at pickup order</button>
  </form>
</article>`,
  ),
)

write(
  'order.html',
  shell(
    {
      title: 'Print Order Ticket | Stevdan Prints',
      description: 'Your Stevdan Prints job ticket, with the cash on delivery amount due.',
      path: '/order.html',
      robots: 'noindex, nofollow',
    },
    `<article class="wrap sheet order-success-page">
  <div id="order-root"><p>This browser does not have a saved ticket. <a href="/shop.html">Start an order</a>.</p></div>
</article>`,
  ),
)

const answerDir = join(root, 'answers')
mkdirSync(answerDir, { recursive: true })
function seoTitle(text, max = 60) {
  const value = String(text || '').trim()
  if (value.length <= max) return value
  const isQuestion = /\?\s*$/.test(value)
  const budget = max - (isQuestion ? 1 : 0)
  let clipped = value.slice(0, budget).replace(/\s+\S*$/, '')
  clipped = clipped.replace(/[?.,;:!…\-–—]+$/u, '').trim()
  clipped = clipped.replace(/\b(and|or|with|for|to|of|the|a|an|vs|versus|in|on|at|by)$/i, '').trim()
  if (clipped.length < 20) clipped = value.slice(0, budget).trim().replace(/[?.,;:!…\-–—]+$/u, '')
  return isQuestion ? `${clipped}?` : clipped
}

function clipDescription(text, min, max) {
  const value = String(text || '').trim()
  if (value.length <= max) return value
  const window = value.slice(0, max)
  const sentenceEnd = Math.max(window.lastIndexOf('. '), window.lastIndexOf('? '), window.lastIndexOf('! '))
  // Only keep a sentence cut when the result still meets the minimum length.
  if (sentenceEnd + 1 >= min) return window.slice(0, sentenceEnd + 1).trim()
  return `${window.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[.,;:!\-–—]+$/u, '')}.`
}

function seoDescription(text, min = 120, max = 160) {
  let description = String(text || '').trim()
  if (description.length > max) description = clipDescription(description, min, max)
  if (description.length < min) {
    const base = description.replace(/[.,;:!\-–—]+$/u, '').trim()
    const pads = [
      ' Order online from Stevdan Prints with live pricing.',
      ' Stevdan Prints ships nationwide from Hicksville, NY.',
      ' Live pricing and U.S. shipping from Stevdan Prints.',
      ' Order on stevdanprints.com from Hicksville, NY.',
      ' Live prices from Stevdan Prints.',
      ' Ships from Hicksville, NY.',
      ' From Stevdan Prints.',
    ]
    const pad = pads.find((item) => {
      const next = `${base}.${item}`
      return next.length >= min && next.length <= max
    })
    if (pad) {
      description = `${base}.${pad}`
    } else {
      const filler = ' From Stevdan Prints in Hicksville, NY.'
      const room = max - filler.length
      const trimmed = room > 40 ? `${base.slice(0, room).replace(/\s+\S*$/, '').replace(/[.,;:!\-–—]+$/u, '')}.` : 'Stevdan Prints.'
      description = `${trimmed}${filler}`.trim()
      if (description.length > max) description = clipDescription(description, min, max)
    }
  }
  return description
}

const answerRecords = answers.map((item, index) => {
  const [slug, question, answer, href] = item
  const path = `/answers/${slug}.html`
  const title = seoTitle(question)
  const description = seoDescription(answer)
  const related = [1, 2, 3].map((step) => answers[(index + step) % answers.length])
  const relatedHtml = related
    .map(([relSlug, relQuestion]) => `<a href="/answers/${relSlug}.html">${esc(relQuestion)}</a>`)
    .join('')
  const crumb = crumbs([
    { name: 'Home', path: '/' },
    { name: 'Printing answers', path: '/answers/index.html' },
    { name: question, path },
  ])
  write(
    `answers/${slug}.html`,
    shell(
      {
        title,
        description,
        path,
        robots: 'noindex, follow',
        schemas: [
          crumb.schema,
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [{ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } }],
          },
        ],
      },
      `${crumb.html}
<article class="wrap sheet">
  <p class="kicker">Printing answer</p>
  <h1>${esc(question)}</h1>
  <p>${esc(answer)}</p>
  <p><a class="button" href="${href}">Order this print</a></p>
  <h2>Related questions</h2>
  <div class="text-links">${relatedHtml}</div>
</article>`,
    ),
  )
  return [path, title, description]
})
const answerLinks = answers
  .map(([slug, question]) => `<a href="/answers/${slug}.html">${esc(question)}</a>`)
  .join('')
write(
  'answers/index.html',
  simplePage({
    title: 'Printing Questions and Answers | Stevdan Prints',
    description:
      'One hundred printing questions on bleed, paper, postcards, banners, stickers, files, and nationwide shipping from Stevdan Prints.',
    path: '/answers/index.html',
    h1: 'Printing questions and answers',
    kicker: 'Answers',
    schemas: [
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: answers.slice(0, 40).map(([, question, answer]) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      },
    ],
    body: `<p class="lede">Each question has its own page, a direct answer, and a link to the product it belongs to. The list is here so you can browse it and so search engines can crawl every answer.</p>
<p>Prefer long-form guides? See the <a href="/education/">print education library</a>.</p>
<div class="text-links answers-index">${answerLinks}</div>`,
  }),
)

const bySlug = Object.fromEntries(products.map((product) => [product.slug, product]))
const trades = [
  {
    slug: 'restaurants',
    title: 'Printing for Restaurants | Stevdan Prints',
    description: 'Menus, posters, stickers, and window graphics for restaurants. See starting prices and order from Stevdan Prints. Cash on delivery.',
    h1: 'Printing for restaurants',
    kicker: 'Restaurants',
    lede: 'A restaurant order is usually a menu, a window sign, and a poster for the special. Each of those is a priced product on this site.',
    pieces: [
      ['flyers', 'Menus and specials', 'Print a menu or a daily sheet on 100 lb text, at 8.5 by 11 or 5.5 by 8.5 inches. Ask for a fold in the notes.'],
      ['posters', 'Wall posters', 'An 18 by 24 or 24 by 36 inch poster for the window or the dining room. Satin hides glare. Gloss makes the photo brighter.'],
      ['stickers', 'Labels and stickers', 'Kiss-cut stickers for packaging, jars, or a takeout window. A custom shape needs a path named Cut.'],
      ['window-graphics', 'Storefront glass', 'Clear film or white vinyl sized to the pane. The film ships to you. Installing it is done at the restaurant.'],
    ],
  },
  {
    slug: 'real-estate',
    title: 'Printing for Real Estate | Stevdan Prints',
    description: 'Listing flyers, postcards, window graphics, and cards for real estate agents. Starting prices are on each product. Ships in the U.S.',
    h1: 'Printing for real estate agents',
    kicker: 'Real estate',
    lede: 'An agent usually needs a listing flyer, a postcard, a card, and sometimes a sign in the window. Upload the listing art or start from a layout.',
    pieces: [
      ['flyers', 'Listing flyers', 'One sheet for an open house or a new listing. Both sides are available when the back carries the details.'],
      ['postcards', 'Just-listed mailers', 'A 4 by 6 inch card can qualify for postcard postage if it stays within USPS thickness. A 5 by 7 does not.'],
      ['business-cards', 'Agent cards', '3.5 by 2 inches. One side or both. Matte is easier to write on. Spot UV is the shiny logo finish.'],
      ['window-graphics', 'Office window', 'A panel for the brokerage glass. Measure the pane and put the size in the notes.'],
    ],
  },
  {
    slug: 'contractors',
    title: 'Printing for Contractors | Stevdan Prints',
    description: 'Site banners, project posters, and cards for contractors. See starting prices, then order. Stevdan Prints ships banners nationwide.',
    h1: 'Printing for contractors',
    kicker: 'Contractors',
    lede: 'A job site needs a banner people can read from the street, a poster for the fence, and cards for the crew. The banner includes a hem and grommets.',
    pieces: [
      ['banners', 'Site banners', '2 by 4 feet or 3 by 6 feet, 13 oz vinyl. Keep type about 1 inch inside the hem.'],
      ['posters', 'Job posters', '18 by 24 or 24 by 36 inches when the sign is smaller than a banner and ships flat or in a tube.'],
      ['business-cards', 'Crew cards', 'Name, phone, and trade on a 16 pt card. Both sides fit a license number or a second language.'],
      ['stickers', 'Hard-hat and tool labels', 'A 2 by 2 or 3 by 3 inch kiss-cut sticker. Clear vinyl is available when the background should disappear.'],
    ],
  },
  {
    slug: 'salons',
    title: 'Printing for Salons | Stevdan Prints',
    description: 'Cards, window film, posters, and stickers for salons and barbershops. Starting prices are listed. Order online and pay cash on delivery.',
    h1: 'Printing for salons and barbershops',
    kicker: 'Salons',
    lede: 'A salon order is usually cards for the chair, a poster for the price list, and film on the front glass. Upload the art or start from a layout.',
    pieces: [
      ['business-cards', 'Appointment cards', 'A 3.5 by 2 inch card. Rounded corners are cut after printing. Keep type out of the corners.'],
      ['posters', 'Price-list posters', 'Satin if the shop is bright. Gloss if the portrait should look sharper.'],
      ['window-graphics', 'Front window', 'White vinyl when the sign should block the view. Clear film when the shop should still show through.'],
      ['stickers', 'Product stickers', 'Small kiss-cut labels for bottles or bags. A JPG cannot hold a transparent background.'],
    ],
  },
  {
    slug: 'events',
    title: 'Printing for Events | Stevdan Prints',
    description: 'Banners, posters, flyers, and postcards for events and weddings. See starting prices and order from Stevdan Prints. Ships in the U.S.',
    h1: 'Printing for events and weddings',
    kicker: 'Events',
    lede: 'An event needs a banner for the entrance, a poster for the schedule, and a card guests can keep. Order the pieces that have a price on this site.',
    pieces: [
      ['banners', 'Entrance banners', 'A 2 by 4 or 3 by 6 foot vinyl banner with grommets, so it can be tied to a stand.'],
      ['posters', 'Schedule posters', '18 by 24 or 24 by 36 inches. 150 pixels per inch is enough for a poster read from a few feet away.'],
      ['flyers', 'Programs', 'An 8.5 by 11 or half-letter sheet. A fold can be requested in the notes.'],
      ['postcards', 'Save-the-date cards', 'Use 4 by 6 when the card must stay inside USPS postcard size. Say so in the notes if postage matters.'],
    ],
  },
  {
    slug: 'packaging-brands',
    title: 'Printing for Packaging | Stevdan Prints',
    description: 'Mailers, sleeves, labels, and cards for small brands. A dieline is the right file. See starting prices and order from Stevdan Prints.',
    h1: 'Printing for packaging brands',
    kicker: 'Packaging',
    lede: 'A small brand needs a mailer or a sleeve, a label, and a card that matches. Send a dieline, or write the length, width, and depth in the notes.',
    pieces: [
      ['packaging', 'Mailers and sleeves', 'A mailer closes. A sleeve slides over the product. The structure is confirmed before it is printed.'],
      ['stickers', 'Product labels', 'Kiss-cut vinyl for a jar, a box, or a bag. Name the cut layer Cut when the shape is not a square.'],
      ['business-cards', 'Brand cards', 'The same name and colors as the package, on 16 pt or 32 pt stock.'],
      ['flyers', 'Insert cards', 'A half-letter sheet that goes inside the box. Both sides are available.'],
    ],
  },
  {
    slug: 'long-island',
    title: longIslandHubExtra.title,
    description: longIslandHubExtra.description,
    h1: longIslandHubExtra.h1,
    kicker: longIslandHubExtra.kicker,
    lede: longIslandHubExtra.lede,
    pieces: [
      ['business-cards', 'Cards', 'The usual first order: 100 cards at the starting price, then a larger run when the names stay the same.'],
      ['flyers', 'Menus and listings', 'Restaurant menus and real-estate flyers use the same flyer page. The art is what changes.'],
      ['banners', 'Site and store banners', 'Contractors and storefronts use the vinyl banner. Grommets are included.'],
      ['window-graphics', 'Shop windows', 'Salons, brokerages, and restaurants measure the glass and order the film to that size.'],
    ],
  },
]

function tradePage(trade) {
  const rows = trade.pieces
    .map(([slug, name, text]) => {
      const product = bySlug[slug]
      const low = range(product).low
      const photo = productPhotos(slug)[0] || `/images/products/${slug}.svg`
      return `<a class="shop-card" href="/${slug}.html">
        <img src="${photo}" alt="${esc(name)} printed by Stevdan Prints" loading="lazy">
        <strong>${esc(name)}</strong>
        <span>${esc(text)} Starts at $${money(low)}.</span>
        <em class="ready">Order ${esc(product.name.toLowerCase())}</em>
      </a>`
    })
    .join('')
  const guideLinks = [...new Set(trade.pieces.flatMap(([slug]) => productGuideMap[slug] || []))]
    .map((slug) => guides.find((guide) => guide.slug === slug))
    .filter(Boolean)
    .slice(0, 4)
    .map((guide) => `<a href="/guides/${guide.slug}.html">${esc(guide.h1)}</a>`)
    .join('')
  const matchedKits = industryKits.filter((kit) => kit.trade === `/${trade.slug}.html`)
  const kitBlock = matchedKits.length
    ? `<h2>Starter kit for this industry</h2>
<div class="kit-grid">${matchedKits.map(kitCard).join('')}</div>`
    : ''
  const localExtra =
    trade.slug === 'long-island'
      ? `<h2>Hicksville product pages for Long Island</h2>
<div class="goal-grid">${hicksvilleHub.products
          .map((item) => `<a class="goal" href="${item.href}"><strong>${esc(item.name)}</strong><span>${esc(item.text)}</span></a>`)
          .join('')}</div>
<h2>Nassau pickup and Suffolk shipping</h2>
<ul class="steps">
  <li><strong>Nassau</strong><span>Drive to 459 S Broadway, Hicksville for free pickup when the job is ready. <a href="/nassau-county.html">Nassau County hub</a>. Town pages are on the <a href="/long-island-places.html">Long Island town list</a>.</span></li>
  <li><strong>Suffolk</strong><span>Most eastern jobs ship ground. Pickup means driving west to Hicksville. <a href="/suffolk-county.html">Suffolk County</a>. Hamlet and village pages are on the same town list.</span></li>
  <li><strong>Design support</strong><span>A person can review a file that is not ready. <a href="/design.html">Get design help</a>.</span></li>
</ul>`
      : ''
  return simplePage({
    title: trade.title,
    description: trade.description,
    path: `/${trade.slug}.html`,
    h1: trade.h1,
    kicker: trade.kicker,
    schemas: trade.slug === 'long-island' ? [orgSchema()] : [],
    body: `<p class="lede">${esc(trade.lede)}</p>
${kitBlock}
<h2>Pieces in a typical order</h2>
<div class="shop-cards">${rows}</div>
${localExtra}
${guideLinks ? `<h2>Useful guides</h2><div class="text-links">${guideLinks}</div>` : ''}
<p>Standard production is the base schedule. Faster production shortens the time on the press and raises the print price. Shipping is chosen at checkout: ground is $8.95 and free at $75, faster shipping is $18.95, and pickup at our Hicksville facility is free. The <a href="/policies.html">proof and reprint policy</a> says what happens if the file or the press is wrong.</p>
<p><a class="button" href="/hicksville.html">Hicksville commercial printing</a> <a class="button ghost" href="/shop.html">See all products</a></p>`,
  })
}

function kitStartingFrom(kit) {
  let total = 0
  let priced = 0
  for (const [, href] of kit.products) {
    const slug = href.replace(/^\//, '').replace(/\.html$/, '')
    const product = bySlug[slug]
    if (!product) continue
    total += range(product).low
    priced += 1
  }
  if (!priced) return null
  return { total, priced }
}

function kitPage(kit) {
  const path = `/kits/${kit.slug}.html`
  const start = kitStartingFrom(kit)
  const productRows = kit.products
    .map(([name, href]) => {
      const slug = href.replace(/^\//, '').replace(/\.html$/, '')
      const product = bySlug[slug]
      const priceBit = product ? ` Starts at $${money(range(product).low)}.` : ''
      return `<a class="shop-card" href="${href}">
      <img src="${kit.images[kit.products.findIndex((item) => item[0] === name)] || kit.image}" alt="${esc(name)}" loading="lazy">
      <strong>${esc(name)}</strong>
      <span>Open this product and upload your art.${priceBit}</span>
      <em class="ready">Order</em>
    </a>`
    })
    .join('')
  const gallery = kit.images
    .map((src, index) => `<img src="${src}" alt="${esc(kit.title)} piece ${index + 1}" loading="lazy">`)
    .join('')
  const kitDescription = `${kit.title} for ${kit.business.toLowerCase()}. Labeled design example with products you can order from Stevdan Prints online.`
  const priceFact = start
    ? `<div><dt>Priced pieces from</dt><dd>About $${money(start.total)} when you take the starting quantity on each priced product (${start.priced} priced ${start.priced === 1 ? 'item' : 'items'}). Quoted pieces confirm before printing.</dd></div>`
    : ''
  const buildSteps = kit.products
    .map(
      ([name, href], index) =>
        `<li><strong>Step ${index + 1}: ${esc(name)}</strong><span>Open <a href="${href}">${esc(name.toLowerCase())}</a>, set size and quantity, and upload the matching artwork.</span></li>`,
    )
    .join('')
  const relatedKits = designExamples
    .filter((other) => other.slug !== kit.slug)
    .slice(0, 4)
    .map(
      (other) => `<a class="kit-card" href="/kits/${other.slug}.html">
      <img src="${other.image}" alt="${esc(other.title)} design example" loading="lazy">
      <p class="kicker">Design example · ${esc(other.label)}</p>
      <strong>${esc(other.title)}</strong>
      <span>${esc(other.goal)}</span>
      <em>Build this kit</em>
    </a>`,
    )
    .join('')
  return simplePage({
    title: `${kit.title} | Stevdan Prints`,
    description: kitDescription,
    path,
    h1: kit.title,
    kicker: kit.label,
    body: `<p class="lede">${esc(kit.goal)}</p>
<p class="kit-disclaimer">This is a labeled design example for planning an order. It is not a published customer case study.</p>
${start ? `<p class="note"><strong>Kit starting point:</strong> about $${money(start.total)} for the priced pieces at their lowest listed quantities.</p>` : ''}
<div class="kit-hero-gallery">${gallery}</div>
<dl class="case-facts">
  <div><dt>Business type</dt><dd>${esc(kit.business)}</dd></div>
  <div><dt>Goal</dt><dd>${esc(kit.goal)}</dd></div>
  <div><dt>Approach</dt><dd>${esc(kit.approach)}</dd></div>
  <div><dt>What you receive</dt><dd>${esc(kit.received)}</dd></div>
  ${priceFact}
</dl>
<h2>How to build this kit</h2>
<ol class="steps">
  <li><strong>Confirm the set</strong><span>${esc(kit.received)}</span></li>
  ${buildSteps}
  <li><strong>Review before the press</strong><span>Choose a proof mode on each product. <a href="/proofing.html">How proofing works</a>.</span></li>
</ol>
<h2>File checklist</h2>
<ul class="steps">
  <li><strong>Print-ready file</strong><span>PDF preferred. PNG or JPG accepted when the art is flat.</span></li>
  <li><strong>Bleed</strong><span>Add 0.125 in bleed on pieces that print to the edge.</span></li>
  <li><strong>Fonts and logos</strong><span>Outline or embed fonts. Keep logos sharp enough for the finished size.</span></li>
  <li><strong>Cut paths</strong><span>Name contour paths Cut when a sticker or shape needs a custom edge.</span></li>
  <li><strong>Matching set</strong><span>Use one color system across every piece in this kit so the brand reads as finished.</span></li>
</ul>
<h2>Proof path</h2>
<p>Production does not start until the chosen proof path is clear. Pick no separate proof, a PDF proof, or a design review on each product page. <a href="/proofing.html">Read the full proofing guide</a>.</p>
<h2>Products in this kit</h2>
<div class="shop-cards">${productRows}</div>
<p class="actions"><a class="button buy" href="${kit.buildHref}">Open the industry page</a> <a class="button ghost" href="/design.html">Get design help</a> <a class="button ghost" href="/proofing.html">Proofing</a></p>
<h2>Related kits</h2>
<div class="kit-grid">${relatedKits}</div>
<p>Related: ${kit.related.map((href) => `<a href="${href}">${esc(href.replace(/^\//, '').replace('.html', '').replace(/-/g, ' '))}</a>`).join(' · ')} · <a href="/compare/index.html">Print comparisons</a> · <a href="/kits/index.html">All starter kits</a></p>`,
  })
}

mkdirSync(join(root, 'kits'), { recursive: true })
for (const kit of designExamples) write(`kits/${kit.slug}.html`, kitPage(kit))
write(
  'kits/index.html',
  simplePage({
    title: 'Industry Starter Kits | Stevdan Prints',
    description:
      'Labeled industry starter kits for roofing, restaurants, real estate, salons, and packaging. Design examples you can rebuild with Stevdan Prints.',
    path: '/kits/index.html',
    h1: 'Industry starter kits',
    kicker: 'Design examples',
    body: `<p class="lede">Each kit shows a common set of pieces for one kind of business. These are design examples, not published client projects. Priced pieces show a starting total on each kit page.</p>
<div class="kit-grid">${industryKits.map(kitCard).join('')}</div>
<p><a class="button" href="/shop.html">Shop all products</a> <a class="button ghost" href="/compare/index.html">Compare stocks and sizes</a> <a class="button ghost" href="/cases/index.html">See work examples</a></p>`,
  }),
)

function comparisonPage(item) {
  const sections = item.sections
    .map(([title, text]) => `<li><strong>${esc(title)}</strong><span>${esc(text)}</span></li>`)
    .join('')
  const related = item.related.map((href) => `<a href="${href}">${esc(href.replace(/^\//, '').replace(/\.html$/, '').replace(/compare\//, '').replace(/guides\//, '').replace(/-/g, ' '))}</a>`).join('')
  return simplePage({
    title: `${item.title} | Stevdan Prints`,
    description: item.description,
    path: `/compare/${item.slug}.html`,
    h1: item.h1,
    kicker: item.kicker,
    schemas: [faqSchema(item.faqs)],
    body: `<p class="lede">${esc(item.lede)}</p>
<ol class="steps">${sections}</ol>
<h2>Questions</h2>
${faqHtml(item.faqs)}
<p class="actions"><a class="button buy" href="${item.product}">Order this product</a> <a class="button ghost" href="/compare/index.html">All comparisons</a> <a class="button ghost" href="/samples.html">Request samples</a></p>
${related ? `<h2>Related reading</h2><div class="text-links">${related}</div>` : ''}`,
  })
}

mkdirSync(join(root, 'compare'), { recursive: true })
for (const item of comparisons) write(`compare/${item.slug}.html`, comparisonPage(item))
write(
  'compare/index.html',
  simplePage({
    title: compareIndex.title,
    description: compareIndex.description,
    path: '/compare/index.html',
    h1: compareIndex.h1,
    kicker: 'Buyers guides',
    body: `<p class="lede">${esc(compareIndex.lede)}</p>
<div class="entry-grid">${comparisons
      .map(
        (item) =>
          `<a href="/compare/${item.slug}.html"><strong>${esc(item.h1)}</strong><span>${esc(item.lede)}</span></a>`,
      )
      .join('')}</div>
<h2>Local printing intent</h2>
<div class="goal-grid">${localRanking
      .map(
        (item) =>
          `<a class="goal" href="/${item.slug}.html"><strong>${esc(item.h1)}</strong><span>${esc(item.lede)}</span></a>`,
      )
      .join('')}</div>
<p><a class="button" href="/shop.html">Shop products</a> <a class="button ghost" href="/kits/index.html">Starter kits</a></p>`,
  }),
)

for (const page of localRanking) {
  const sections = page.sections
    .map(([title, text]) => `<li><strong>${esc(title)}</strong><span>${esc(text)}</span></li>`)
    .join('')
  const links = page.links.map(([href, label]) => `<a href="${href}">${esc(label)}</a>`).join('')
  write(
    `${page.slug}.html`,
    simplePage({
      title: `${page.title} | Stevdan Prints`,
      description: page.description,
      path: `/${page.slug}.html`,
      h1: page.h1,
      kicker: page.kicker,
      schemas: [orgSchema()],
      body: `<p class="lede">${esc(page.lede)}</p>
<ol class="steps">${sections}</ol>
<div class="text-links">${links}</div>
<p class="actions"><a class="button buy" href="/shop.html">Shop products</a> <a class="button ghost" href="/compare/index.html">Compare options</a> <a class="button ghost" href="/call.html">We'll call you</a></p>`,
    }),
  )
}

function facilityExamplePage(example) {
  const gallery = example.images
    .map((src, index) => `<img src="${src}" alt="${esc(example.title)} photo ${index + 1}" loading="lazy">`)
    .join('')
  const products = example.products
    .map(([name, href]) => `<a class="shop-card" href="${href}"><strong>${esc(name)}</strong><span>Order this product</span><em class="ready">Open</em></a>`)
    .join('')
  return simplePage({
    title: `${example.title} | Stevdan Prints`,
    description: `${example.title}: facility example photos from Stevdan Prints. Not a named client case study. Order matching products online.`,
    path: `/cases/${example.slug}.html`,
    robots: 'noindex, follow',
    h1: example.title,
    kicker: example.label,
    body: `<p class="lede">${esc(example.text)}</p>
<p class="kit-disclaimer">Facility sample from the Hicksville shop. Named customer stories appear only when the customer asks us to publish them.</p>
<div class="kit-hero-gallery">${gallery}</div>
<h2>Order similar pieces</h2>
<div class="shop-cards">${products}</div>
<p class="actions"><a class="button buy" href="/cases/index.html">All work examples</a> <a class="button ghost" href="/cases/index.html#permission">Request case-study permission</a></p>`,
  })
}

mkdirSync(join(root, 'cases'), { recursive: true })
for (const example of facilityExamples) write(`cases/${example.slug}.html`, facilityExamplePage(example))
const permissionedBlock = permissionedCases.length
  ? `<div class="kit-grid">${permissionedCases
      .map(
        (item) => `<a class="kit-card" href="${item.href}">
      <img src="${item.image}" alt="${esc(item.title)}" loading="lazy">
      <p class="kicker">Customer story</p>
      <strong>${esc(item.title)}</strong>
      <span>${esc(item.text)}</span>
      <em>Read the story</em>
    </a>`,
      )
      .join('')}</div>`
  : `<p class="kit-disclaimer">Customer stories are not listed yet. If you want a finished job shown with your company name and photos, ask the shop and we will publish it after you approve the write-up.</p>`
write(
  'cases/index.html',
  simplePage({
    title: 'Print Work Examples | Stevdan Prints',
    description:
      'Facility print examples from the Hicksville shop: cards, flyers, banners, and stickers. Browse sample work or ask to publish a finished job.',
    path: '/cases/index.html',
    h1: 'Work examples',
    kicker: 'From the shop',
    body: `<p class="lede">Browse facility examples, or ask the shop if you want a finished job published with your company name and photos.</p>
<h2>Customer stories</h2>
${permissionedBlock}
<h2>Facility examples</h2>
<p>These photos show work from the press. They are labeled facility examples, not named client projects.</p>
<div class="kit-grid" id="cms-work">${facilityExamples
      .map(
        (item) => `<a class="kit-card" href="/cases/${item.slug}.html">
      <img src="${item.image}" alt="${esc(item.title)}" loading="lazy">
      <p class="kicker">${esc(item.label)}</p>
      <strong>${esc(item.title)}</strong>
      <span>${esc(item.text)}</span>
      <em>View example</em>
    </a>`,
      )
      .join('')}</div>
<section id="permission" class="shop-path-block">
  <h2>Request permission to publish a job</h2>
  <p>Finished a print job with us and want it on the site? A named story needs the company name, location, quantities, turnaround, and your written approval of the wording and photos.</p>
  <form id="case-permission-form" class="checkout">
    <label><span>Name</span><input name="name" autocomplete="name" required></label>
    <label><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
    <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel" required></label>
    <label><span>Business name</span><input name="business" autocomplete="organization" required></label>
    <label><span>City and state</span><input name="location" placeholder="e.g. Austin, TX" required></label>
    <label><span>Order number or job description</span><textarea name="note" rows="4" required placeholder="Products, quantity, turnaround, results we may mention, and whether photos can appear"></textarea></label>
    <button class="button" type="submit">Email permission request</button>
  </form>
</section>
<p><a class="button ghost" href="/kits/index.html">Browse starter kits</a> <a class="button ghost" href="/shop.html">Shop products</a></p>`,
  }),
)

for (const trade of trades) write(`${trade.slug}.html`, tradePage(trade))

write(
  'new-york-city.html',
  simplePage({
    title: 'Commercial Printing for New York City | Stevdan Prints',
    description:
      'New York City commercial printing from Hicksville. No borough storefront. Cards, signs, menus, and packaging ship to all five boroughs.',
    path: '/new-york-city.html',
    h1: 'Commercial printing for New York City',
    kicker: 'New York City',
    schemas: [orgSchema()],
    body: `<p class="lede">There is no Stevdan facility in Manhattan, Brooklyn, Queens, the Bronx, or Staten Island. Production is based in Hicksville. A city order ships to the address, or you pick it up on Long Island.</p>
<p>${esc(localPromise.support)}</p>
<h2>The five boroughs</h2>
<ul class="steps">
  <li><strong>Queens</strong><span>Closest borough to the Hicksville press. Still a shipment unless you drive to 459 S Broadway. <a href="/queens.html">Queens details</a>.</span></li>
  <li><strong>Brooklyn</strong><span>Cards, menus, banners, and window film ship across the borough line. <a href="/brooklyn.html">Brooklyn details</a>.</span></li>
  <li><strong>Manhattan</strong><span>Office and restaurant jobs ship to the suite or storefront. No same-day courier from a city loft. <a href="/manhattan.html">Manhattan details</a>.</span></li>
  <li><strong>The Bronx</strong><span>Ground shipping from Hicksville. Pickup is not in the Bronx. <a href="/bronx.html">Bronx details</a>.</span></li>
  <li><strong>Staten Island</strong><span>Ground shipping from Hicksville. The ferry is not a delivery route we run. <a href="/staten-island.html">Staten Island details</a>.</span></li>
</ul>
<p>Neighborhood pages for all five boroughs are on the <a href="/nyc-neighborhoods.html">New York City neighborhood list</a>. Each page says the job is printed in Hicksville.</p>
<h2>Products city businesses order</h2>
<div class="goal-grid">${hicksvilleHub.products
      .map((item) => `<a class="goal" href="${item.href}"><strong>${esc(item.name)}</strong><span>${esc(item.text)}</span></a>`)
      .join('')}</div>
<h2>Industries</h2>
<ul class="steps">
  <li><strong><a href="/restaurants.html">Restaurants</a></strong><span>Menus, window film, and table pieces.</span></li>
  <li><strong><a href="/real-estate.html">Real estate</a></strong><span>Listing flyers, postcards, and office window graphics.</span></li>
  <li><strong><a href="/contractors.html">Contractors</a></strong><span>Site banners, crew cards, and posters.</span></li>
  <li><strong><a href="/salons.html">Salons</a></strong><span>Appointment cards and front-window film.</span></li>
</ul>
<p><a class="button" href="/hicksville.html">Hicksville facility</a> <a class="button ghost" href="/long-island.html">Long Island hub</a></p>`,
  }),
)

write(
  'new-york.html',
  simplePage({
    title: 'Printing for New York State | Stevdan Prints',
    description:
      'New York State print orders ship from Hicksville on Long Island. Pickup at our Hicksville facility only. Ground shipping is $8.95 and free at $75.',
    path: '/new-york.html',
    h1: 'Printing for New York State',
    kicker: 'New York',
    body: `<p class="lede">Outside New York City and Long Island, the order still comes from the Hicksville press. There is no second facility upstate. Ground shipping is the same price as a city shipment.</p>
<h2>How the state is served</h2>
<ul class="steps">
  <li><strong>Long Island</strong><span>Nassau and Suffolk can pick up at 459 S Broadway, Hicksville, NY 11801, when the job is ready. That is the only facility pickup. <a href="/long-island.html">Long Island details</a>.</span></li>
  <li><strong>New York City</strong><span>The five boroughs are shipped. There is no borough counter. <a href="/new-york-city.html">New York City details</a>.</span></li>
  <li><strong>Hudson Valley, Albany, Syracuse, Rochester, and Buffalo</strong><span>These orders ship ground. We do not run a truck to those cities. Faster shipping is $18.95 and is a carrier upgrade, not a local route.</span></li>
</ul>
<p>After New York, the same ground service is what reaches the rest of the United States. New York is the first place the press serves because the facility is here.</p>
<p>County and borough pages are on <a href="/new-york-places.html">the New York list</a>. Long Island towns are on the <a href="/long-island-places.html">town list</a>. City neighborhoods are on the <a href="/nyc-neighborhoods.html">neighborhood list</a>. Hicksville is the facility. The boroughs and the upstate regions ship from there.</p>
<p><a class="button" href="/shop.html">See the products</a></p>`,
  }),
)

const placeLinks = nyPlaces.map((place) => `<a href="/${place.slug}.html">${esc(place.h1)}</a>`).join('')
const neighborhoodBySlug = new Map(neighborhoods.map((place) => [place.slug, place]))
const hubNames = new Map([
  ['hicksville', 'Hicksville'],
  ['nassau-county', 'Nassau County'],
  ['suffolk-county', 'Suffolk County'],
  ['queens', 'Queens'],
  ['brooklyn', 'Brooklyn'],
  ['manhattan', 'Manhattan'],
  ['bronx', 'the Bronx'],
  ['staten-island', 'Staten Island'],
  ['long-island', 'Long Island'],
  ['new-york-city', 'New York City'],
  ['farmingdale', 'Farmingdale'],
  ['plainview', 'Plainview'],
  ['oyster-bay', 'Oyster Bay'],
  ['massapequa', 'Massapequa'],
  ['amityville', 'Amityville'],
  ['melville', 'Melville'],
  ['syosset', 'Syosset'],
  ['long-island-city', 'Long Island City'],
  ['williamsburg', 'Williamsburg'],
  ['bushwick', 'Bushwick'],
  ['ridgewood', 'Ridgewood'],
  ['greenpoint', 'Greenpoint'],
])

function placeName(slug) {
  return neighborhoodBySlug.get(slug)?.name || hubNames.get(slug) || slug
}

function neighborhoodTitle(name) {
  const full = `Printing in ${name} | Stevdan Prints`
  if (full.length <= 60) return full
  const short = `${name} Printing | Stevdan Prints`
  if (short.length <= 60) return short
  return `${name} | Stevdan Prints`.slice(0, 60)
}

function neighborhoodDescription(place) {
  const region = neighborhoodRegions[place.region]
  const zipBit = place.zip ? ` ZIP ${place.zip}.` : ''
  const access =
    region.access === 'pickup'
      ? `${place.name} can pick up free in Hicksville or ship.`
      : `${place.name} orders ship from Hicksville. No local counter.`
  let description = `Commercial printing for ${place.name}, ${region.label}.${zipBit} ${access} Ground is $8.95 and free at $75.`
  if (description.length < 120) {
    description = `${description} Cards, menus, banners, and window film print at that facility.`
  }
  if (description.length < 120) {
    description = `${description} Call (646) 796-8947.`
  }
  if (description.length > 160) {
    description = `Printing for ${place.name}, ${region.label}. ${access} Ground shipping is $8.95 and free at $75.`
  }
  if (description.length > 160) description = `${description.slice(0, 157).replace(/\s+\S*$/, '')}.`
  if (description.length < 120) description = `${description} The press is at 459 S Broadway.`
  return description
}

function neighborhoodsIn(region) {
  return neighborhoods.filter((place) => place.region === region)
}

function neighborhoodLinkList(region) {
  return neighborhoodsIn(region)
    .map((place) => `<a href="/${place.slug}.html">${esc(place.name)}</a>`)
    .join('')
}

function neighborhoodPage(place) {
  const region = neighborhoodRegions[place.region]
  const title = neighborhoodTitle(place.name)
  const description = neighborhoodDescription(place)
  const path = `/${place.slug}.html`
  const pickup = region.access === 'pickup'
  const accessLede = pickup
    ? `${place.name} is in Nassau County. The job is printed at 459 S Broadway, Hicksville, NY 11801. Pickup there is free when the order is ready, or the job can ship to a ${place.name} address.`
    : `${place.name} is in ${region.label}. There is no Stevdan counter there. The job is printed in Hicksville and shipped to the address, or someone can drive to 459 S Broadway for pickup.`
  const faqs = [
    [
      `Is there a Stevdan print shop in ${place.name}?`,
      `No. Production and pickup are only at 459 S Broadway, Hicksville, NY 11801. There is no second facility in ${place.name}.`,
    ],
    [
      `Can ${/^[aeiou]/i.test(place.name) && !/^uni/i.test(place.name) ? 'an' : 'a'} ${place.name} order be picked up?`,
      pickup
        ? `Yes. Pickup at the Hicksville facility is free when the job is ready. Call (646) 796-8947 before you drive. Hours are on the Google listing.`
        : `Pickup is only in Hicksville, at 459 S Broadway. Most ${place.name} jobs ship instead. Ground shipping is $8.95 and free when the print total is $75.`,
    ],
    [
      `How much is shipping to ${place.name}?`,
      `Ground shipping is $8.95 and free at a $75 print total. Faster shipping is $18.95 and is a carrier upgrade, not a local van.`,
    ],
  ]
  const nearby = place.nearby
    .map((slug) => `<a href="/${slug}.html">${esc(placeName(slug))}</a>`)
    .join(' · ')
  const zipLine = place.zip ? ` The ZIP often used for ${place.name} is ${place.zip}.` : ''
  const crumb = crumbs([
    { name: 'Home', path: '/' },
    { name: region.hubName, path: region.hub },
    { name: place.name, path },
  ])
  const service = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `Commercial printing for ${place.name}`,
    serviceType: 'Commercial printing',
    provider: { '@id': `${SITE}/#organization` },
    areaServed: { '@type': 'Place', name: `${place.name}, ${region.label}, New York` },
    description,
  }
  return shell(
    {
      title,
      description,
      path,
      robots: 'noindex, follow',
      schemas: [crumb.schema, service, faqSchema(faqs)],
    },
    `${crumb.html}
<article class="wrap sheet">
  <p class="kicker" data-reveal="rise">${esc(region.label)}</p>
  <h1 data-reveal="line">Printing for ${esc(place.name)}</h1>
  <p class="lede">${esc(place.about)}${esc(zipLine)}</p>
  <p>${esc(accessLede)}</p>
  <h2>What ${esc(place.name)} orders</h2>
  <p>${esc(place.work)}</p>
  <h2>How the job gets to ${esc(place.name)}</h2>
  <ul class="steps">
    <li><strong>Printed in Hicksville</strong><span>Cards, flyers, banners, stickers, and window film are produced at the one facility. The product page shows the price before checkout.</span></li>
    <li><strong>${pickup ? 'Pickup or ship' : 'Ship, or drive to Hicksville'}</strong><span>${pickup ? `Nassau customers often pick up at 459 S Broadway. Shipping is also available if the job should arrive at a ${esc(place.name)} address.` : `Ground shipping is $8.95 and free at $75. Faster shipping is $18.95. A Stevdan van does not run a route to ${esc(place.name)}.`}</span></li>
    <li><strong>File check</strong><span>Upload a PDF, PNG, or JPG. If bleed is missing, the facility emails before the job goes on press.</span></li>
  </ul>
  <h2>Order a product</h2>
  <div class="text-links">
    <a href="/business-cards.html">Business cards</a>
    <a href="/flyers.html">Flyers</a>
    <a href="/postcards.html">Postcards</a>
    <a href="/banners.html">Banners</a>
    <a href="/window-graphics.html">Window graphics</a>
    <a href="/stickers.html">Stickers</a>
  </div>
  <h2>Questions about printing for ${esc(place.name)}</h2>
  ${faqHtml(faqs)}
  <h2>Nearby places</h2>
  <p>${nearby}</p>
  <p><a href="${region.hub}">${esc(region.hubName)}</a> · <a href="${region.directory}">${esc(region.directoryName)}</a> · <a href="/hicksville.html">Hicksville facility</a> · <a href="/shop.html">Shop</a></p>
  <p>Call <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a>. Read the <a href="/policies.html">proof and reprint policy</a>.</p>
</article>`,
  )
}

for (const place of nyPlaces) {
  if (place.slug === 'hicksville' || place.slug === 'nassau-county') continue
  const points = place.points
    .map(([title, text]) => `<li><strong>${esc(title)}</strong><span>${esc(text)}</span></li>`)
    .join('')
  const regionKey = place.slug === 'suffolk-county' ? 'suffolk' : place.slug
  const localList = neighborhoodRegions[regionKey]
    ? `<h2>${esc(neighborhoodRegions[regionKey].label)} places</h2>
<div class="text-links answers-index">${neighborhoodLinkList(regionKey)}</div>`
    : ''
  write(
    `${place.slug}.html`,
    simplePage({
      title: place.title,
      description: place.description,
      path: `/${place.slug}.html`,
      h1: place.h1,
      kicker: place.kicker,
      robots: place.seoIndex === false ? 'noindex, follow' : 'index, follow',
      body: `<p class="lede">${esc(place.lede)}</p>
<ul class="steps">${points}</ul>
${localList}
<p>Order from the <a href="/shop.html">product list</a>. Read the <a href="/policies.html">proof and reprint policy</a>. The shop phone is <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a>.</p>
<p><a href="/new-york-places.html">All New York places</a> · <a href="/long-island-places.html">Long Island towns</a> · <a href="/nyc-neighborhoods.html">NYC neighborhoods</a> · <a href="/hicksville.html">Hicksville facility</a></p>`,
    }),
  )
}

for (const place of neighborhoods) write(`${place.slug}.html`, neighborhoodPage(place))

function placeListSchema(name, places) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    numberOfItems: places.length,
    itemListElement: places.map((place, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: place.name,
      url: `${SITE}/${place.slug}.html`,
    })),
  }
}

function directorySection(regionKey) {
  const region = neighborhoodRegions[regionKey]
  const heading = region.label === 'the Bronx' ? 'The Bronx' : region.label
  return `<h2>${esc(heading)}</h2>
<div class="text-links answers-index">${neighborhoodLinkList(regionKey)}</div>`
}

write(
  'long-island-places.html',
  simplePage({
    title: 'Long Island Town Printing | Stevdan Prints',
    description:
      'Long Island town and hamlet printing from Hicksville. Nassau can pick up at 459 S Broadway. Suffolk jobs ship. Every listed place has its own page.',
    path: '/long-island-places.html',
    h1: 'Long Island towns we print for',
    kicker: 'Long Island',
    schemas: [placeListSchema('Long Island towns', neighborhoods.filter((place) => place.region === 'nassau' || place.region === 'suffolk'))],
    body: `<p class="lede">Nassau and Suffolk towns do not each have a Stevdan counter. Every order is printed at 459 S Broadway, Hicksville. Nassau can pick up there. Suffolk usually ships.</p>
<p><a href="/nassau-county.html">Nassau County</a> · <a href="/suffolk-county.html">Suffolk County</a> · <a href="/long-island.html">Long Island hub</a> · <a href="/hicksville.html">Hicksville facility</a></p>
${directorySection('nassau')}
${directorySection('suffolk')}
<p>New York City neighborhoods are on the <a href="/nyc-neighborhoods.html">city list</a>.</p>`,
  }),
)

write(
  'nyc-neighborhoods.html',
  simplePage({
    title: 'NYC Neighborhood Printing | Stevdan Prints',
    description:
      'New York City neighborhood printing ships from Hicksville. Manhattan, Brooklyn, Queens, the Bronx, and Staten Island have no borough counter.',
    path: '/nyc-neighborhoods.html',
    h1: 'New York City neighborhoods we print for',
    kicker: 'New York City',
    schemas: [placeListSchema('New York City neighborhoods', neighborhoods.filter((place) => place.region !== 'nassau' && place.region !== 'suffolk'))],
    body: `<p class="lede">A neighborhood page names the place and says how the job arrives. Production stays in Hicksville. City orders ship, or someone drives to 459 S Broadway for pickup.</p>
<p><a href="/new-york-city.html">New York City hub</a> · <a href="/queens.html">Queens</a> · <a href="/brooklyn.html">Brooklyn</a> · <a href="/manhattan.html">Manhattan</a> · <a href="/bronx.html">Bronx</a> · <a href="/staten-island.html">Staten Island</a></p>
${directorySection('queens')}
${directorySection('brooklyn')}
${directorySection('manhattan')}
${directorySection('bronx')}
${directorySection('staten-island')}
<p>Long Island towns are on the <a href="/long-island-places.html">Long Island list</a>.</p>`,
  }),
)

function hicksvilleHubPage() {
  const hub = hicksvilleHub
  const productCards = hub.products
    .map(
      (item) =>
        `<a class="goal" href="${item.href}"><strong>${esc(item.name)}</strong><span>${esc(item.text)}</span></a>`,
    )
    .join('')
  const industries = hub.industries
    .map(([href, name, text]) => `<li><strong><a href="${href}">${esc(name)}</a></strong><span>${esc(text)}</span></li>`)
    .join('')
  const process = hub.process
    .map(([title, text]) => `<li><strong>${esc(title)}</strong><span>${esc(text)}</span></li>`)
    .join('')
  const nearby = hub.nearby.map(([href, name]) => `<a href="${href}">${esc(name)}</a>`).join(' · ')
  return simplePage({
    title: hub.title,
    description: hub.description,
    path: hub.path,
    h1: hub.h1,
    kicker: hub.kicker,
    schemas: [orgSchema(), faqSchema(hub.faqs)],
    body: `<p class="lede">${esc(hub.lede)}</p>
<p>${esc(localPromise.support)}</p>
<div class="photo-set" data-photo-set>
  <img class="photo-main" src="${hub.image}" alt="${esc(hub.imageAlt)}">
</div>
<p class="trust-line">Address: ${SHOP.street}, ${SHOP.city}, ${SHOP.region} ${SHOP.postal} · <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a> · Free pickup when the job is ready · Ground shipping nationwide</p>
<div class="actions">
  <a class="button buy" href="/shop.html">Shop products</a>
  <a class="button ghost" href="/design.html">Get design help</a>
</div>
<h2>What we print in Hicksville</h2>
<div class="goal-grid">${productCards}</div>
<h2>Local industries</h2>
<ul class="steps">${industries}</ul>
<h2>How a Hicksville order works</h2>
<ol class="steps">${process}</ol>
<h2>Artwork and proofing</h2>
<p>Upload a print-ready PDF, PNG, or JPG on the product page. Choose no separate proof, a PDF proof, or a design review. A press error is reprinted. A mistake in the file is a new order. Read <a href="/proofing.html">how proofing works</a> and the <a href="/policies.html">proof and reprint policy</a>.</p>
<p>Useful guides: <a href="/guides/print-ready-pdf.html">print-ready PDF</a>, <a href="/guides/business-card-bleed.html">business card bleed</a>, <a href="/guides/brochure-folds.html">brochure folds</a>, <a href="/guides/banner-sizes.html">banner sizes</a>.</p>
<h2>Nearby areas</h2>
<p>${nearby}</p>
<h2>Questions about Hicksville printing</h2>
${faqHtml(hub.faqs)}
<p><a class="button" href="/shop.html">Start a print order</a> <a class="button ghost" href="${SHOP.maps}">Open the Google listing</a></p>`,
  })
}

function hicksvilleProductPage(page) {
  const guideLinks = page.guides
    .map((slug) => guides.find((guide) => guide.slug === slug))
    .filter(Boolean)
    .map((guide) => `<a href="/guides/${guide.slug}.html">${esc(guide.h1)}</a>`)
    .join('')
  const secondary = page.secondaryHref
    ? `<a class="button ghost" href="${page.secondaryHref}">Related product</a>`
    : ''
  return simplePage({
    title: page.title,
    description: page.description,
    path: page.path,
    canonicalPath: page.productHref,
    robots: 'noindex, follow',
    h1: page.h1,
    kicker: page.kicker,
    schemas: [orgSchema(), faqSchema(page.faqs)],
    body: `<p class="lede">${esc(page.lede)}</p>
<div class="photo-set" data-photo-set>
  <img class="photo-main" src="${page.image}" alt="${esc(page.imageAlt)}">
</div>
<p class="trust-line">Printed at ${SHOP.street}, ${SHOP.city}, ${SHOP.region} ${SHOP.postal}. Pickup is free when ready. Shipping is nationwide.</p>
<div class="actions">
  <a class="button buy" href="${page.productHref}">Order this product</a>
  ${secondary}
  <a class="button ghost" href="/hicksville.html">Hicksville hub</a>
</div>
<h2>Who this page is for</h2>
<p>${esc(page.forWho)}</p>
<h2>Options and pricing</h2>
<p>${esc(page.options)}</p>
<h2>Production and delivery</h2>
<p>${esc(page.process)}</p>
<h2>${esc(page.example.label)}</h2>
<p><strong>${esc(page.example.title)}</strong> ${esc(page.example.text)} <a href="${page.example.href}">See related industry page</a>.</p>
<h2>Guides</h2>
<div class="text-links">${guideLinks}</div>
<h2>Questions</h2>
${faqHtml(page.faqs)}
<p>Also see <a href="/nassau-county.html">Nassau County</a>, <a href="/long-island.html">Long Island</a>, and <a href="/new-york-city.html">New York City</a>.</p>`,
  })
}

function nassauHubPage() {
  const hub = nassauHub
  return simplePage({
    title: hub.title,
    description: hub.description,
    path: hub.path,
    h1: hub.h1,
    kicker: hub.kicker,
    schemas: [orgSchema()],
    body: `<p class="lede">${esc(hub.lede)}</p>
<p>Business cards, brochures, flyers, signs, window graphics, packaging, labels, menus, and direct-mail pieces are printed at the Hicksville facility and available for Nassau pickup.</p>
<h2>Start with a Hicksville product page</h2>
<div class="goal-grid">${hicksvilleHub.products
      .map((item) => `<a class="goal" href="${item.href}"><strong>${esc(item.name)}</strong><span>${esc(item.text)}</span></a>`)
      .join('')}</div>
<h2>Pickup versus shipping</h2>
<ul class="steps">
  <li><strong>Pickup at our Hicksville facility</strong><span>Mineola, Garden City, Westbury, Bethpage, Hicksville, and nearby towns can collect at 459 S Broadway when the ticket is ready.</span></li>
  <li><strong>Ship inside Nassau</strong><span>Ground is $8.95 and free at a $75 print total. Faster shipping is $18.95.</span></li>
  <li><strong>One facility</strong><span>There is one printing facility, at 459 S Broadway in Hicksville. Town pages explain pickup or shipping for that place. They are not separate shops.</span></li>
</ul>
<h2>Nassau towns</h2>
<div class="text-links answers-index">${neighborhoodLinkList('nassau')}<a href="/hicksville.html">Hicksville</a></div>
<h2>Industries we print for in Nassau</h2>
<ul class="steps">${hicksvilleHub.industries
      .map(([href, name, text]) => `<li><strong><a href="${href}">${esc(name)}</a></strong><span>${esc(text)}</span></li>`)
      .join('')}</ul>
<p><a class="button" href="/hicksville.html">Hicksville commercial printing</a> <a class="button ghost" href="/shop.html">Full catalog</a></p>
<p><a href="/long-island.html">Long Island hub</a> · <a href="/long-island-places.html">Long Island towns</a> · <a href="/queens.html">Queens</a> · <a href="/new-york-city.html">New York City</a></p>`,
  })
}

write('hicksville.html', hicksvilleHubPage())
for (const page of hicksvilleProducts) write(`hicksville/${page.slug}.html`, hicksvilleProductPage(page))
write('nassau-county.html', nassauHubPage())

write(
  'new-york-places.html',
  simplePage({
    title: 'New York Print Places | Stevdan Prints',
    description:
      'Hicksville is the printing facility. Nassau can pick up there. Long Island towns and New York City neighborhoods each have a page that says how the job arrives.',
    path: '/new-york-places.html',
    h1: 'New York places we print for',
    kicker: 'New York',
    body: `<p class="lede">Hicksville is the only facility. Nassau can drive there. Suffolk, New York City, and the rest of New York are shipments from that facility unless someone picks up in Hicksville.</p>
<p><a href="/hicksville.html">Commercial printing in Hicksville</a> is the main local landing page. Product pages for Hicksville cards, brochures, signs, packaging, and direct mail live under that hub.</p>
<p><a href="/long-island-places.html">Long Island towns and hamlets</a> · <a href="/nyc-neighborhoods.html">New York City neighborhoods</a></p>
<div class="text-links answers-index">${placeLinks}<a href="/long-island.html">Long Island</a><a href="/new-york-city.html">New York City</a><a href="/new-york.html">New York State</a></div>`,
  }),
)


function marketPage(market) {
  const path = `/markets/${market.slug}.html`
  const uses = market.uses
    .map(([name, text]) => `<li><strong>${esc(name)}</strong><span>${esc(text)}</span></li>`)
    .join('')
  const related = usMarkets
    .filter((item) => item.slug !== market.slug)
    .slice(0, 6)
    .map((item) => `<a href="/markets/${item.slug}.html">${esc(item.city)}, ${esc(item.region)}</a>`)
    .join('')
  return simplePage({
    title: market.title,
    description: market.description,
    path,
    robots: 'noindex, follow',
    h1: market.h1,
    kicker: `${market.city}, ${market.region}`,
    schemas: [faqSchema(market.faqs)],
    body: `<p class="lede">${esc(market.lede)}</p>
<p>${esc(market.angle)}</p>
<dl class="specs">
  <div><dt>Production</dt><dd>Printed at Stevdan Prints in Hicksville, New York. There is no local storefront in ${esc(market.city)}.</dd></div>
  <div><dt>Shipping</dt><dd>Ground shipping is $8.95 nationwide and free when the print total reaches $75. Faster shipping is $18.95.</dd></div>
  <div><dt>Catalog</dt><dd>Business cards, postcards, flyers, brochures, booklets, stickers, labels, posters, banners, letterhead, and envelopes.</dd></div>
  <div><dt>Ordering</dt><dd>Choose a product, upload a PDF, PNG, or JPG, set the options, and ship to a U.S. address.</dd></div>
</dl>
<h2>What ${esc(market.city)} buyers usually order</h2>
<ul class="steps">${uses}</ul>
<h2>Start with a product</h2>
<div class="text-links">
  <a href="/business-cards.html">Business cards</a>
  <a href="/flyers.html">Flyers</a>
  <a href="/postcards.html">Postcards</a>
  <a href="/digital/brochures.html">Brochures</a>
  <a href="/stickers.html">Stickers and labels</a>
  <a href="/posters.html">Posters</a>
  <a href="/banners.html">Banners</a>
  <a href="/stationery.html">Letterhead</a>
</div>
<h2>Support before you upload</h2>
<div class="text-links">
  <a href="/nationwide-printing.html">Nationwide commercial printing</a>
  <a href="/shipping.html">Shipping details</a>
  <a href="/how-it-works.html">How ordering works</a>
  <a href="/proofing.html">Proofing</a>
  <a href="/answers/index.html">Printing answers</a>
</div>
${faqHtml(market.faqs)}
<h2>Other U.S. markets</h2>
<div class="text-links">${related}<a href="/markets/index.html">All market pages</a></div>
<p><a class="button" href="/shop.html">Shop products</a> <a class="button ghost" href="/nationwide-printing.html">Nationwide printing</a> <a class="button ghost" href="/call.html">Talk to the facility</a></p>`,
  })
}

mkdirSync(join(root, 'markets'), { recursive: true })
for (const market of usMarkets) write(`markets/${market.slug}.html`, marketPage(market))

write(
  'markets/index.html',
  simplePage({
    title: 'U.S. Print Market Pages | Stevdan Prints',
    description:
      'Browse major U.S. market pages for nationwide commercial printing from Stevdan Prints. Every market ships from Hicksville, New York.',
    path: '/markets/index.html',
    robots: 'noindex, follow',
    h1: 'U.S. markets we ship commercial print to',
    kicker: 'Nationwide markets',
    body: `<p class="lede">These pages help buyers in major U.S. cities understand how nationwide ordering works. Production stays in Hicksville, New York. There is no second facility network.</p>
<p>Use a market page when you need city-specific shipping context, then open a product page to upload artwork and place the order.</p>
<div class="text-links answers-index">${usMarkets
      .map((market) => `<a href="/markets/${market.slug}.html">${esc(market.city)}, ${esc(market.region)}</a>`)
      .join('')}</div>
<h2>Core products for every market</h2>
<div class="text-links">
  <a href="/business-cards.html">Business cards</a>
  <a href="/flyers.html">Flyers</a>
  <a href="/postcards.html">Postcards</a>
  <a href="/digital/brochures.html">Brochures</a>
  <a href="/stickers.html">Stickers and labels</a>
  <a href="/posters.html">Posters</a>
  <a href="/banners.html">Banners</a>
  <a href="/stationery.html">Letterhead</a>
</div>
<p><a class="button" href="/nationwide-printing.html">Nationwide commercial printing</a> <a class="button ghost" href="/shop.html">Shop products</a> <a class="button ghost" href="/shipping.html">Shipping</a></p>`,
  }),
)

write(
  'corporate.html',
  simplePage({
    title: 'Corporate Print Rep | Stevdan Prints',
    description:
      'A Stevdan rep takes corporate print jobs: repeat orders, messy files, and multi-product runs. Leave a number and we call you.',
    path: '/corporate.html',
    h1: 'Hand the headache to a rep',
    kicker: 'Corporate',
    body: `<p class="lede">Repeat jobs, several products, or a file that is a mess. A Stevdan rep takes it and calls you.</p>
<p>Corporate rep requests get a reply within one business day during shop hours. For a faster call, use <a href="/call.html">We'll call you</a>.</p>
<form id="corporate-form" class="checkout">
  <label><span>Company</span><input name="company" autocomplete="organization" required></label>
  <label><span>Your name</span><input name="name" autocomplete="name" required></label>
  <label><span>Work email</span><input name="email" type="email" autocomplete="email" required></label>
  <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel" required></label>
  <label><span>What should the rep handle?</span><textarea name="note" rows="4" required></textarea></label>
  <p id="corporate-status" class="error" role="alert"></p>
  <button class="button" type="submit">Ask for a rep</button>
</form>
<p><a class="button ghost" href="/wholesale.html">Business accounts and wholesale</a> <a class="button ghost" href="/call.html">Request a callback</a></p>`,
  }),
)

write(
  'call.html',
  (() => {
    const callCrumb = crumbs([
      { name: 'Home', path: '/' },
      { name: 'Call Stevdan Prints', path: '/call.html' },
    ])
    return shell(
    {
      title: 'Call Stevdan Prints | (646) 796-8947 Print Shop',
      description:
        'Call Stevdan Prints at (646) 796-8947 for printing help, or leave your number for a callback about files, rush jobs, pickup, and nationwide orders.',
      path: '/call.html',
      schemas: [
        callCrumb.schema,
        orgSchema(),
        {
          '@context': 'https://schema.org',
          '@type': 'ContactPage',
          name: 'Call Stevdan Prints',
          url: `${SITE}/call.html`,
          description:
            'Call Stevdan Prints at (646) 796-8947 or request a callback for print files, rush jobs, pickup, and nationwide orders.',
          mainEntity: { '@id': `${SITE}/#organization` },
        },
      ],
    },
    `${callCrumb.html}
<section class="call-page wrap">
  <article class="call-desk-panel call-page-panel">
    <header class="call-desk-hero">
      <span class="call-desk-icon" aria-hidden="true">☎</span>
      <p class="call-desk-eyebrow">Stevdan Prints · Hicksville</p>
      <h1>Call Stevdan Prints for printing.</h1>
      <p class="call-desk-lead">Dial <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a>, or leave your number. A person rings you within a minute during shop hours.</p>
      <div class="call-desk-pills">
        <span>No hold</span>
        <span>Phone or email</span>
        <span>Ships nationwide</span>
      </div>
    </header>
    <div class="call-desk-body">
      <div class="call-desk-bubble">
        <p>Why wait? We'll call you. Need a paper stock, a rush, a file check, or what's on press tonight? Leave your number. A person at Stevdan Prints rings you in a minute. Send opens your email to the facility with your details.</p>
      </div>
      <div class="call-desk-modes" role="group" aria-label="How to reach us">
        <a class="call-desk-mode" href="tel:${SHOP.phoneTel}">Call us now</a>
        <span class="call-desk-mode is-active" aria-current="page">We'll call you</span>
      </div>
      <form id="call-page-form" class="call-desk-form">
        <label class="sr" for="call-page-name">Name</label>
        <input id="call-page-name" name="name" autocomplete="name" placeholder="Your name" required>
        <div class="call-desk-row">
          <label class="sr" for="call-page-phone">Phone</label>
          <input id="call-page-phone" name="phone" type="tel" autocomplete="tel" placeholder="Drop your number" required>
          <button class="call-desk-send" type="submit">Send</button>
        </div>
        <label class="sr" for="call-page-note">What do you need?</label>
        <textarea id="call-page-note" name="note" rows="3" placeholder="What should we call about? (optional)"></textarea>
        <p id="call-page-status" class="call-desk-status" role="status"></p>
      </form>
      <p class="call-desk-direct">Prefer to dial? <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a> · <a href="mailto:${EMAIL}">${EMAIL}</a></p>
    </div>
  </article>
</section>`,
  )
  })(),
)

write(
  'policies.html',
  simplePage({
    title: 'Proof and Reprint Policy | Stevdan Prints',
    description:
      'Stevdan Prints checks the file before printing. A press error is reprinted. A mistake in your file is not. Cash is due on delivery.',
    path: '/policies.html',
    h1: 'Proof, reprint, and payment',
    kicker: 'Policies',
    body: `<p class="lede">These are the rules for the file, a reprint, and payment. For the three proof modes, see <a href="/proofing.html">how proofing works</a>.</p>
<h2>File check</h2>
<p>After you place the order, we check the file for size, bleed, and a cut path when the product needs one. If the file is not ready, we email you before it goes on press. On the no-separate-proof path, that facility check is the gate. On PDF proof or design review, production waits for your approval.</p>
<h2>Reprint</h2>
<p>If the printed piece does not match the file because of a press error, we reprint it. If the file itself has the mistake, such as a wrong phone number, missing bleed, or type in the cut area, that reprint is a new order.</p>
<h2>Who prints it</h2>
<p>Stevdan Prints, Inc. prints the work at 459 S Broadway, Hicksville, NY 11801, and ships it to U.S. addresses. The layouts on each product page are starting points. Your upload replaces them.</p>
<h2>Payment and delivery</h2>
<p>Pay cash on delivery or cash at pickup. We email you when a shipped order leaves, or when a pickup order is ready. Call (646) 796-8947 if you need help with payment.</p>
<h2>Escalation contacts</h2>
<p>For live job issues, press mismatches, or shipping damage: call <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a> or email <a href="mailto:${EMAIL}">${EMAIL}</a>. Operating targets for production and response times are published on <a href="/operations.html">capacity, QC, and turnaround</a>.</p>
<p><a class="button" href="/shop.html">Order now</a> <a class="button ghost" href="/operations.html">Service targets</a></p>`,
  }),
)

function parseFrontmatter(raw) {
  if (!raw.startsWith('---')) return { data: {}, body: raw }
  const end = raw.indexOf('\n---', 3)
  const block = raw.slice(3, end)
  const body = raw.slice(end + 4).replace(/^\n/, '')
  const data = {}
  let list = null
  for (const line of block.split('\n')) {
    if (line.startsWith('  - ')) {
      if (list) list.push(line.slice(4).trim().replace(/^"|"$/g, ''))
      continue
    }
    const match = line.match(/^([A-Za-z]+):\s*(.*)$/)
    if (!match) continue
    const value = match[2].trim()
    if (!value) {
      data[match[1]] = []
      list = data[match[1]]
      continue
    }
    list = null
    data[match[1]] = value.replace(/^"|"$/g, '')
  }
  return { data, body }
}

function rewriteEducationUrl(url) {
  if (url === '/blog' || url === '/blog/') return '/blog/index.html'
  if (url.startsWith('/blog/')) {
    const slug = url.replace(/^\/blog\//, '').replace(/\/$/, '')
    return `/education/${slug}.html`
  }
  if (url.startsWith('/category/')) {
    const category = url.replace(/^\/category\//, '').replace(/\/$/, '')
    return `/education/index.html#category-${category}`
  }
  return url
}

function inlineMd(text) {
  const tokens = []
  const stash = (html) => {
    tokens.push(html)
    return `\u0000${tokens.length - 1}\u0000`
  }
  let source = text
  source = source.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, url) => {
    if (!/^https?:\/\//.test(url) && !url.startsWith('/')) return esc(alt)
    return stash(`<img src="${esc(url)}" alt="${esc(alt)}">`)
  })
  source = source.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    if (!/^https?:\/\//.test(url) && !url.startsWith('/')) return esc(label)
    const href = rewriteEducationUrl(url)
    return stash(`<a href="${esc(href)}">${esc(label)}</a>`)
  })
  let safe = esc(source)
  safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  safe = safe.replace(/\*([^*]+)\*/g, '<em>$1</em>')
  return safe.replace(/\u0000(\d+)\u0000/g, (_, index) => tokens[Number(index)])
}

function markdownToHtml(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  let index = 0
  while (index < lines.length && !lines[index].trim()) index += 1
  if (lines[index]?.startsWith('# ')) index += 1
  const out = []
  let list = null
  const closeList = () => {
    if (!list) return
    out.push(list === 'ul' ? '</ul>' : '</ol>')
    list = null
  }
  for (; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line) {
      closeList()
      continue
    }
    if (line.startsWith('### ')) {
      closeList()
      out.push(`<h3>${inlineMd(line.slice(4))}</h3>`)
      continue
    }
    if (line.startsWith('## ')) {
      closeList()
      out.push(`<h2>${inlineMd(line.slice(3))}</h2>`)
      continue
    }
    if (line.startsWith('# ')) {
      closeList()
      out.push(`<h2>${inlineMd(line.slice(2))}</h2>`)
      continue
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      if (list !== 'ul') {
        closeList()
        out.push('<ul>')
        list = 'ul'
      }
      out.push(`<li>${inlineMd(line.slice(2))}</li>`)
      continue
    }
    if (/^\d+\. /.test(line)) {
      if (list !== 'ol') {
        closeList()
        out.push('<ol>')
        list = 'ol'
      }
      out.push(`<li>${inlineMd(line.replace(/^\d+\. /, ''))}</li>`)
      continue
    }
    closeList()
    out.push(`<p>${inlineMd(line)}</p>`)
  }
  closeList()
  return out.join('\n')
}

function orderHref(text) {
  const value = text.toLowerCase()
  const pairs = [
    ['business card', '/business-cards.html'],
    ['postcard', '/postcards.html'],
    ['brochure', '/digital/brochures.html'],
    ['flyer', '/flyers.html'],
    ['poster', '/posters.html'],
    ['sticker', '/stickers.html'],
    ['label', '/stickers.html'],
    ['banner', '/banners.html'],
    ['yard sign', '/banners.html'],
    ['window', '/window-graphics.html'],
    ['signage', '/banners.html'],
    ['packag', '/packaging.html'],
    ['box', '/packaging.html'],
    ['envelope', '/digital/envelopes.html'],
    ['letterhead', '/stationery.html'],
    ['stationery', '/stationery.html'],
    ['menu', '/flyers.html'],
    ['invitation', '/postcards.html'],
    ['wedding', '/postcards.html'],
    ['escort', '/postcards.html'],
    ['ticket', '/postcards.html'],
    ['save the date', '/postcards.html'],
  ]
  return pairs.find(([word]) => value.includes(word))?.[1] || '/shop.html'
}

function educationCoverPath(slug, image) {
  if (image && image.startsWith('/images/blog/')) return image
  return `/images/blog/${slug}.svg`
}

function formatEducationDate(value) {
  const date = new Date(`${value}T12:00:00Z`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

function stripHotlinkedImages(markdown) {
  return markdown
    .replace(/!\[[^\]]*\]\(https?:\/\/[^)]+\)\s*/g, '')
    .replace(/^\*[^*\n]+education[^*\n]*\*\s*$/gim, '')
}

function productFigure(post) {
  const href = orderHref(`${post.title} ${post.description} ${post.category}`)
  const slug = href.replace(/^\//, '').replace(/\.html$/, '').split('/').pop()
  const product = products.find((item) => item.slug === slug)
  const photos = product ? productPhotos(product.slug) : []
  if (!photos.length) return ''
  const alt = `${product.name} printed by Stevdan Prints — related to ${post.title}`
  return `<figure class="lesson-product">
  <img src="${photos[0]}" alt="${esc(alt)}" width="1200" height="800" loading="lazy" decoding="async">
  <figcaption><a href="${href}">Shop ${esc(product.name)}</a> related to this guide.</figcaption>
</figure>`
}

function educationPosts() {
  if (educationCache) return educationCache
  const dir = join(root, 'content', 'education')
  educationCache = readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .map((name) => {
      const slug = name.replace(/\.md$/, '')
      const { data, body } = parseFrontmatter(readFileSync(join(dir, name), 'utf8'))
      const image = educationCoverPath(slug, data.image)
      const imageAlt =
        data.imageAlt || `${data.title || slug} — Stevdan Prints print education guide`
      const keywords = Array.isArray(data.keywords) ? data.keywords.filter(Boolean) : []
      return {
        slug,
        title: data.title || slug,
        description: data.description || '',
        category: data.categoryName || 'Print education',
        categorySlug: data.category || 'print-education',
        date: data.date || '2024-01-01',
        author: data.author || 'Stevdan Prints Education Team',
        keywords,
        image,
        imageAlt,
        html: markdownToHtml(stripHotlinkedImages(body)),
      }
    })
    .sort((a, b) => a.title.localeCompare(b.title))
  return educationCache
}

const educationDir = join(root, 'education')
mkdirSync(educationDir, { recursive: true })
const educationRecords = educationPosts().map((post, index, posts) => {
  const path = `/education/${post.slug}.html`
  const related = posts.filter((item) => item.category === post.category && item.slug !== post.slug).slice(0, 3)
  const relatedHtml = related
    .map(
      (item) =>
        `<a class="edu-card" href="/education/${item.slug}.html"><img src="${item.image}" alt="${esc(item.imageAlt)}" width="1200" height="630" loading="lazy" decoding="async"><span>${esc(item.title)}</span></a>`,
    )
    .join('')
  const crumb = crumbs([
    { name: 'Home', path: '/' },
    { name: 'Blog', path: '/blog/index.html' },
    { name: post.title, path },
  ])
  const imageUrl = `${SITE}${post.image}`
  const orderPath = orderHref(`${post.title} ${post.description} ${post.category}`)
  write(
    `education/${post.slug}.html`,
    shell(
      {
        title: seoTitle(post.title),
        description: seoDescription(post.description),
        path,
        robots: 'noindex, follow',
        image: post.image,
        imageAlt: post.imageAlt,
        ogType: 'article',
        schemas: [
          crumb.schema,
          {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.title,
            description: post.description,
            image: {
              '@type': 'ImageObject',
              url: imageUrl,
              contentUrl: imageUrl,
              caption: post.imageAlt,
              width: 1200,
              height: 630,
            },
            datePublished: post.date,
            dateModified: post.date,
            author: { '@type': 'Organization', name: post.author },
            publisher: {
              '@type': 'Organization',
              name: SITE_NAME,
              url: SITE,
              logo: { '@type': 'ImageObject', url: `${SITE}/favicon.svg` },
            },
            mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE}${path}` },
            keywords: post.keywords.join(', '),
            articleSection: post.category,
            inLanguage: 'en-US',
            isPartOf: { '@type': 'Blog', name: 'Stevdan Prints Print Education', url: `${SITE}/blog/index.html` },
          },
        ],
      },
      `${crumb.html}
<article class="wrap sheet lesson" itemscope itemtype="https://schema.org/BlogPosting">
  <p class="kicker">${esc(post.category)}</p>
  <h1 itemprop="headline">${esc(post.title)}</h1>
  <p class="lesson-meta"><time datetime="${esc(post.date)}" itemprop="datePublished">${esc(formatEducationDate(post.date))}</time> · ${esc(post.author)}</p>
  <figure class="lesson-cover">
    <img src="${post.image}" alt="${esc(post.imageAlt)}" width="1200" height="630" itemprop="image" fetchpriority="high" decoding="async">
    <figcaption>${esc(post.imageAlt)}</figcaption>
  </figure>
  <div class="lesson-body" itemprop="articleBody">
  ${post.html}
  </div>
  ${productFigure(post)}
  <p class="lesson-cta"><a class="button" href="${orderPath}">Order this print</a> <a class="text-link" href="/blog/index.html">More print guides</a></p>
  <h2>More in ${esc(post.category)}</h2>
  <div class="edu-grid">${relatedHtml}</div>
</article>`,
    ),
  )
  return [path, seoTitle(post.title), seoDescription(post.description), post.image, post.imageAlt]
})
const educationGroups = new Map()
for (const post of educationPosts()) {
  const key = post.category
  if (!educationGroups.has(key)) educationGroups.set(key, { slug: post.categorySlug, posts: [] })
  educationGroups.get(key).posts.push(post)
}
const educationIndex = [...educationGroups.entries()]
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(
    ([category, group]) =>
      `<h2 id="category-${esc(group.slug)}">${esc(category)}</h2><div class="edu-grid">${group.posts
        .map(
          (post) =>
            `<a class="edu-card" href="/education/${post.slug}.html"><img src="${post.image}" alt="${esc(post.imageAlt)}" width="1200" height="630" loading="lazy" decoding="async"><span>${esc(post.title)}</span></a>`,
        )
        .join('')}</div>`,
  )
  .join('')
const educationLibraryBody = `<p class="lede">Print guides on business cards, banners, packaging, paper, and file setup. Use them to choose a stock, prepare a file, and check a proof before the job goes on press.</p>
${educationIndex}`
write(
  'education/index.html',
  simplePage({
    title: 'Print Education Library | Stevdan Prints',
    description:
      '125 print guides on business cards, paper, banners, packaging, color, and files. Each Stevdan Prints guide has its own page.',
    path: '/education/index.html',
    h1: 'Print education library',
    kicker: 'Education',
    body: educationLibraryBody,
  }),
)
mkdirSync(join(root, 'blog'), { recursive: true })
write(
  'blog/index.html',
  simplePage({
    title: 'Print Blog and Education Guides | Stevdan Prints',
    description:
      'Stevdan Prints print blog: 125 education guides with unique images on cards, signs, packaging, paper, color, and file setup.',
    path: '/blog/index.html',
    canonicalPath: '/education/',
    robots: 'noindex, follow',
    h1: 'Print blog and education guides',
    kicker: 'Blog',
    body: educationLibraryBody,
    schemas: [
      {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: 'Stevdan Prints Print Education',
        description:
          'Education-first print guides from Stevdan Prints covering business printing, large format, packaging, and file setup.',
        url: `${SITE}/blog/index.html`,
        publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE },
        blogPost: educationPosts().map((post) => ({
          '@type': 'BlogPosting',
          headline: post.title,
          url: `${SITE}/education/${post.slug}.html`,
          image: `${SITE}${post.image}`,
          datePublished: post.date,
        })),
      },
    ],
  }),
)

function categoryCard(item) {
  const haystack = `${item.name} ${item.text}`.toLowerCase()
  return `<a class="store-card" data-reveal="rise" href="${item.href}" data-search="${esc(haystack)}">
        <span class="shot">${item.shot}</span>
        <span class="info">
          <strong>${esc(item.name)}</strong>
          <span>${esc(item.text)}</span>
          ${item.price ? `<em>${item.price}</em>` : ''}
          <span class="buy">Order</span>
        </span>
      </a>`
}

function fromProduct(slug, photo) {
  const product = products.find((item) => item.slug === slug)
  const { low } = range(product)
  return {
    href: `/${slug}.html`,
    name: product.name,
    text: product.blurb,
    shot: photo ? `<img src="${photo}" alt="${esc(product.name)}">` : productShot(product),
    price: `From $${money(low)}`,
  }
}

function fromDigital(file) {
  const item = digitalItems().find((entry) => entry.file === file)
  const { low } = range(item)
  return {
    href: `/digital/${item.slug}.html`,
    name: item.name,
    text: item.text,
    shot: `<img src="/images/digital/${file}" alt="${esc(item.name)}">`,
    price: `From $${money(low)}`,
  }
}

function fromScarf(id, name, file, text) {
  const { low } = range(scarfProduct)
  return {
    href: `/scarves.html#${id}`,
    name,
    text,
    shot: `<img src="/images/scarves/${file}" alt="${esc(name)}">`,
    price: `From $${money(low)}`,
  }
}

const menuCategories = [
  {
    slug: 'cards',
    h1: 'Cards and postcards in the catalog',
    title: 'Card and Postcard Catalog | Stevdan Prints',
    description: 'Choose a business card, postcard, or die-cut postcard with nationwide shipping, file upload, and print options tailored to each card product page.',
    note: 'Choose the card, then order that one.',
    items: [
      fromProduct('business-cards', '/images/digital/business-cards.webp'),
      fromProduct('postcards'),
      fromProduct('die-cut-postcards'),
    ],
  },
  {
    slug: 'stationery',
    h1: 'Stationery in the catalog',
    title: 'Stationery Catalog | Stevdan Prints',
    description: 'Letterheads and envelopes for business stationery, with nationwide shipping and product pages built for office ordering, branding, and repeat runs.',
    note: 'Choose the stationery piece, then order that one.',
    items: [fromDigital('letterheads.webp'), fromDigital('envelopes.webp'), fromProduct('stationery')],
  },
  {
    slug: 'marketing',
    h1: 'Flyers, brochures, and booklets',
    title: 'Flyer and Brochure Catalog | Stevdan Prints',
    description: 'Flyers, brochures, and booklets with nationwide shipping, file upload, and product pages for campaigns, handouts, menus, and sales material.',
    note: 'Choose the piece, then order that one.',
    items: [fromProduct('flyers', '/images/digital/flyers.webp'), fromDigital('brochures.webp'), fromDigital('catalogues.webp')],
  },
  {
    slug: 'signs',
    h1: 'Posters and banners in the catalog',
    title: 'Poster and Banner Catalog | Stevdan Prints',
    description: 'Posters and banners with nationwide shipping, file upload, and product pages for storefront signs, events, promotions, and large-format display work.',
    note: 'Choose the sign, then order that one.',
    items: [fromProduct('posters'), fromProduct('banners')],
  },
  {
    slug: 'stickers',
    h1: 'Stickers and labels in the catalog',
    title: 'Sticker and Label Catalog | Stevdan Prints',
    description: 'Die-cut, paper, vinyl, foil, metal, hologram, and roll labels. Choose the sticker, then order it. Stevdan Prints ships nationwide.',
    note: 'Choose the sticker, then order that one.',
    items: [
      fromProduct('stickers', '/images/digital/sticker-diecut.webp'),
      ...['sticker-print-cut.webp', 'sticker-uv-dtf.webp', 'sticker-paper.webp', 'sticker-clear.webp', 'sticker-white-pvc.webp', 'sticker-white-ink.webp', 'sticker-epoxy.webp', 'sticker-windshield.webp', 'sticker-stencil.webp', 'sticker-foil.webp', 'sticker-metal.webp', 'sticker-emboss.webp', 'sticker-helmet.webp', 'sticker-hologram.webp', 'sticker-kraft.webp', 'sticker-roll.webp'].map(fromDigital),
    ],
  },
]

mkdirSync(join(root, 'c'), { recursive: true })
const categoryRecords = menuCategories.map((category) => {
  const path = `/c/${category.slug}.html`
  const crumb = crumbs([
    { name: 'Home', path: '/' },
    { name: category.h1, path },
  ])
  write(
    `c/${category.slug}.html`,
    shell(
      { title: category.title, description: category.description, path, schemas: [crumb.schema] },
      `${crumb.html}
<article class="wrap sheet">
  <p class="kicker">Category</p>
  <h1>${esc(category.h1)}</h1>
  <p class="lede">${esc(category.note)}</p>
  <p>This category is part of the focused nationwide catalog. Choose one product below, upload a PDF, PNG, or JPG, and ship to a U.S. address from the Hicksville facility. Pickup at 459 S Broadway is free. A person checks the file before press, and you can hold a free PDF proof.</p>
  <div class="store-grid">${category.items.map(categoryCard).join('')}</div>
  <h2>Why this category helps nationwide buyers</h2>
  <p>${esc(category.description)}</p>
  <div class="text-links">
    <a href="/nationwide-printing.html">Nationwide commercial printing</a>
    <a href="/markets/index.html">U.S. market pages</a>
    <a href="/shipping.html">Shipping</a>
    <a href="/how-it-works.html">How ordering works</a>
    <a href="/answers/index.html">Printing answers</a>
  </div>
</article>`,
    ),
  )
  return [path, category.title, category.description]
})

const indexable = [
  ['/shop.html', 'Print Catalog with Live Prices | Stevdan Prints', 'Shop business cards, flyers, stickers, and banners printed in Hicksville. Live prices, file upload, free pickup, and U.S. shipping.'],
  ['/nationwide-printing.html', 'Nationwide Commercial Printing | Stevdan Prints', 'Order cards, flyers, banners, and stickers online from Stevdan Prints. Jobs print in Hicksville, NY, and ship across the United States. Pickup is free.'],
  ['/nationwide-print-store.html', 'Shipping and Pickup | Stevdan Prints', 'Stevdan Prints shipping and pickup details: ground rates, free ship at $75, free Hicksville pickup, and how to place an online print order.'],
  ['/digital-print.html', 'Marketing Materials and Stationery | Stevdan Prints', 'Stevdan Prints prints marketing materials, labels, stickers, brochures, booklets, and business stationery. Send the artwork. We ship nationwide.'],
  ...digitalRecords,
  ...categoryRecords,
  ['/', 'Stevdan Prints | Business Printing in Hicksville', 'Business cards, flyers, banners, and stickers printed at 459 S Broadway in Hicksville. Live prices, free pickup, and shipping across the United States.'],
  ['/design.html', 'Design Help for Print Files | Stevdan Prints', 'Get design help before a file goes on press. Stevdan Prints checks size, bleed, and type, then prints and ships the job anywhere in the United States.'],
  ['/samples.html', 'Material Samples for Print | Stevdan Prints', 'Request paper, vinyl, and finish samples from Stevdan Prints before a large nationwide run. Compare stocks, then order online.'],
  ['/reviews.html', 'Customer Reviews | Stevdan Prints', 'Read Stevdan Prints customer reviews on Google, see turnaround and proofing promises, and browse real facility project examples from the Hicksville press.'],
  ['/about.html', 'About Stevdan Prints | Hicksville, NY', 'Stevdan Prints is a Hicksville, NY print shop. Order cards, flyers, banners, and stickers online, pick up at 459 S Broadway, or ship across the United States.'],
  ['/services.html', 'Print Services, Ships Nationwide | Stevdan Prints', 'Commercial printing, large-format graphics, signage, custom branding, and print finishing from the Hicksville shop. Stevdan Prints ships nationwide.'],
  ['/production.html', 'Print Production Equipment | Stevdan Prints', 'Canon Colorado UVgel, Xerox Versant 280, Summa vinyl cutting, and DTF apparel. See which products each press supports and what ships from Hicksville.'],
  ['/operations.html', 'Capacity, QC, and Turnaround | Stevdan Prints', 'See Stevdan Prints production equipment, quality checks, typical turnaround, rush options, reprint handling, and how nationwide orders run from Hicksville.'],
  ['/proofing.html', 'Print Proofing Options | Stevdan Prints', 'Choose no separate proof, a PDF proof, or a design review before Stevdan Prints prints. See what we check, who approves, and when production starts.'],
  ['/wholesale.html', 'Business Accounts and Wholesale | Stevdan Prints', 'Open a Stevdan Prints business account for wholesale production, print partners, and recurring multi-location print. Reply within one business day.'],
  ['/industries.html', 'Industries We Print For | Stevdan Prints', 'Printing and signage programs for restaurants, real estate, contractors, salons, events, packaging brands, and print partners nationwide.'],
  ['/kits/index.html', 'Industry Starter Kits | Stevdan Prints', 'Labeled industry starter kits for roofing, restaurants, real estate, salons, and packaging. Design examples you can rebuild with Stevdan Prints.'],
  ...designExamples.map((kit) => [
    `/kits/${kit.slug}.html`,
    `${kit.title} | Stevdan Prints`,
    `${kit.title} for ${kit.business.toLowerCase()}. Labeled design example with products you can order from Stevdan Prints online.`,
  ]),
  ['/cases/index.html', 'Print Work Examples | Stevdan Prints', 'Facility print examples from the Hicksville shop: cards, flyers, banners, and stickers. Browse sample work or ask to publish a finished job.'],
  [ '/compare/index.html', compareIndex.title, compareIndex.description ],
  ...comparisons.map((item) => [`/compare/${item.slug}.html`, `${item.title} | Stevdan Prints`, item.description]),
  ...localRanking.map((item) => [`/${item.slug}.html`, `${item.title} | Stevdan Prints`, item.description]),
  ...trades.map((trade) => [`/${trade.slug}.html`, trade.title, trade.description]),
  ['/new-york-city.html', 'Commercial Printing for New York City | Stevdan Prints', 'New York City commercial printing from Hicksville. No borough storefront. Cards, signs, menus, and packaging ship to all five boroughs.'],
  ['/new-york.html', 'Printing for New York State | Stevdan Prints', 'New York State print orders ship from Hicksville on Long Island. Pickup at our Hicksville facility only. Ground shipping is $8.95 and free at $75.'],
  ['/new-york-places.html', 'New York Print Places | Stevdan Prints', 'Hicksville is the printing facility. Nassau can pick up there. Long Island towns and New York City neighborhoods each have a page that says how the job arrives.'],
  ['/long-island-places.html', 'Long Island Town Printing | Stevdan Prints', 'Long Island town and hamlet printing from Hicksville. Nassau can pick up at 459 S Broadway. Suffolk jobs ship. Every listed place has its own page.'],
  ['/nyc-neighborhoods.html', 'NYC Neighborhood Printing | Stevdan Prints', 'New York City neighborhood printing ships from Hicksville. Manhattan, Brooklyn, Queens, the Bronx, and Staten Island have no borough counter.'],
  [hicksvilleHub.path, hicksvilleHub.title, hicksvilleHub.description],
  [nassauHub.path, nassauHub.title, nassauHub.description],
  ...nyPlaces
    .filter((place) => place.seoIndex !== false && place.slug !== 'hicksville' && place.slug !== 'nassau-county')
    .map((place) => [`/${place.slug}.html`, place.title, place.description]),
  ...products.filter((product) => allowedRootProducts.has(product.slug)).map((product) => [`/${product.slug}.html`, product.title, product.description]),
  ['/scarves.html', scarfProduct.title, scarfProduct.description],
  ...guides.map((guide) => [`/guides/${guide.slug}.html`, `${guide.title} | Stevdan Prints`, guide.description]),
  ['/how-it-works.html', 'How Custom Printing Orders Work | Stevdan Prints', 'See how a Stevdan Prints order works: choose a product, pick a design or upload a file, set the options, and ship it in the U.S.'],
  ['/studio.html', 'Browser Print Design Tool | Stevdan Prints', 'Design simple print layouts in your browser with trim, bleed, and safe guides. Apply the art on a Stevdan product page, then hold for a free PDF proof.'],
  ['/proof-approval.html', 'Approve a Free PDF Proof | Stevdan Prints', 'Approve a held Stevdan Prints PDF proof or request a change before production starts. Free PDF proof hold is available on every product builder.'],
  ['/shipping.html', 'Print Shipping Rates and Pickup | Stevdan Prints', 'Stevdan Prints ships print orders nationwide in the United States. Ground shipping is $8.95 and free at $75. Faster shipping is $18.95.'],
  ['/policies.html', 'Proof and Reprint Policy | Stevdan Prints', 'Stevdan Prints checks the file before printing. A press error is reprinted. A mistake in your file is not. Cash is due on delivery.'],
  ['/corporate.html', 'Corporate Print Rep | Stevdan Prints', 'A Stevdan rep takes corporate print jobs: repeat orders, messy files, and multi-product runs. Leave a number and we call you.'],
  ['/call.html', 'Call Stevdan Prints | (646) 796-8947 Print Shop', 'Call Stevdan Prints at (646) 796-8947 for printing help, or leave your number for a callback about files, rush jobs, pickup, and nationwide orders.'],
  ['/launch.html', 'Print Turnaround & Online Ordering | Stevdan Prints', 'Order print online from Stevdan Prints today. Most orders ship in 1–3 business days. Rush options available. Pay cash on delivery or at pickup.'],
  ['/faq.html', 'Custom Printing FAQ | Stevdan Prints', 'Answers on uploading print files, bleed, postcard postage, U.S. shipping, and how a Stevdan Prints order ticket is saved.'],
  ['/answers/index.html', 'Printing Questions and Answers | Stevdan Prints', 'One hundred printing questions on bleed, paper, postcards, banners, stickers, files, and nationwide shipping from Stevdan Prints.'],
  ['/education/index.html', 'Print Education Library | Stevdan Prints', '125 print guides on business cards, paper, banners, packaging, color, and files. Each Stevdan Prints guide has its own page.'],
]
for (const [path, title, description] of indexable) remember(title, description, path)

const sitemapDay = new Date().toISOString().slice(0, 10)
const merchantCount = writeMerchantFeed()
const robotsPrivate = [
  'Disallow: /cart.html',
  'Disallow: /checkout.html',
  'Disallow: /order.html',
  'Disallow: /account.html',
  'Disallow: /admin.html',
  'Disallow: /ops.html',
  'Disallow: /seo-ops.html',
  'Disallow: /platform.html',
  'Disallow: /photo-brief.html',
].join('\n')
writeFileSync(
  join(publicDir, 'robots.txt'),
  `# Stevdan Prints — nationwide online print store
# Public catalog is open to search engines and AI answer systems.
# Private checkout, account, and staff tools stay blocked.

User-agent: *
Allow: /
${robotsPrivate}

# AI / answer-engine crawlers (same public rules as *).
# Each User-agent block repeats Disallow on purpose: crawlers
# that match a named group ignore the * group, so private
# paths must be listed again or they would become crawlable.
User-agent: GPTBot
Allow: /
${robotsPrivate}

User-agent: OAI-SearchBot
Allow: /
${robotsPrivate}

User-agent: ChatGPT-User
Allow: /
${robotsPrivate}

User-agent: ClaudeBot
Allow: /
${robotsPrivate}

User-agent: Claude-SearchBot
Allow: /
${robotsPrivate}

User-agent: Claude-User
Allow: /
${robotsPrivate}

User-agent: PerplexityBot
Allow: /
${robotsPrivate}

User-agent: Perplexity-User
Allow: /
${robotsPrivate}

User-agent: Google-Extended
Allow: /
${robotsPrivate}

User-agent: Applebot-Extended
Allow: /
${robotsPrivate}

User-agent: Amazonbot
Allow: /
${robotsPrivate}

Sitemap: ${SITE}/sitemap.xml
Sitemap: ${SITE}/sitemap-images.xml
# Google Merchant Center feed
# ${SITE}/merchant-feed.xml
# ${SITE}/merchant-feed.tsv
# Store summary for assistants
# ${SITE}/llms.txt
# Shipping and pickup details
# ${SITE}/nationwide-print-store.html
`,
)
writeFileSync(
  join(publicDir, 'llms.txt'),
  `# Stevdan Prints

> Stevdan Prints is a commercial print shop in Hicksville, New York. Order business cards, flyers, banners, stickers, and related print online. Finished jobs ship across the United States, or pick up at the shop.

Stevdan Prints, Inc. prints commercial jobs at 459 S Broadway, Hicksville, NY 11801. Customers order online from anywhere in the United States. There is one production facility — not a chain of city storefronts.

## Contact

- Name: Stevdan Prints
- Website: ${SITE}
- Phone: ${SHOP.phoneDisplay}
- Email: ${EMAIL}
- Facility: ${SHOP.street}, ${SHOP.city}, ${SHOP.region} ${SHOP.postal}
- Google Business Profile: ${SHOP.maps}
- Instagram: ${SHOP.instagram}

## Ordering

- Live pricing on product pages
- Service area: United States
- Ground shipping: $${MERCHANT_SHIPPING.ground.toFixed(2)} nationwide; free when the print total reaches $75
- Faster shipping: $${MERCHANT_SHIPPING.faster.toFixed(2)}
- Pickup: Free at the Hicksville facility
- Artwork: PDF, PNG, or JPG upload; free artwork check before press
- Proofing: Free PDF proof hold available before production
- Payment: Cash on delivery or cash at pickup
- Reprint policy: Press error caused by Stevdan is reprinted; customer file mistakes are not free reprints

## Products

- Business cards: ${SITE}/business-cards.html
- Postcards: ${SITE}/postcards.html
- Flyers: ${SITE}/flyers.html
- Brochures: ${SITE}/digital/brochures.html
- Booklets / catalogues: ${SITE}/digital/catalogues.html
- Stickers and labels: ${SITE}/stickers.html
- Posters: ${SITE}/posters.html
- Banners: ${SITE}/banners.html
- Letterhead / stationery: ${SITE}/stationery.html
- Envelopes: ${SITE}/digital/envelopes.html
- Window graphics: ${SITE}/window-graphics.html
- Packaging: ${SITE}/packaging.html
- Custom scarves: ${SITE}/scarves.html
- Full store: ${SITE}/shop.html

## Guides and answers

- Printing Q&A: ${SITE}/answers/index.html
- Print education library: ${SITE}/education/index.html
- Print blog: ${SITE}/education/index.html
- How ordering works: ${SITE}/how-it-works.html
- Shipping rates and free ground: ${SITE}/shipping.html
- Proof and reprint policy: ${SITE}/policies.html
- FAQ: ${SITE}/faq.html

## More pages

- Shipping and pickup: ${SITE}/nationwide-print-store.html
- Nationwide commercial printing: ${SITE}/nationwide-printing.html
- Hicksville print shop: ${SITE}/hicksville.html
- Long Island towns: ${SITE}/long-island-places.html
- New York City neighborhoods: ${SITE}/nyc-neighborhoods.html
- Turnaround and ordering: ${SITE}/launch.html
- Call / callback: ${SITE}/call.html
- U.S. market pages: ${SITE}/markets/index.html
- Merchant product feed (XML): ${SITE}/merchant-feed.xml
- Merchant product feed (TSV): ${SITE}/merchant-feed.tsv
- About: ${SITE}/about.html
`,
)
writeFileSync(
  join(publicDir, 'store.json'),
  `${JSON.stringify(
    {
      name: 'Stevdan Prints',
      legalName: SHOP.legalName,
      url: `${SITE}/shop.html`,
      website: SITE,
      telephone: SHOP.phoneDisplay,
      email: EMAIL,
      type: ['PrintShop', 'OnlineStore', 'Store'],
      areaServed: 'United States',
      address: {
        streetAddress: SHOP.street,
        addressLocality: SHOP.city,
        addressRegion: SHOP.region,
        postalCode: SHOP.postal,
        addressCountry: 'US',
      },
      shipping: {
        groundUsd: MERCHANT_SHIPPING.ground,
        freeAtPrintTotalUsd: 75,
        fasterUsd: MERCHANT_SHIPPING.faster,
        pickup: 'Free at Hicksville facility',
      },
      sameAs: [SHOP.instagram, SHOP.maps],
      shippingAndPickup: `${SITE}/nationwide-print-store.html`,
      hicksvilleShop: `${SITE}/hicksville.html`,
      llmsTxt: `${SITE}/llms.txt`,
      merchantFeed: `${SITE}/merchant-feed.xml`,
      description:
        'Commercial print shop in Hicksville, New York with live online pricing. Ships across the United States.',
    },
    null,
    2,
  )}\n`,
)
writeFileSync(
  join(publicDir, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${indexable
    .map(([path]) => {
      const edu = educationRecords.find((item) => item[0] === path)
      const publicPath = normalizePublicPath(path)
      const imageXml = edu
        ? `\n    <image:image><image:loc>${SITE}${edu[3]}</image:loc><image:title>${esc(edu[1])}</image:title><image:caption>${esc(edu[4])}</image:caption></image:image>`
        : ''
      return `  <url><loc>${SITE}${publicPath}</loc><lastmod>${sitemapDay}</lastmod>${imageXml}</url>`
    })
    .join('\n')}\n</urlset>\n`,
)
const imageSitemapPages = allSellableProducts(products)
  .map((product) => {
    const path = productPublicPath(product)
    const indexed = indexable.some(([itemPath]) => normalizePublicPath(itemPath) === normalizePublicPath(path))
    if (!indexed) return ''
    const images = productImageList(product, 4)
      .map(
        (src) =>
          `\n    <image:image><image:loc>${src}</image:loc><image:title>${esc(product.name || product.title || 'Stevdan Prints')}</image:title></image:image>`,
      )
      .join('')
    return `  <url><loc>${SITE}${normalizePublicPath(path)}</loc>${images}\n  </url>`
  })
  .filter(Boolean)
writeFileSync(
  join(publicDir, 'sitemap-images.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${imageSitemapPages.join('\n')}\n</urlset>\n`,
)
writeFileSync(
  join(publicDir, 'favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#14120f"/><rect x="6" y="8" width="20" height="4" fill="#c4310c"/><rect x="6" y="16" width="14" height="2" fill="#f3efe6"/><rect x="6" y="21" width="10" height="2" fill="#f3efe6"/></svg>\n`,
)
mkdirSync(join(publicDir, 'og'), { recursive: true })
writeFileSync(
  join(publicDir, 'og', 'mark.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#14120f"/><rect x="0" y="0" width="1200" height="16" fill="#0c7c86"/><rect x="0" y="16" width="1200" height="16" fill="#9d2458"/><rect x="0" y="32" width="1200" height="16" fill="#d4a017"/><text x="80" y="280" fill="#f3efe6" font-family="Georgia" font-size="92">Stevdan Prints</text><text x="80" y="380" fill="#f3efe6" font-family="Georgia" font-size="42">Custom printing online</text></svg>\n`,
)

const problems = lengths.filter((item) => {
  // remember() stores numeric character counts — compare numbers, not .length
  const titleLen = Number(item.title)
  const descLen = Number(item.description)
  if (
    (item.path.startsWith('/answers/') && item.path !== '/answers/index.html') ||
    (item.path.startsWith('/education/') && item.path !== '/education/index.html')
  ) {
    return titleLen < 20 || titleLen > 60 || descLen < 120 || descLen > 160
  }
  return titleLen > 60 || descLen < 120 || descLen > 160
})
console.log(lengths.map((item) => `${item.title}c title, ${item.description}c desc  ${item.path}`).join('\n'))
if (problems.length) {
  console.error('\nSEO length problems:')
  for (const item of problems) console.error(item)
  process.exit(1)
}
console.log(`\nGenerated ${lengths.length} indexable pages.`)
console.log(`Merchant feed items: ${merchantCount} → /merchant-feed.xml and /merchant-feed.tsv`)
