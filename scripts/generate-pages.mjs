import { mkdirSync, readFileSync, readdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { answers } from '../src/data/answers.js'
import { nyPlaces } from '../src/data/ny-places.js'
import { EMAIL, SHOP, SITE, SITE_NAME, guides, products, shopNav } from '../src/data/catalog.js'
import { digitalCatalog } from '../src/data/digital.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
let educationCache
const guideDir = join(root, 'guides')
const publicDir = join(root, 'public')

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

function productScenes(slug) {
  const piece = (klass, inner, label) =>
    `<div class="piece ${klass}" role="img" aria-label="${label}">${inner}</div>`
  const pet = '<b>Petshiwu</b>'
  const flower = '<b>Petalswift</b>'
  const jet = '<b>JetAeris</b>'
  const scenes = {
    'business-cards': [
      ['JetAeris', 'Private charter · (917) 460-5550', piece('jet card', `<b>JetAeris</b><small>Private charter, precisely arranged</small><small>(917) 460-5550</small>`, 'JetAeris business card')],
      ['Petshiwu', 'Pet supplies · (800) 259-2605', piece('paper card', `${pet}<small>Jackson Heights · (800) 259-2605</small>`, 'Petshiwu business card')],
      ['Petalswift', 'NYC bouquets · (917) 460-5550', piece('flower card', `${flower}<b>Petalswift</b><small>Same-day NYC bouquets</small>`, 'Petalswift business card')],
    ],
    postcards: [
      ['JetAeris', 'New York to Miami', piece('jet wide', `${jet}<small>New York to Miami</small>`, 'JetAeris postcard')],
      ['Petshiwu', 'Same-day in NYC', piece('paper wide', `${pet}<small>Same-day in NYC · free at $49</small>`, 'Petshiwu postcard')],
      ['Petalswift', 'Manhattan Morning · $78', piece('flower wide', `${flower}<b>Manhattan Morning</b><small>$78 · roses</small>`, 'Petalswift postcard')],
    ],
    'die-cut-postcards': [
      ['Petalswift', 'Hatbox tag', piece('flower round', `${flower}<small>Hatbox</small>`, 'Petalswift die-cut')],
      ['JetAeris', 'Luggage tag · TEB to OPF', piece('jet round', `<b>JetAeris</b><small>TEB to OPF</small>`, 'JetAeris die-cut')],
      ['Petshiwu', 'Queens pet tag', piece('paper round', `${pet}<small>Queens</small>`, 'Petshiwu die-cut')],
    ],
    flyers: [
      ['Petshiwu', 'Dogs and cats · order by 3 PM', piece('paper tall', `${pet}<b>Dogs & cats</b><small>Order by 3 PM · Jackson Heights</small>`, 'Petshiwu flyer')],
      ['Petalswift', 'Classic $78 · Grand $138', piece('flower tall', `${flower}<b>Classic $78</b><small>Grand from $138 · order by 4 PM</small>`, 'Petalswift flyer')],
      ['JetAeris', 'Light jet from $12,000', piece('jet tall', `${jet}<small>Light jet from $12,000</small>`, 'JetAeris flyer')],
    ],
    posters: [
      ['Petalswift', 'Manhattan Morning · 18 x 24', piece('flower tall', `${flower}<b>Manhattan Morning</b><small>$78 bouquet</small>`, 'Petalswift poster')],
      ['JetAeris', 'Private charter desk poster', piece('jet tall', `${jet}<b>JetAeris</b><small>(917) 460-5550</small>`, 'JetAeris poster')],
      ['Petshiwu', 'Five boroughs · free at $49', piece('paper tall', `${pet}<b>Same-day NYC</b><small>Free at $49</small>`, 'Petshiwu poster')],
    ],
    stickers: [
      ['Petshiwu', 'Bag mark · 2 x 2 in', piece('paper round', `${pet}`, 'Petshiwu sticker')],
      ['Petalswift', 'Bouquet seal', piece('flower round', `${flower}`, 'Petalswift sticker')],
      ['JetAeris', 'Part 135 cabin mark', piece('jet round', `<b>JetAeris</b><small>Part 135</small>`, 'JetAeris sticker')],
    ],
    banners: [
      ['Petshiwu', '2 x 4 ft · same-day NYC', piece('paper wide', `${pet}<small>Same-day in NYC</small>`, 'Petshiwu banner')],
      ['JetAeris', '3 x 6 ft · private charter', piece('jet wide', `${jet}<small>Private charter</small>`, 'JetAeris banner')],
      ['Petalswift', 'Order by 4 PM', piece('flower wide', `${flower}<b>Petalswift</b><small>Order by 4 PM</small>`, 'Petalswift banner')],
    ],
    stationery: [
      ['JetAeris', 'Letterhead · 37-68 74th St', piece('jet card', `<b>JetAeris</b><small>37-68 74th Street</small><small>Jackson Heights, NY 11372</small>`, 'JetAeris letterhead')],
      ['Petalswift', 'Enclosure · Manhattan Morning', piece('flower card', `${flower}<b>Petalswift</b><small>Manhattan Morning</small>`, 'Petalswift note')],
      ['Petshiwu', 'Packing slip · Jackson Heights', piece('paper card', `${pet}<small>37-68 74th Street</small>`, 'Petshiwu packing slip')],
    ],
    'window-graphics': [
      ['Petalswift', 'Five boroughs · by 4 PM', piece('flower tall', `${flower}<b>Petalswift</b><small>Same-day by 4 PM</small>`, 'Petalswift window')],
      ['Petshiwu', 'Queens glass · (800) 259-2605', piece('paper tall', `${pet}<small>(800) 259-2605</small>`, 'Petshiwu window')],
      ['JetAeris', 'Office glass · 24 x 36', piece('jet tall', `<b>JetAeris</b><small>(917) 460-5550</small>`, 'JetAeris window')],
    ],
    packaging: [
      ['Petshiwu', 'Mailer from Jackson Heights', piece('paper tall', `${pet}<small>Ships nationwide</small>`, 'Petshiwu mailer')],
      ['Petalswift', 'Hatbox sleeve', piece('flower tall', `${flower}<b>Hatbox</b>`, 'Petalswift sleeve')],
      ['JetAeris', 'Itinerary folio', piece('jet tall', `${jet}<small>Itinerary</small>`, 'JetAeris folio')],
    ],
  }
  return (scenes[slug] || scenes['business-cards']).map(([name, note, art]) => ({
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    name,
    note,
    svg: art,
  }))
}

function jsonLd(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
}

function head({ title, description, path, robots = 'index, follow', schemas = [] }) {
  const url = `${SITE}${path}`
  const image = `${SITE}/og/mark.svg`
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
  <meta property="og:type" content="website">
  <meta property="og:image" content="${image}">
  <meta property="og:locale" content="en_US">
  <meta name="theme-color" content="#ffffff">
  <link rel="icon" href="/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,560;9..144,640&family=Outfit:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/src/styles.css">
  ${schemas.map((schema) => jsonLd(schema)).join('\n  ')}
</head>`
}

function brandMark() {
  const sheet = (turn) =>
    `<g transform="rotate(${turn})"><rect x="-8" y="-30" width="16" height="22" rx="1.4" fill="#402075"/><rect x="-5.5" y="-26.5" width="9" height="1.4" fill="#fffdf9"/><rect x="-5.5" y="-23.4" width="7" height="1.2" fill="#d7cbe8"/></g>`
  const inner = (turn) =>
    `<g transform="rotate(${turn})"><rect x="-5" y="-16" width="10" height="12" rx="1" fill="#7a68b5"/></g>`
  return `<svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true"><g class="mark-spin"><g transform="translate(32 32)">${[0, 60, 120, 180, 240, 300].map(sheet).join('')}${[30, 90, 150, 210, 270, 330].map(inner).join('')}<circle r="9.2" fill="#fffaf2"/><rect x="-3.1" y="-7.4" width="6.2" height="3.4" fill="#f4f0e6" stroke="#3c2778" stroke-width="0.6"/><rect x="-6.2" y="-4.6" width="12.4" height="8.6" rx="1" fill="#14120f"/><rect x="-4.6" y="-3.2" width="9.2" height="1.1" fill="#f4f0e6"/><rect x="-4.4" y="1.1" width="1.7" height="1.7" fill="#0c7c86"/><rect x="-1.9" y="1.1" width="1.7" height="1.7" fill="#9d2458"/><rect x="0.6" y="1.1" width="1.7" height="1.7" fill="#d4a017"/><rect x="3.1" y="1.1" width="1.7" height="1.7" fill="#f4f0e6"/></g></g></svg>`
}

function header() {
  const cats = shopNav
    .map(([href, label]) => `<a href="${href}">${label}</a>`)
    .join('')
  return `<a class="skip" href="#main">Skip to content</a>
<div class="promise">Nationwide printing · Free ground shipping at $75 · <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a></div>
<header class="mast">
  <div class="bar">
    <a class="logo" href="/">${brandMark()}<span class="logo-name">Stevdan <em>Graphics</em><small>Your vision. Our print.</small></span></a>
    <form class="find" action="/shop.html" role="search">
      <label class="sr" for="q">Search products</label>
      <input id="q" name="q" type="search" placeholder="Search cards, menus, banners, stickers">
    </form>
    <nav class="account-links" aria-label="Account">
      <a href="/account.html">Sign in</a>
      <a href="/order-status.html">Order status</a>
      <a class="order-link" href="/cart.html">Cart <span data-cart-count>0</span></a>
    </nav>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
  </div>
  <nav id="site-nav" class="cats" aria-label="Products"><a href="/shop.html">Products</a><a href="/design.html">Design services</a><a href="/samples.html">Samples</a><a href="/wholesale.html">Business accounts</a>${cats}<a href="/education/index.html">Education</a></nav>
</header>
<dialog id="call-desk">
  <form id="call-form">
    <h2>Get a call in minutes</h2>
    <p>Leave your number. During shop hours we call you back within minutes.</p>
    <label><span>Name</span><input name="name" autocomplete="name" required></label>
    <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel" required></label>
    <label><span>What do you need?</span><textarea name="note" rows="3"></textarea></label>
    <p id="call-status" class="error" role="alert"></p>
    <button class="button" type="submit">Request the call</button>
    <p><a href="tel:${SHOP.phoneTel}">Or call ${SHOP.phoneDisplay} now</a></p>
    <button class="call-close" type="button" data-close-call>Close</button>
  </form>
</dialog>`
}

function footer() {
  const shop = shopNav.map(([href, label]) => `<a href="${href}">${label}</a>`).join('')
  const guideLinks = guides
    .map((guide) => `<a href="/guides/${guide.slug}.html">${esc(guide.h1)}</a>`)
    .join('')
  return `<footer class="foot">
  <div class="wrap foot-grid">
    <div>
      <strong>Stevdan Graphics</strong>
      <p>Stevdan Graphics, Inc.<br>${SHOP.street}<br>${SHOP.city}, ${SHOP.region} ${SHOP.postal}</p>
      <p><a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a><br><a href="mailto:${EMAIL}">${EMAIL}</a><br><a href="${SHOP.instagram}">Instagram ${SHOP.instagramHandle}</a></p>
    </div>
    <nav aria-label="Shop">${shop}</nav>
    <nav aria-label="Guides">${guideLinks}<a href="/how-it-works.html">How ordering works</a><a href="/shipping.html">Shipping</a><a href="/design.html">Design help</a><a href="/samples.html">Samples</a><a href="/account.html">Sign in</a><a href="/order-status.html">Order status</a><a href="/hicksville.html">Hicksville</a><a href="/long-island.html">Long Island</a><a href="/new-york-city.html">New York City</a><a href="/new-york.html">New York State</a><a href="/new-york-places.html">All New York</a><a href="/corporate.html">Corporate rep</a><a href="/policies.html">Proof and reprint</a><a href="/faq.html">FAQ</a><a href="/answers/index.html">Printing answers</a><a href="/education/index.html">Education library</a></nav>
  </div>
</footer>
<button class="call-fab" type="button" data-open-call>Get a call in minutes</button>
<script type="module" src="/src/shop.js"></script>`
}

function shell(page, body) {
  return `${head(page)}
<body>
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
      item: `${SITE}${item.path}`,
    })),
  }
  return { html: `<nav class="crumbs" aria-label="Breadcrumb">${visual}</nav>`, schema }
}

function orgSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'PrintShop',
    name: 'Stevdan Graphics',
    legalName: SHOP.legalName,
    url: SITE,
    email: EMAIL,
    telephone: SHOP.phoneTel,
    image: `${SITE}/og/mark.svg`,
    logo: `${SITE}/favicon.svg`,
    sameAs: [SHOP.instagram],
    address: {
      '@type': 'PostalAddress',
      streetAddress: SHOP.street,
      addressLocality: SHOP.city,
      addressRegion: SHOP.region,
      postalCode: SHOP.postal,
      addressCountry: 'US',
    },
    hasMap: SHOP.maps,
    areaServed: [
      { '@type': 'Country', name: 'United States' },
      { '@type': 'State', name: 'New York' },
    ],
    description:
      'Stevdan Graphics prints commercial work and ships it nationwide across the United States.',
  }
}

function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE}/shop.html?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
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
    ['Can I upload my own design?', 'Yes. A priced product page accepts a PDF, PNG, or JPG. You can also start from an example layout on the page.'],
    ['Do you ship?', 'Yes. Orders ship nationwide in the United States. Ground shipping is $8.95, and it is free when the print total is $75 or more.'],
    ['Where is the shop?', 'Stevdan Graphics, Inc., 459 S Broadway, Hicksville, NY 11801. Call (646) 796-8947. Instagram is @stevdanprints. Current hours are on the Google listing.'],
    ['How is an order paid?', 'Card, Apple Pay, and Google Pay are not connected yet. Until they are, a test order is paid in cash when it is delivered, or in cash at pickup in Hicksville. Cash is removed when card billing is on. The site does not take a card number.'],
  ]
}

function write(path, html) {
  const file = join(root, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}

function storeCards() {
  return products
    .map((product) => {
      const { low } = range(product)
      const scene = productScenes(product.slug)[0]
      return `<a class="store-card" href="/${product.slug}.html">
        <span class="shot">${scene.svg}</span>
        <span class="info">
          <strong>${esc(product.name)}</strong>
          <span>${esc(product.blurb)}</span>
          <em>From $${money(low)}</em>
          <span class="buy">Order</span>
        </span>
      </a>`
    })
    .join('')
}

function digitalCard() {
  return `<a class="store-card" href="/digital-print.html">
        <span class="shot"><img src="/images/digital/business-cards.webp" alt="Business cards printed by Stevdan Graphics"></span>
        <span class="info">
          <strong>Digital print</strong>
          <span>Stationery, stickers, books, tags, brochures, and event pieces.</span>
          <span class="buy">Order</span>
        </span>
      </a>`
}

function digitalItems() {
  return digitalCatalog.flatMap((group) =>
    group.items.map(([file, name, text]) => ({
      file,
      name,
      text,
      category: group.category,
      slug: file.replace(/\.webp$/, ''),
    })),
  )
}

function digitalBlurb(item) {
  let description = `Stevdan Graphics prints ${item.name.toLowerCase()}. ${item.text} Send your artwork. We ship nationwide in the United States.`
  if (description.length < 120) description = `${description} Tell us the size and quantity with the file.`
  if (description.length > 160) description = `${description.slice(0, 157).replace(/\s+\S*$/, '')}.`
  return description
}

const digitalRecords = []
function writeDigitalProducts() {
  mkdirSync(join(root, 'digital'), { recursive: true })
  for (const item of digitalItems()) {
    const path = `/digital/${item.slug}.html`
    const title = `${item.name} | Stevdan Graphics`
    const description = digitalBlurb(item)
    const crumb = crumbs([
      { name: 'Home', path: '/' },
      { name: 'Digital print', path: '/digital-print.html' },
      { name: item.name, path },
    ])
    write(
      `digital/${item.slug}.html`,
      shell(
        { title, description, path, schemas: [crumb.schema] },
        `${crumb.html}
<article class="wrap sheet">
  <p class="kicker">${esc(item.category)}</p>
  <h1>${esc(item.name)}</h1>
  <div class="builder">
    <div>
      <img class="product-photo" src="/images/digital/${item.file}" alt="${esc(item.name)} printed by Stevdan Graphics">
      <p class="lede">${esc(item.text)}</p>
      <p>The photo shows the product. Your file replaces it. Stevdan Graphics prints it and ships it nationwide in the United States.</p>
    </div>
    ${quoteForm(item.name)}
  </div>
</article>`,
      ),
    )
    digitalRecords.push([path, title, description])
  }
}

function digitalPageBody() {
  const blocks = digitalCatalog
    .map((group) => {
      const cards = group.items
        .map(([file, name, text]) => {
          const slug = file.replace(/\.webp$/, '')
          return `<a class="cat-card" href="/digital/${slug}.html">
        <img src="/images/digital/${file}" alt="${esc(name)} from Stevdan Graphics">
        <div><strong>${esc(name)}</strong><p>${esc(text)}</p><span class="buy">Order</span></div>
      </a>`
        })
        .join('')
      return `<h2>${esc(group.category)}</h2><p>${esc(group.note)}</p><div class="cat-grid">${cards}</div>`
    })
    .join('')
  return `<p class="lede">Each product has its own page and its own photo. Digital printing fits a short run or a job that may change. Offset printing fits a large run that should match from the first piece to the last. Send the artwork and the quantity. We ship nationwide in the United States.</p>
${blocks}`
}

function scarfCard() {
  return `<a class="store-card" href="/scarves.html">
        <span class="shot"><img src="/images/scarves/head-main.webp" alt="Printed head scarf from Stevdan Graphics"></span>
        <span class="info">
          <strong>Scarves</strong>
          <span>Head, neck, and twill scarves printed with your artwork.</span>
          <span class="buy">Order</span>
        </span>
      </a>`
}

function scarfShots(files, alt) {
  return `<div class="gallery">${files.map((file) => `<img src="/images/scarves/${file}" alt="${esc(alt)}">`).join('')}</div>`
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
    <p class="note">Faster production shortens the press schedule. Shipping speed is chosen later. The shop confirms the in-hand date before printing.</p>
    <label><span>Proof</span><select name="proof"><option>Print after you confirm the file</option><option>Hold for a proof before the run</option></select></label>
    <label><span>Artwork notes</span><textarea name="notes" maxlength="500" placeholder="File name, colors, or a cut path called Cut"></textarea></label>
    <p class="assume">This product is quoted. The price is confirmed before printing and is not invented on this page. Ground shipping is $8.95 and free at $75. Card, Apple Pay, and Google Pay are not connected. A confirmed test order is paid in cash on delivery or at pickup until card billing is on.</p>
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

function homePage() {
  const faqs = homeFaqs()
  const categories = [
    ['/c/cards.html', 'Cards', 'Business cards, postcards, and die-cut cards.', '/images/digital/business-cards.webp'],
    ['/c/stationery.html', 'Stationery', 'Letterhead, envelopes, folders, and notepads.', '/images/digital/letterheads.webp'],
    ['/c/marketing.html', 'Marketing', 'Flyers, brochures, catalogues, and menus.', '/images/digital/brochures.webp'],
    ['/c/signs.html', 'Signs', 'Posters, banners, and window graphics.', '/images/digital/door-hanger.webp'],
    ['/c/stickers.html', 'Stickers', 'Die-cut, vinyl, foil, and roll labels.', '/images/digital/sticker-diecut.webp'],
    ['/c/tags.html', 'Tags', 'Shape-cut, folded, kraft, and translucent tags.', '/images/digital/tag-shape.webp'],
    ['/c/books.html', 'Books', 'Invoices, receipts, and delivery books.', '/images/digital/book-invoice.webp'],
    ['/c/scarves.html', 'Scarves', 'Head, neck, and twill scarves.', '/images/scarves/head-main.webp'],
    ['/c/more.html', 'More', 'Stamps, mats, door hangers, and discs.', '/images/digital/stamp-self-ink.webp'],
  ]
  const kits = [
    ['/restaurants.html', 'Restaurant kit', 'Menus, cards, and a door hanger.', '/images/digital/menus.webp'],
    ['/real-estate.html', 'Real estate kit', 'Listing flyers, postcards, and window graphics.', '/images/digital/flyers.webp'],
    ['/contractors.html', 'Contractor kit', 'Brochures, site banners, and cards.', '/images/digital/brochures.webp'],
    ['/salons.html', 'Salon kit', 'Cards, window film, and posters.', '/images/digital/business-cards.webp'],
    ['/events.html', 'Event kit', 'Flyers, tent cards, and banners.', '/images/digital/tent-card.webp'],
    ['/packaging-brands.html', 'Packaging kit', 'A mailer, a label, and a matching card.', '/images/digital/folders.webp'],
  ]
  const tile = ([href, name, text, src]) => `<a class="photo-tile" href="${href}">
      <img src="${src}" alt="${esc(name)} printed by Stevdan Graphics">
      <strong>${esc(name)}</strong>
      <span>${esc(text)}</span>
    </a>`
  const studies = [
    caseStudy({
      title: 'Business card example',
      business: 'Private charter service',
      product: 'Business cards',
      job: 'Put a name and a phone number in a client’s hand after a meeting.',
      visual: productScenes('business-cards')[0].svg,
      options: '3.5 × 2 in, 16 pt matte or gloss, 32 pt, spot UV, one or both sides.',
      href: '/business-cards.html',
    }),
    caseStudy({
      title: 'Roofing brochure example',
      business: 'Roofing contractor',
      product: 'Brochure',
      job: 'Leave a job estimate the homeowner can keep after the visit.',
      visual: '<img src="/images/digital/brochures.webp" alt="Printed brochure example">',
      options: 'Folded brochure, one or both sides. The price is confirmed before printing.',
      href: '/digital/brochures.html',
    }),
    caseStudy({
      title: 'Restaurant menu example',
      business: 'Restaurant',
      product: 'Menu card or flyer',
      job: 'Put a special and a phone number where a customer can act on it.',
      visual: '<img src="/images/digital/flyers.webp" alt="Printed restaurant flyer example">',
      options: 'Menu card or flyer stock, one or both sides.',
      href: '/flyers.html',
    }),
    caseStudy({
      title: 'Real estate marketing kit',
      business: 'Real estate',
      product: 'Postcards and flyers',
      job: 'Put a listing in front of a neighbor and leave a sheet at the showing.',
      visual: '<div class="piece paper wide" role="img" aria-label="Listing postcard example"><b>Open house</b><small>4 × 6 postcard</small><small>Saturday, 1 to 3</small></div>',
      options: '4 × 6 or 5 × 7 postcards, half-letter or letter flyers.',
      href: '/real-estate.html',
    }),
    caseStudy({
      title: 'Pet brand packaging example',
      business: 'Pet brand',
      product: 'Mailer and label',
      job: 'Carry the product and match the name on the box to the card.',
      visual: productScenes('packaging')[0].svg,
      options: 'Mailer or sleeve, kiss-cut label, and a 16 pt or 32 pt card.',
      href: '/packaging.html',
    }),
  ].join('')
  return shell(
    {
      title: 'Nationwide Commercial Printing | Stevdan Graphics',
      description:
        'Order commercial printing from Stevdan Graphics and ship it in the United States. Search cards, signs, stickers, and packaging. Ground shipping is free at $75.',
      path: '/',
      schemas: [orgSchema(), websiteSchema(), faqSchema(faqs)],
    },
    `<section class="hero">
  <div class="wrap">
    <p class="kicker">Stevdan Graphics · Ships to every U.S. state</p>
    <h1>Commercial printing for every business in the United States.</h1>
    <p class="lede">Search the catalog, set the size and material, and upload the file. A proof is available before the run. Ground shipping is free at $75.</p>
    <form class="hero-search" action="/shop.html" role="search">
      <label class="sr" for="home-q">Search products</label>
      <input id="home-q" name="q" type="search" placeholder="Search business cards, menus, banners, stickers">
      <button class="button" type="submit">Search</button>
    </form>
    <div class="actions">
      <a class="button" href="/shop.html">Shop products</a>
      <a class="button ghost" href="/design.html">Get design help</a>
    </div>
  </div>
</section>
<section class="wrap band" aria-labelledby="cat-heading">
  <h2 id="cat-heading">Product categories</h2>
  <div class="photo-grid">${categories.map(tile).join('')}</div>
</section>
<section class="wrap band" aria-labelledby="kit-heading">
  <h2 id="kit-heading">Industry starter kits</h2>
  <p>Each kit is the set of pieces that business usually orders. Open it, then choose the product.</p>
  <div class="photo-grid">${kits.map(tile).join('')}</div>
</section>
<section class="wrap band" aria-labelledby="work-heading">
  <h2 id="work-heading">Featured customer work</h2>
  <p>These are print examples. They show the business type, the product, and the job the piece is meant to do. A named customer story is published only when that customer gives permission.</p>
  <div class="cases">${studies}</div>
</section>
<section class="wrap band" aria-labelledby="review-heading">
  <h2 id="review-heading">Customer reviews</h2>
  <p>Google lists Stevdan Graphics at ${SHOP.googleRating} from ${SHOP.googleReviewCount} reviews. Those reviews are not copied onto this page. A written project story is added when the customer gives permission to show the finished piece.</p>
  <p><a href="${SHOP.maps}">Read the Google listing</a></p>
</section>
<section class="wrap band" aria-labelledby="proof-heading">
  <h2 id="proof-heading">Proof and quality</h2>
  <p>The file is checked for size, bleed, and type before a full run. If you ask for a proof, printing waits. If the press makes an error, the job is reprinted. A mistake in the file is not a press error.</p>
  <p><a class="button ghost" href="/policies.html">Read the proof and reprint policy</a></p>
</section>
<section class="wrap band" aria-labelledby="ship-heading">
  <h2 id="ship-heading">Shipping and delivery</h2>
  <p>Orders ship to U.S. street addresses. Pickup is free at the Hicksville shop. The same products go to every state.</p>
  <dl class="specs">
    <div><dt>Ground</dt><dd>$8.95, free when the print total is $75 or more.</dd></div>
    <div><dt>Faster</dt><dd>$18.95. This is shipping speed, separate from production speed.</dd></div>
    <div><dt>Pickup</dt><dd>Free at ${SHOP.street}, ${SHOP.city}, ${SHOP.region} ${SHOP.postal}.</dd></div>
  </dl>
  <p><a href="/shipping.html">Shipping details</a></p>
</section>
<section class="wrap band" aria-labelledby="account-heading">
  <h2 id="account-heading">Account, cart, and order status</h2>
  <div class="entry-grid">
    <a href="/account.html"><strong>Sign in</strong><span>A password account is not open yet. Orders placed in this browser stay on this browser.</span></a>
    <a href="/cart.html"><strong>Cart</strong><span>Review the size, material, quantity, and print price before checkout.</span></a>
    <a href="/order-status.html"><strong>Order status</strong><span>Open the ticket saved in this browser. Press updates appear when the shop confirms the job.</span></a>
  </div>
</section>
<section class="wrap band" id="support" aria-labelledby="support-heading">
  <h2 id="support-heading">Support for a nationwide order</h2>
  <p>Call <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a> or email <a href="mailto:${EMAIL}">${EMAIL}</a>. The same desk answers a question about a file, a proof, or an order already placed. Use the order number on the ticket so the note stays with that job.</p>
  <div class="actions">
    <a class="button" href="tel:${SHOP.phoneTel}">Call the shop</a>
    <button class="button ghost" type="button" data-open-call>Request a call</button>
  </div>
</section>
<section class="wrap band" id="payment" aria-labelledby="pay-heading">
  <h2 id="pay-heading">Payment</h2>
  <p>Card, Apple Pay, and Google Pay are the billing methods being connected. They are not available on an order today, and this site does not take a card number. Until card billing is on, a test order is paid in cash when it is delivered, or in cash when you pick it up in Hicksville. Cash is removed when card billing is on.</p>
</section>
<section class="wrap band" aria-labelledby="edu-heading">
  <h2 id="edu-heading">Print education</h2>
  <p>One hundred twenty-five guides on cards, paper, banners, packaging, color, and files.</p>
  <div class="text-links">${educationPosts().slice(0, 8).map((post) => `<a href="/education/${post.slug}.html">${esc(post.title)}</a>`).join('')}</div>
  <p><a class="button ghost" href="/education/index.html">All 125 guides</a></p>
</section>
<section class="wrap band">
  <h2>Questions before you order</h2>
  ${faqHtml(faqs)}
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

function productPage(product) {
  const path = `/${product.slug}.html`
  const { low, high } = range(product)
  const matrix = priceMatrix(product)
  const crumb = crumbs([
    { name: 'Home', path: '/' },
    { name: product.h1, path },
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
  const scenes = productScenes(product.slug)
  const designButtons = scenes
    .map(
      (scene) => `<button class="design" type="button" data-design="${scene.id}" data-design-name="Example: ${esc(scene.note)}" aria-pressed="false">
        ${scene.svg}
        <span>${esc(scene.note)}</span>
        <small>Example layout</small>
      </button>`,
    )
    .join('')
  const specs = product.specs
    .map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`)
    .join('')
  const copy = product.copy.map((paragraph) => `<p>${esc(paragraph)}</p>`).join('')
  const related = product.faqs.length
    ? guides
        .slice(0, 3)
        .map((guide) => `<a href="/guides/${guide.slug}.html">${esc(guide.h1)}</a>`)
        .join('')
    : ''
  const offer = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.h1,
    description: product.description,
    brand: { '@type': 'Brand', name: SITE_NAME },
    url: `${SITE}${path}`,
    image: `${SITE}/og/mark.svg`,
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'USD',
      lowPrice: money(low),
      highPrice: money(high),
      offerCount: Object.keys(product.base).length * product.sizes.length * product.stocks.length,
      availability: 'https://schema.org/PreOrder',
      url: `${SITE}${path}`,
    },
  }
  const defaultPrice = money(priceFor(product, product.sizes[0].id, product.stocks[0].id, Object.keys(product.base)[0]))
  return shell(
    {
      title: product.title,
      description: product.description,
      path,
      schemas: [crumb.schema, offer, faqSchema(product.faqs)],
    },
    `${crumb.html}
<article class="wrap product" style="--accent:${product.color}">
  <p class="kicker">Custom printing</p>
  <h1>${esc(product.h1)}</h1>
  <div class="builder" id="builder" data-slug="${product.slug}" data-name="${esc(product.name)}" data-prices='${JSON.stringify(matrix)}'>
    <div>
      <div class="stage" id="stage">${scenes[0].svg}</div>
      <p class="note">Example preview. Choose a layout below or upload a file. The example is not your name.</p>
      <h2 id="examples">Real-use examples</h2>
      <div class="designs">${designButtons}</div>
      <label class="upload">
        <span>Upload a PDF, PNG, or JPG</span>
        <input id="file" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg">
      </label>
      <p id="file-note" class="note" aria-live="polite"></p>
      <div id="preview"></div>
      <p><a href="/design.html">Get design help</a> if the file is not ready.</p>
    </div>
    <form class="options" id="options">
      <h2>Build this order</h2>
      <label><span>Size</span><select name="size">${sizeOptions}</select></label>
      <p id="size-note" class="note">${esc(product.sizes[0].note)}</p>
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
        <option value="standard" data-factor="1" selected>Standard production</option>
        <option value="faster" data-factor="1.25">Faster production</option>
      </select></label>
      <p class="note">Faster production shortens the press schedule and raises the print price. It does not change the shipping method. The shop confirms the in-hand date before printing.</p>
      <p id="ship-estimate" class="note"></p>
      <label><span>Proof</span><select name="proof">
        <option value="page" data-factor="1" selected>Check the file on this page, then print</option>
        <option value="hold" data-factor="1">Hold for a proof before the run</option>
      </select></label>
      <label><span>Notes for the press</span><textarea name="notes" maxlength="500" placeholder="Names, colors, or a cut path called Cut"></textarea></label>
      <p class="price">$<span id="price" aria-live="polite">${defaultPrice}</span></p>
      <p class="assume">This is the print price for the size, material, sides, finish, production speed, and quantity selected. Shipping is added at checkout. Ground is $8.95 and free at $75. Card, Apple Pay, and Google Pay are not connected. A test order is paid in cash on delivery or at pickup until card billing is on.</p>
      <p id="form-error" class="error" role="alert"></p>
      <button class="button" id="add-to-order" type="submit">Add to cart</button>
    </form>
  </div>
  ${copy}
  <dl class="specs">${specs}</dl>
  <h2>Questions about ${esc(product.name.toLowerCase())}</h2>
  ${faqHtml(product.faqs)}
  <h2>File guides</h2>
  <div class="text-links">${related}</div>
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
      title: `${guide.title} | Stevdan Graphics`,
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

function simplePage({ title, description, path, h1, kicker, body, schemas = [] }) {
  const crumb = crumbs([
    { name: 'Home', path: '/' },
    { name: h1, path },
  ])
  return shell(
    { title, description, path, schemas: [crumb.schema, ...schemas] },
    `${crumb.html}
<article class="wrap sheet">
  <p class="kicker">${kicker}</p>
  <h1>${esc(h1)}</h1>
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

write('index.html', homePage())
for (const product of products) write(`${product.slug}.html`, productPage(product))
for (const guide of guides) write(`guides/${guide.slug}.html`, guidePage(guide))

const howFaqs = [
  ['What can I order?', 'Business cards, postcards, die-cut postcards, flyers, posters, stickers, banners, and letterhead.'],
  ['Do I need my own design?', 'No. Each product page has three layouts. You can also upload a PDF, PNG, or JPG.'],
]
write(
  'how-it-works.html',
  simplePage({
    title: 'How Custom Printing Orders Work | Stevdan Graphics',
    description:
      'See how a Stevdan Graphics order works: choose a product, pick a design or upload a file, set the options, and ship it in the U.S.',
    path: '/how-it-works.html',
    h1: 'How custom printing orders work',
    kicker: 'Ordering',
    schemas: [faqSchema(howFaqs)],
    body: `<p class="lede">An order is a product, a design or a file, a quantity, and a U.S. address. The price is on the product page before you add it.</p>
<ol class="steps">
  <li><strong>Open a product</strong><span>Each product page is one kind of print, with the sizes and stocks that page can price.</span></li>
  <li><strong>Choose a layout or upload</strong><span>Rule, Block, and Split are the three layouts. Upload replaces the layout with your file name.</span></li>
  <li><strong>Set size, stock, and quantity</strong><span>The price changes when those change. Notes are for names, colors, or a cut path.</span></li>
  <li><strong>Ship it nationwide</strong><span>Ground shipping is $8.95, or free at $75. Faster shipping is $18.95.</span></li>
  <li><strong>Pay cash on delivery for this test</strong><span>Cash is the only billing method that works today. Card, Apple Pay, and Google Pay come next, and cash is removed when they are on.</span></li>
</ol>
${faqHtml(howFaqs)}`,
  }),
)

write(
  'shipping.html',
  simplePage({
    title: 'Nationwide Print Shipping | Stevdan Graphics',
    description:
      'Stevdan Graphics ships print orders nationwide in the United States. Ground shipping is $8.95 and free at $75. Faster shipping is $18.95.',
    path: '/shipping.html',
    h1: 'Nationwide shipping',
    kicker: 'Shipping',
    body: `<p class="lede">Print orders ship to U.S. addresses. Ground shipping is $8.95 and free when the print total is $75 or more.</p>
<dl class="specs">
  <div><dt>Pickup</dt><dd>Free at 459 S Broadway, Hicksville, NY 11801.</dd></div>
  <div><dt>Ground</dt><dd>$8.95. Free when the print total is $75 or more.</dd></div>
  <div><dt>Faster</dt><dd>$18.95. Not free at $75.</dd></div>
  <div><dt>Hours</dt><dd><a href="${SHOP.maps}">Current hours are on the Google listing.</a></dd></div>
</dl>
<p>Cash on delivery is the test payment, including cash at pickup. Card, Apple Pay, and Google Pay are the billing methods coming next. Cash is removed when those are on. Production starts after the job ticket is reviewed.</p>`,
  }),
)

const allFaqs = [
  ...homeFaqs(),
  ['Which file types can I upload?', 'PDF, PNG, and JPG. PDF is the best file for type and for a die line.'],
  ['What is bleed?', 'Bleed is extra artwork past the cut line, usually 0.125 in, so a short cut does not leave a white edge. Read the print-ready PDF guide.'],
  ['Can I order die-cut postcards?', 'Yes. Upload a PDF with a closed path named Cut, or describe the outline in the notes.'],
]
write(
  'faq.html',
  simplePage({
    title: 'Custom Printing FAQ | Stevdan Graphics',
    description:
      'Answers on uploading print files, bleed, postcard postage, U.S. shipping, and how a Stevdan Graphics order ticket is saved.',
    path: '/faq.html',
    h1: 'Custom printing questions',
    kicker: 'FAQ',
    schemas: [faqSchema(allFaqs)],
    body: `${faqHtml(allFaqs)}
<p><a href="/guides/print-ready-pdf.html">How to make a print-ready PDF</a></p>`,
  }),
)

writeDigitalProducts()

write(
  'digital-print.html',
  simplePage({
    title: 'Digital Print and Stationery | Stevdan Graphics',
    description:
      'Stevdan Graphics prints business stationery, stickers, books, tags, brochures, and event pieces. Send the artwork. We ship nationwide in the United States.',
    path: '/digital-print.html',
    h1: 'Digital print and stationery',
    kicker: 'Digital',
    body: digitalPageBody(),
  }),
)

write(
  'scarves.html',
  simplePage({
    title: 'Custom Scarf Printing | Stevdan Graphics',
    description:
      'Stevdan Graphics prints head scarves, neck scarves, and twill scarves on stretch crepe, silk sensation, or poly cotton. Send your artwork. We ship nationwide.',
    path: '/scarves.html',
    h1: 'Custom head, neck, and twill scarves',
    kicker: 'Scarves',
    schemas: [
      faqSchema([
        ['What is the difference between a head scarf, neck scarf, and twill scarf?', 'A head scarf is the largest and is worn over the head and shoulders. A neck scarf is smaller and is worn at the neck or as a headband. A twill scarf is a narrow band tied to a bag, wrist, or shoe. All three can be made in a custom size.'],
        ['What fabrics can scarves be printed on?', 'Stretch crepe, silk sensation, or poly cotton. Stretch crepe is flexible. Silk sensation is soft with a sheen and is a substitute for silk, not silk itself. Poly cotton is a sturdy cotton-polyester blend.'],
        ['Can I print my own design?', 'Yes. Send your logo, artwork, or pattern. Stevdan Graphics reviews it before printing and you choose the scarf type, fabric, size, and where the print sits.'],
        ['What packaging is available?', 'Six styles: fully packed, wrap around, packing box, top and bottom, micro wrap around, and thread with tag.'],
        ['Do you ship scarves?', 'Yes. Stevdan Graphics ships scarf orders nationwide in the United States.'],
      ]),
    ],
    body: `<p class="lede">Stevdan Graphics prints scarves for fashion labels, boutiques, events, and companies. Choose a head scarf, neck scarf, or twill scarf, in a set size or a size you specify. We print by digital and sublimation on stretch crepe, silk sensation, or poly cotton.</p>
<div class="builder">
  <div>${scarfShots(['scarf-satin.webp'], 'Custom printed scarf by Stevdan Graphics')}</div>
  ${quoteForm('Custom scarf')}
</div>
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
<p>Send your own artwork instead of a set layout. Stevdan Graphics can also help with the design. You choose the scarf type, fabric, size, and print placement. A logo can repeat across the scarf, sit in a border, or print once. We review the file before the run so placement and color are agreed.</p>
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
<p>Send the artwork, logo, or pattern. Stevdan Graphics confirms the print method, fabric, and packaging, then prints, packs, and ships. Ground shipping is nationwide in the United States. Tell us the scarf type, size, and fabric when you request the order.</p>
<p><a class="button" href="/corporate.html">Request this scarf</a></p>
<h2>Questions</h2>
${faqHtml([
  ['What is the difference between a head scarf, neck scarf, and twill scarf?', 'A head scarf is the largest and is worn over the head and shoulders. A neck scarf is smaller and is worn at the neck or as a headband. A twill scarf is a narrow band tied to a bag, wrist, or shoe. All three can be made in a custom size.'],
  ['What fabrics can scarves be printed on?', 'Stretch crepe, silk sensation, or poly cotton. Stretch crepe is flexible. Silk sensation is soft with a sheen and is a substitute for silk, not silk itself. Poly cotton is a sturdy cotton-polyester blend.'],
  ['Can I print my own design?', 'Yes. Send your logo, artwork, or pattern. Stevdan Graphics reviews it before printing and you choose the scarf type, fabric, size, and where the print sits.'],
  ['What packaging is available?', 'Six styles: fully packed, wrap around, packing box, top and bottom, micro wrap around, and thread with tag.'],
  ['Do you ship scarves?', 'Yes. Stevdan Graphics ships scarf orders nationwide in the United States.'],
])}`,
  }),
)

write(
  'shop.html',
  simplePage({
    title: 'Print Products, Ships Nationwide | Stevdan Graphics',
    description:
      'Shop business cards, postcards, flyers, posters, stickers, banners, window graphics, and packaging. Stevdan Graphics ships nationwide.',
    path: '/shop.html',
    h1: 'Print products, shipped nationwide',
    kicker: 'Shop',
    body: `<p class="lede">Search the catalog, open a product, and set the size, material, and quantity. Priced products show the print price before they go in the cart. Quoted products confirm the price before printing.</p>
<div class="store-grid">${storeCards()}${scarfCard()}${digitalItems()
      .map(
        (item) => `<a class="store-card" href="/digital/${item.slug}.html">
        <span class="shot"><img src="/images/digital/${item.file}" alt="${esc(item.name)} printed by Stevdan Graphics"></span>
        <span class="info">
          <strong>${esc(item.name)}</strong>
          <span>${esc(item.category)}. ${esc(item.text)}</span>
          <span class="buy">Request a quote</span>
        </span>
      </a>`,
      )
      .join('')}</div>`,
  }),
)

write(
  'design.html',
  simplePage({
    title: 'Design Help for Print Files | Stevdan Graphics',
    description:
      'Get design help before a file goes on press. Stevdan Graphics checks size, bleed, and type, then prints and ships the job anywhere in the United States.',
    path: '/design.html',
    h1: 'Get design help',
    kicker: 'Design services',
    body: `<p class="lede">Send a file that is not ready, or describe the piece you need. A person reviews size, bleed, and type before it is printed. This form opens an email to the shop. It does not charge a card.</p>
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
  'samples.html',
  simplePage({
    title: 'Material Samples for Print | Stevdan Graphics',
    description:
      'Request paper and material samples from Stevdan Graphics before a large run. Say which stock you want to feel. Finished jobs ship nationwide.',
    path: '/samples.html',
    h1: 'Material samples',
    kicker: 'Samples',
    body: `<p class="lede">Sample kits are requested. They are not sold from a stock list on this page. Tell us the paper, vinyl, or fabric you want to feel before a run. This form opens an email to the shop.</p>
<form id="sample-form" class="checkout">
  <label><span>Name</span><input name="name" autocomplete="name" required></label>
  <label><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
  <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel" required></label>
  <label><span>What should we send?</span><textarea name="note" rows="4" required placeholder="16 pt matte, 13 oz vinyl, stretch crepe"></textarea></label>
  <button class="button" type="submit">Email a sample request</button>
</form>`,
  }),
)

write(
  'account.html',
  simplePage({
    title: 'Sign In | Stevdan Graphics',
    description:
      'A password sign-in is not open yet. Orders placed in this browser stay here. A Stevdan Graphics business account is a rep for repeat jobs shipped nationwide.',
    path: '/account.html',
    h1: 'Sign in',
    kicker: 'Account',
    body: `<p class="lede">A password account is not open yet. An order placed in this browser stays in this browser. A business account is a rep for repeat jobs, several products, or a file that needs a person.</p>
<div id="account-orders"></div>
<div class="actions">
  <a class="button" href="/order-status.html">Order status</a>
  <a class="button ghost" href="/wholesale.html">Open a business account</a>
</div>`,
  }),
)

write(
  'order-status.html',
  simplePage({
    title: 'Print Order Status | Stevdan Graphics',
    description:
      'Check a Stevdan Graphics order saved in this browser. Press and carrier updates appear when the shop confirms the job. Orders ship nationwide.',
    path: '/order-status.html',
    h1: 'Order status',
    kicker: 'Orders',
    body: `<p class="lede">This page shows orders saved in this browser. It does not yet follow an order across phones or computers. Press, proof, and carrier steps stay unmarked until the shop confirms them.</p>
<div id="status-root"></div>`,
  }),
)

write(
  'about.html',
  simplePage({
    title: 'About Stevdan Graphics',
    description:
      'Stevdan Graphics is a New York commercial printer with more than 40 years of heritage through Stevdan Stationers in Greenwich Village.',
    path: '/about.html',
    h1: 'Who we are',
    kicker: 'Introduction',
    body: `<p class="lede">Stevdan Graphics is a New York commercial printing and graphics company. The work covers digital printing, large-format production, custom signage, and visual branding.</p>
<p>The business carries more than 40 years of heritage through Stevdan Stationers, a family-owned shop in Greenwich Village, Manhattan. It has grown from traditional office services into a commercial printing operation at 459 S Broadway, Hicksville.</p>
<h2>Vision</h2>
<p>To be recognized for quality, innovation, and reliability in commercial printing and visual communications, with a wider wholesale and corporate network across New York and beyond.</p>
<h2>Mission</h2>
<p>Deliver high-quality printing, signage, and custom graphics through production technology, creative work, and dependable service.</p>
<h2>Core values</h2>
<ul class="values">
  <li><strong>Quality and precision.</strong> Accurate reproduction and consistent results.</li>
  <li><strong>Reliability and accountability.</strong> Clear communication from the file to the finished piece.</li>
  <li><strong>Innovation and growth.</strong> Modern presses and methods as the work changes.</li>
  <li><strong>Client partnerships.</strong> Flexible production for one project or a recurring account.</li>
</ul>`,
  }),
)

write(
  'services.html',
  simplePage({
    title: 'Print Services, Ships Nationwide | Stevdan Graphics',
    description:
      'Commercial printing, large-format graphics, signage, custom branding, and print finishing. Stevdan Graphics ships nationwide.',
    path: '/services.html',
    h1: 'Services',
    kicker: 'What we produce',
    body: `<div class="catalog-list">
  <a class="catalog-row" href="/business-cards.html"><strong>Commercial and digital printing</strong><span>Business cards, flyers, brochures, booklets, postcards, and publications.</span><em>Order</em></a>
  <a class="catalog-row" href="/posters.html"><strong>Large-format printing</strong><span>Posters, banners, adhesive vinyl, window graphics, and wall murals.</span><em>Order</em></a>
  <a class="catalog-row" href="/banners.html"><strong>Signage and displays</strong><span>Coroplast signs, storefront graphics, promotional displays, and commercial signage.</span><em>Order</em></a>
  <a class="catalog-row" href="/window-graphics.html"><strong>Custom graphics and branding</strong><span>Window graphics, decals, magnets, labels, and branded print.</span><em>Order</em></a>
  <a class="catalog-row" href="/production.html"><strong>Design and finishing</strong><span>Artwork preparation, layout support, cutting, folding, and binding.</span><em>See</em></a>
</div>`,
  }),
)

write(
  'production.html',
  simplePage({
    title: 'Print Production Equipment | Stevdan Graphics',
    description:
      'Canon Colorado UVgel, Xerox Versant 280, Summa vinyl cutting, and DTF apparel. Stevdan Graphics ships finished work nationwide.',
    path: '/production.html',
    h1: 'Production',
    kicker: 'The floor',
    body: `<ol class="steps">
  <li><strong>Canon Colorado UVgel</strong><span>Large-format UVgel printing with dual-roll media and matte or gloss for banners, vinyl, window graphics, and signage.</span></li>
  <li><strong>Xerox Versant 280</strong><span>Digital color for business cards, brochures, catalogs, and booklets, with folding and saddle-stitch finishing.</span></li>
  <li><strong>Summa vinyl cutting</strong><span>Decals, vinyl lettering, contour graphics, and custom signage.</span></li>
  <li><strong>DTF and custom apparel</strong><span>T-shirts, uniforms, and promotional apparel with DTF transfer graphics.</span></li>
</ol>
<h2>How a job moves</h2>
<ol class="steps">
  <li><strong>Artwork and prepress</strong><span>Dimensions, resolution, and a print-ready file.</span></li>
  <li><strong>Print production</strong><span>Color, material, and the press that fits the piece.</span></li>
  <li><strong>Finishing and inspection</strong><span>Cutting, folding, binding, and a quality check.</span></li>
  <li><strong>Pickup or delivery</strong><span>Packed at 459 S Broadway, or shipped.</span></li>
</ol>`,
  }),
)

write(
  'wholesale.html',
  simplePage({
    title: 'Wholesale Printing Partnerships | Stevdan Graphics',
    description:
      'Wholesale print production, print-shop partnerships, and recurring commercial accounts. Stevdan Graphics ships nationwide.',
    path: '/wholesale.html',
    h1: 'Wholesale and partnerships',
    kicker: 'Business',
    body: `<p class="lede">Stevdan Graphics takes recurring orders and larger commercial runs for businesses and other print shops.</p>
<ol class="steps">
  <li><strong>Wholesale print production</strong><span>Marketing materials, publications, signage, and custom graphics for businesses that need a production source.</span></li>
  <li><strong>Print shop partnerships</strong><span>A partner for shops that want to send out selected jobs or add large-format and specialty work.</span></li>
  <li><strong>Recurring commercial accounts</strong><span>Branded materials on a schedule, with one shop handling the coordination.</span></li>
</ol>
<p><a class="button" href="mailto:${EMAIL}">Email ${EMAIL}</a></p>`,
  }),
)

write(
  'industries.html',
  simplePage({
    title: 'Industries We Print For | Stevdan Graphics',
    description:
      'Printing and signage for real estate, retail, construction, corporate, education, and print partners across New York and Long Island.',
    path: '/industries.html',
    h1: 'Industries we serve',
    kicker: 'Who the work is for',
    body: `<p class="lede">These are the pieces each kind of business usually orders. They are product examples, not claims about a named client.</p>
<ol class="steps">
  <li><strong>Real estate and property</strong><span>Listing flyers, postcards, and window graphics. <a href="/flyers.html">Flyers</a>, <a href="/postcards.html">postcards</a>, <a href="/window-graphics.html">window graphics</a>.</span></li>
  <li><strong>Retail and hospitality</strong><span>Menus on flyer stock, posters, stickers, and storefront film. <a href="/flyers.html">Flyers</a>, <a href="/posters.html">posters</a>, <a href="/stickers.html">stickers</a>.</span></li>
  <li><strong>Construction and development</strong><span>Site banners and large posters. <a href="/banners.html">Banners</a>, <a href="/posters.html">posters</a>.</span></li>
  <li><strong>Corporate and professional</strong><span>Business cards, letterhead, and folders. <a href="/business-cards.html">Cards</a>, <a href="/stationery.html">stationery</a>.</span></li>
  <li><strong>Education and organizations</strong><span>Programs, booklets, and event banners. <a href="/flyers.html">Flyers</a>, <a href="/banners.html">banners</a>.</span></li>
  <li><strong>Print and design partners</strong><span>Overflow large-format and die-cut work. <a href="/wholesale.html">Wholesale</a>, <a href="/die-cut-postcards.html">die-cut postcards</a>.</span></li>
</ol>
<p>The pictures on each product page are shop examples. A finished client project is not shown until the shop has permission to publish it. Read the <a href="/policies.html">proof and reprint policy</a> before you send a file.</p>`,
  }),
)

write(
  'cart.html',
  shell(
    {
      title: 'Your Print Order | Stevdan Graphics',
      description: 'Review the print jobs in your Stevdan Graphics order before you add a U.S. shipping address.',
      path: '/cart.html',
      robots: 'noindex, follow',
    },
    `<article class="wrap sheet">
  <h1>Your order</h1>
  <div id="cart-root"></div>
  <p id="cart-empty">The order is empty. <a href="/business-cards.html">Start with business cards</a>.</p>
</article>`,
  ),
)

write(
  'checkout.html',
  shell(
    {
      title: 'Checkout, Cash on Delivery | Stevdan Graphics',
      description: 'Enter a U.S. address. Cash on delivery is the test payment. Card billing is not on this order yet.',
      path: '/checkout.html',
      robots: 'noindex, follow',
    },
    `<article class="wrap sheet">
  <h1>Checkout</h1>
  <p class="lede">Review the print and enter where it goes. Cash on delivery is the test payment. Card, Apple Pay, and Google Pay are next. Cash comes off when those are live.</p>
  <form id="checkout" class="checkout">
    <div id="checkout-lines"></div>
    <fieldset>
      <legend>Contact</legend>
      <label><span>Name</span><input name="name" autocomplete="name" required></label>
      <label><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
      <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel" required></label>
    </fieldset>
    <fieldset>
      <legend>Shipping</legend>
      <label class="choice"><input type="radio" name="ship" value="ground" checked> Ground, ships nationwide, $8.95 (free at $75)</label>
      <label class="choice"><input type="radio" name="ship" value="pickup"> Pickup at the shop, free</label>
      <label class="choice"><input type="radio" name="ship" value="faster"> Faster, $18.95</label>
    </fieldset>
    <fieldset id="address-fields">
      <legend>Ship to</legend>
      <label><span>Street</span><input name="street" autocomplete="address-line1" required></label>
      <label><span>City</span><input name="city" autocomplete="address-level2" required></label>
      <label><span>State</span><input name="state" autocomplete="address-level1" maxlength="2" placeholder="NY" required></label>
      <label><span>ZIP code</span><input name="zip" autocomplete="postal-code" inputmode="numeric" required></label>
    </fieldset>
    <fieldset>
      <legend>Payment, test phase</legend>
      <label class="choice"><input type="radio" name="pay" value="cod" checked> <span id="cod-label">Cash on delivery. Testing only. Pay when the order arrives.</span></label>
      <label class="choice"><input type="radio" name="pay" value="card" disabled> Card. Next billing method.</label>
      <label class="choice"><input type="radio" name="pay" value="apple" disabled> Apple Pay. Next billing method.</label>
      <label class="choice"><input type="radio" name="pay" value="google" disabled> Google Pay. Next billing method.</label>
      <p>Cash is removed when card, Apple Pay, and Google Pay are on.</p>
    </fieldset>
    <p id="checkout-total" class="price" aria-live="polite"></p>
    <p id="checkout-due" class="note"></p>
    <p id="checkout-error" class="error" role="alert"></p>
    <button class="button" type="submit">Place cash on delivery order</button>
  </form>
</article>`,
  ),
)

write(
  'order.html',
  shell(
    {
      title: 'Print Order Ticket | Stevdan Graphics',
      description: 'Your Stevdan Graphics job ticket, with the cash on delivery amount due.',
      path: '/order.html',
      robots: 'noindex, nofollow',
    },
    `<article class="wrap sheet">
  <h1>Job ticket</h1>
  <div id="order-root"><p>This browser does not have a saved ticket.</p></div>
</article>`,
  ),
)

const answerDir = join(root, 'answers')
mkdirSync(answerDir, { recursive: true })
const answerRecords = answers.map((item, index) => {
  const [slug, question, answer, href] = item
  const path = `/answers/${slug}.html`
  const description = answer.length > 160 ? `${answer.slice(0, 157).replace(/\s+\S*$/, '')}.` : answer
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
        title: question,
        description,
        path,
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
  return [path, question, description]
})
const answerLinks = answers
  .map(([slug, question]) => `<a href="/answers/${slug}.html">${esc(question)}</a>`)
  .join('')
write(
  'answers/index.html',
  simplePage({
    title: 'Printing Questions and Answers | Stevdan Graphics',
    description:
      'One hundred printing questions on bleed, paper, postcards, banners, stickers, files, and nationwide shipping from Stevdan Graphics.',
    path: '/answers/index.html',
    h1: 'Printing questions and answers',
    kicker: 'Answers',
    body: `<p class="lede">Each question has its own page, a direct answer, and a link to the product it belongs to. The list is here so you can browse it and so search engines can crawl every answer.</p>
<div class="text-links answers-index">${answerLinks}</div>`,
  }),
)

const bySlug = Object.fromEntries(products.map((product) => [product.slug, product]))
const trades = [
  {
    slug: 'restaurants',
    title: 'Printing for Restaurants | Stevdan Graphics',
    description: 'Menus, posters, stickers, and window graphics for restaurants. See starting prices and order from Stevdan Graphics. Cash on delivery.',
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
    title: 'Printing for Real Estate | Stevdan Graphics',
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
    title: 'Printing for Contractors | Stevdan Graphics',
    description: 'Site banners, project posters, and cards for contractors. See starting prices, then order. Stevdan Graphics ships banners nationwide.',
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
    title: 'Printing for Salons | Stevdan Graphics',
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
    title: 'Printing for Events | Stevdan Graphics',
    description: 'Banners, posters, flyers, and postcards for events and weddings. See starting prices and order from Stevdan Graphics. Ships in the U.S.',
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
    title: 'Printing for Packaging | Stevdan Graphics',
    description: 'Mailers, sleeves, labels, and cards for small brands. A dieline is the right file. See starting prices and order from Stevdan Graphics.',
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
    title: 'Long Island Printing | Stevdan Graphics',
    description: 'Printing for Long Island restaurants, agents, contractors, and salons. The shop is in Hicksville. Pickup is free. Orders also ship in the U.S.',
    h1: 'Printing for Long Island businesses',
    kicker: 'Long Island',
    lede: 'The press is at 459 S Broadway, Hicksville, NY 11801. A Long Island business can pick the job up there, or ship it anywhere in the United States.',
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
      return `<li><strong>${esc(name)}</strong><span>${esc(text)} Starts at $${money(low)}. <a href="/${slug}.html">Order ${esc(product.name.toLowerCase())}</a>.</span></li>`
    })
    .join('')
  return simplePage({
    title: trade.title,
    description: trade.description,
    path: `/${trade.slug}.html`,
    h1: trade.h1,
    kicker: trade.kicker,
    body: `<p class="lede">${esc(trade.lede)}</p>
<ol class="steps">${rows}</ol>
<p>Standard production is the base schedule. Faster production shortens the time on the press and raises the print price. Shipping is chosen at checkout: ground is $8.95 and free at $75, faster shipping is $18.95, and pickup at the Hicksville shop is free. The <a href="/policies.html">proof and reprint policy</a> says what happens if the file or the press is wrong.</p>
<p><a class="button" href="/shop.html">See all products</a></p>`,
  })
}

for (const trade of trades) write(`${trade.slug}.html`, tradePage(trade))

write(
  'new-york-city.html',
  simplePage({
    title: 'Printing for New York City | Stevdan Graphics',
    description:
      'New York City print jobs are made in Hicksville and shipped to the five boroughs. There is no borough shop. Pickup is on Long Island.',
    path: '/new-york-city.html',
    h1: 'Printing for New York City',
    kicker: 'New York City',
    body: `<p class="lede">There is no Stevdan shop in Manhattan, Brooklyn, Queens, the Bronx, or Staten Island. The press is in Hicksville. A city order is shipped there, or you pick it up on Long Island.</p>
<h2>The five boroughs</h2>
<ul class="steps">
  <li><strong>Manhattan</strong><span>Cards, menus, and window film ship to the address. A banner ships in a tube or flat. Nobody delivers it the same day from a Manhattan store.</span></li>
  <li><strong>Brooklyn</strong><span>Same rule as Manhattan. Ground shipping is $8.95 and free when the print total is $75.</span></li>
  <li><strong>Queens</strong><span>Queens is the closest borough to the Hicksville shop. It is still a shipment unless you drive to 459 S Broadway for pickup.</span></li>
  <li><strong>The Bronx</strong><span>Ground shipping from Hicksville. Pickup is not in the Bronx.</span></li>
  <li><strong>Staten Island</strong><span>Ground shipping from Hicksville. The ferry is not a delivery route we run.</span></li>
</ul>
<p>Restaurants, agents, contractors, and salons in the city use the same products as everywhere else. Start with <a href="/restaurants.html">restaurants</a>, <a href="/real-estate.html">real estate</a>, <a href="/contractors.html">contractors</a>, or <a href="/salons.html">salons</a>.</p>
<p><a href="/long-island.html">Long Island pickup</a> is the other choice. <a href="/new-york.html">The rest of New York State</a> ships the same way.</p>`,
  }),
)

write(
  'new-york.html',
  simplePage({
    title: 'Printing for New York State | Stevdan Graphics',
    description:
      'New York State print orders ship from Hicksville on Long Island. Pickup is only at that shop. Ground shipping is $8.95 and free at $75.',
    path: '/new-york.html',
    h1: 'Printing for New York State',
    kicker: 'New York',
    body: `<p class="lede">Outside New York City and Long Island, the order still comes from the Hicksville press. There is no second shop upstate. Ground shipping is the same price as a city shipment.</p>
<h2>How the state is served</h2>
<ul class="steps">
  <li><strong>Long Island</strong><span>Nassau and Suffolk can pick up at 459 S Broadway, Hicksville, NY 11801, when the job is ready. That is the only pickup counter. <a href="/long-island.html">Long Island details</a>.</span></li>
  <li><strong>New York City</strong><span>The five boroughs are shipped. There is no borough counter. <a href="/new-york-city.html">New York City details</a>.</span></li>
  <li><strong>Hudson Valley, Albany, Syracuse, Rochester, and Buffalo</strong><span>These orders ship ground. We do not run a truck to those cities. Faster shipping is $18.95 and is a carrier upgrade, not a local route.</span></li>
</ul>
<p>After New York, the same ground service is what reaches the rest of the United States. New York is the first place the press serves because the shop is here.</p>
<p>Every New York place we spell out is on <a href="/new-york-places.html">the New York list</a>. Hicksville is the shop. The boroughs and the upstate regions ship from there.</p>
<p><a class="button" href="/shop.html">See the products</a></p>`,
  }),
)

const placeLinks = nyPlaces.map((place) => `<a href="/${place.slug}.html">${esc(place.h1)}</a>`).join('')
for (const place of nyPlaces) {
  const points = place.points
    .map(([title, text]) => `<li><strong>${esc(title)}</strong><span>${esc(text)}</span></li>`)
    .join('')
  write(
    `${place.slug}.html`,
    simplePage({
      title: place.title,
      description: place.description,
      path: `/${place.slug}.html`,
      h1: place.h1,
      kicker: place.kicker,
      body: `<p class="lede">${esc(place.lede)}</p>
<ul class="steps">${points}</ul>
<p>Order from the <a href="/shop.html">product list</a>. Read the <a href="/policies.html">proof and reprint policy</a>. The shop phone is <a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a>.</p>
<p><a href="/new-york-places.html">All New York places</a> · <a href="/hicksville.html">Hicksville shop</a> · <a href="/new-york-city.html">New York City</a> · <a href="/long-island.html">Long Island</a></p>`,
    }),
  )
}
write(
  'new-york-places.html',
  simplePage({
    title: 'New York Print Places | Stevdan Graphics',
    description:
      'Hicksville is the shop. Nassau can pick up. Suffolk, New York City, and the rest of New York State are shipped from that press.',
    path: '/new-york-places.html',
    h1: 'New York places we print for',
    kicker: 'New York',
    body: `<p class="lede">These pages are different because the service is different. Hicksville is the counter. Nassau can drive there. Everywhere else in New York is a shipment from that shop.</p>
<div class="text-links answers-index">${placeLinks}<a href="/long-island.html">Long Island</a><a href="/new-york-city.html">New York City</a><a href="/new-york.html">New York State</a></div>`,
  }),
)

write(
  'corporate.html',
  simplePage({
    title: 'Corporate Print Rep | Stevdan Graphics',
    description:
      'A Stevdan rep takes corporate print jobs: repeat orders, messy files, and multi-product runs. Leave a number and we call you.',
    path: '/corporate.html',
    h1: 'Hand the headache to a rep',
    kicker: 'Corporate',
    body: `<p class="lede">Repeat jobs, several products, or a file that is a mess. A Stevdan rep takes it and calls you.</p>
<form id="corporate-form" class="checkout">
  <label><span>Company</span><input name="company" autocomplete="organization" required></label>
  <label><span>Your name</span><input name="name" autocomplete="name" required></label>
  <label><span>Work email</span><input name="email" type="email" autocomplete="email" required></label>
  <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel" required></label>
  <label><span>What should the rep handle?</span><textarea name="note" rows="4" required></textarea></label>
  <p id="corporate-status" class="error" role="alert"></p>
  <button class="button" type="submit">Ask for a rep</button>
</form>`,
  }),
)

write(
  'policies.html',
  simplePage({
    title: 'Proof and Reprint Policy | Stevdan Graphics',
    description:
      'Stevdan Graphics checks the file before printing. A press error is reprinted. A mistake in your file is not. Cash is due on delivery.',
    path: '/policies.html',
    h1: 'Proof, reprint, and payment',
    kicker: 'Policies',
    body: `<p class="lede">These are the rules for the file, a reprint, and payment.</p>
<h2>File check</h2>
<p>After you place the order, we check the file for size, bleed, and a cut path when the product needs one. If the file is not ready, we email you before it goes on press. This is not an online proof you approve in an account. The check is done by the shop.</p>
<h2>Reprint</h2>
<p>If the printed piece does not match the file because of a press error, we reprint it. If the file itself has the mistake, such as a wrong phone number, missing bleed, or type in the cut area, that reprint is a new order.</p>
<h2>Who prints it</h2>
<p>Stevdan Graphics, Inc. prints the work at 459 S Broadway, Hicksville, NY 11801, and ships it to U.S. addresses. The layouts on each product page are starting points. Your upload replaces them.</p>
<h2>Payment and delivery</h2>
<p>Cash on delivery, including cash at pickup, is the test payment. Card, Apple Pay, and Google Pay are next. Cash is removed when those billing methods are on. We email you when a shipped order leaves, or when a pickup order is ready.</p>
<p><a class="button" href="/shop.html">Order now</a></p>`,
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
    return stash(`<a href="${esc(url)}">${esc(label)}</a>`)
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
    ['flyer', '/flyers.html'],
    ['poster', '/posters.html'],
    ['sticker', '/stickers.html'],
    ['banner', '/banners.html'],
    ['window', '/window-graphics.html'],
    ['packag', '/packaging.html'],
    ['letterhead', '/stationery.html'],
    ['stationery', '/stationery.html'],
  ]
  return pairs.find(([word]) => value.includes(word))?.[1] || '/shop.html'
}

function educationPosts() {
  if (educationCache) return educationCache
  const dir = join(root, 'content', 'education')
  educationCache = readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .map((name) => {
      const slug = name.replace(/\.md$/, '')
      const { data, body } = parseFrontmatter(readFileSync(join(dir, name), 'utf8'))
      return {
        slug,
        title: data.title || slug,
        description: data.description || '',
        category: data.categoryName || 'Print education',
        date: data.date || '2024-01-01',
        html: markdownToHtml(body),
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
  const relatedHtml = related.map((item) => `<a href="/education/${item.slug}.html">${esc(item.title)}</a>`).join('')
  const crumb = crumbs([
    { name: 'Home', path: '/' },
    { name: 'Education', path: '/education/index.html' },
    { name: post.title, path },
  ])
  write(
    `education/${post.slug}.html`,
    shell(
      {
        title: post.title,
        description: post.description,
        path,
        schemas: [
          crumb.schema,
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: post.title,
            description: post.description,
            datePublished: post.date,
            author: { '@type': 'Organization', name: SITE_NAME },
            publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE },
            mainEntityOfPage: `${SITE}${path}`,
          },
        ],
      },
      `${crumb.html}
<article class="wrap sheet lesson">
  <p class="kicker">${esc(post.category)}</p>
  <h1>${esc(post.title)}</h1>
  ${post.html}
  <p><a class="button" href="${orderHref(`${post.title} ${post.description}`)}">Order this print</a></p>
  <h2>More in ${esc(post.category)}</h2>
  <div class="text-links">${relatedHtml}</div>
</article>`,
    ),
  )
  return [path, post.title, post.description]
})
const educationGroups = new Map()
for (const post of educationPosts()) {
  if (!educationGroups.has(post.category)) educationGroups.set(post.category, [])
  educationGroups.get(post.category).push(post)
}
const educationIndex = [...educationGroups.entries()]
  .sort((a, b) => a[0].localeCompare(b[0]))
  .map(
    ([category, posts]) =>
      `<h2>${esc(category)}</h2><div class="text-links answers-index">${posts
        .map((post) => `<a href="/education/${post.slug}.html">${esc(post.title)}</a>`)
        .join('')}</div>`,
  )
  .join('')
write(
  'education/index.html',
  simplePage({
    title: 'Print Education Library | Stevdan Graphics',
    description:
      '125 print guides on business cards, paper, banners, packaging, color, and files. Each Stevdan Graphics guide has its own page.',
    path: '/education/index.html',
    h1: 'Print education library',
    kicker: 'Education',
    body: `<p class="lede">These guides explain paper, files, color, and finishing. Each one is its own page, linked here and listed in the sitemap.</p>
${educationIndex}`,
  }),
)

function categoryCard(item) {
  return `<a class="store-card" href="${item.href}">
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
  const scene = productScenes(slug)[0]
  const { low } = range(product)
  return {
    href: `/${slug}.html`,
    name: product.name,
    text: product.blurb,
    shot: photo ? `<img src="${photo}" alt="${esc(product.name)}">` : scene.svg,
    price: `From $${money(low)}`,
  }
}

function fromDigital(file) {
  const item = digitalItems().find((entry) => entry.file === file)
  return {
    href: `/digital/${item.slug}.html`,
    name: item.name,
    text: item.text,
    shot: `<img src="/images/digital/${file}" alt="${esc(item.name)}">`,
    price: '',
  }
}

function fromScarf(id, name, file, text) {
  return {
    href: `/scarves.html#${id}`,
    name,
    text,
    shot: `<img src="/images/scarves/${file}" alt="${esc(name)}">`,
    price: '',
  }
}

const menuCategories = [
  {
    slug: 'cards',
    h1: 'Business cards',
    title: 'Business Cards | Stevdan Graphics',
    description: 'Choose a business card, postcard, die-cut card, or thank-you card. Each card has its own page. Stevdan Graphics ships nationwide.',
    note: 'Choose the card, then order that one.',
    items: [
      fromProduct('business-cards', '/images/digital/business-cards.webp'),
      fromProduct('postcards'),
      fromProduct('die-cut-postcards'),
      fromDigital('thank-you.webp'),
    ],
  },
  {
    slug: 'stationery',
    h1: 'Stationery',
    title: 'Business Stationery | Stevdan Graphics',
    description: 'Letterheads, envelopes, folders, notepads, notebooks, certificates, and calendars. Pick one, then order it. Stevdan Graphics ships nationwide.',
    note: 'Choose the stationery piece, then order that one.',
    items: [
      fromDigital('letterheads.webp'),
      fromDigital('envelopes.webp'),
      fromDigital('folders.webp'),
      fromDigital('notepads.webp'),
      fromDigital('notebooks.webp'),
      fromDigital('binding.webp'),
      fromDigital('certificates.webp'),
      fromDigital('calendars.webp'),
      fromProduct('stationery'),
    ],
  },
  {
    slug: 'marketing',
    h1: 'Marketing print',
    title: 'Flyers and Brochures | Stevdan Graphics',
    description: 'Flyers, brochures, booklets, catalogues, and menu cards. Choose one product, then order it. Stevdan Graphics ships nationwide.',
    note: 'Choose the piece, then order that one.',
    items: [
      fromProduct('flyers', '/images/digital/flyers.webp'),
      fromDigital('brochures.webp'),
      fromDigital('catalogues.webp'),
      fromDigital('menus.webp'),
    ],
  },
  {
    slug: 'signs',
    h1: 'Signs and displays',
    title: 'Signs and Displays | Stevdan Graphics',
    description: 'Posters, banners, and window graphics. Choose the sign, then order that one. Stevdan Graphics ships nationwide in the United States.',
    note: 'Choose the sign, then order that one.',
    items: [fromProduct('posters'), fromProduct('banners'), fromProduct('window-graphics')],
  },
  {
    slug: 'stickers',
    h1: 'Stickers and labels',
    title: 'Stickers and Labels | Stevdan Graphics',
    description: 'Die-cut, paper, vinyl, foil, metal, hologram, and roll labels. Choose the sticker, then order it. Stevdan Graphics ships nationwide.',
    note: 'Choose the sticker, then order that one.',
    items: [
      fromProduct('stickers', '/images/digital/sticker-diecut.webp'),
      ...['sticker-print-cut.webp', 'sticker-uv-dtf.webp', 'sticker-paper.webp', 'sticker-clear.webp', 'sticker-white-pvc.webp', 'sticker-white-ink.webp', 'sticker-epoxy.webp', 'sticker-windshield.webp', 'sticker-stencil.webp', 'sticker-foil.webp', 'sticker-metal.webp', 'sticker-emboss.webp', 'sticker-helmet.webp', 'sticker-hologram.webp', 'sticker-kraft.webp', 'sticker-roll.webp'].map(fromDigital),
    ],
  },
  {
    slug: 'tags',
    h1: 'Hang tags',
    title: 'Hang Tags | Stevdan Graphics',
    description: 'Shape-cut, folded, kraft, and translucent hang tags. Choose the tag, then order that one. Stevdan Graphics ships nationwide.',
    note: 'Choose the tag, then order that one.',
    items: ['tag-shape.webp', 'tag-folded.webp', 'tag-kraft.webp', 'tag-translucent.webp'].map(fromDigital),
  },
  {
    slug: 'books',
    h1: 'Vouchers and books',
    title: 'Vouchers and Books | Stevdan Graphics',
    description: 'Invoice books, vouchers, petty cash books, purchase orders, and delivery books. Choose one, then order it. Stevdan ships nationwide.',
    note: 'Choose the book, then order that one.',
    items: ['book-invoice.webp', 'book-payment.webp', 'book-receipt.webp', 'book-petty.webp', 'book-lpo.webp', 'book-delivery.webp'].map(fromDigital),
  },
  {
    slug: 'scarves',
    h1: 'Scarves',
    title: 'Custom Scarves | Stevdan Graphics',
    description: 'Head scarves, neck scarves, twill scarves, and a personalized scarf. Choose one, then order it. Stevdan Graphics ships nationwide.',
    note: 'Choose the scarf, then order that one.',
    items: [
      fromScarf('head', 'Head scarf', 'head-main.webp', 'Worn over the head and shoulders. Set sizes or a size you specify.'),
      fromScarf('neck', 'Neck scarf', 'neck-silk.webp', 'Worn at the neck or as a headband. Set sizes or a custom size.'),
      fromScarf('twill', 'Twill scarf', 'twill-1.webp', 'A narrow scarf for a bag, wrist, ponytail, or shoe.'),
      fromScarf('personalized', 'Personalized scarf', 'personalized.webp', 'Your artwork, on the scarf type, fabric, and size you choose.'),
    ],
  },
  {
    slug: 'more',
    h1: 'More print',
    title: 'Seals, Mats, and Promotions | Stevdan Graphics',
    description: 'Stamps, seals, car mats, table mats, door hangers, tent cards, and disc printing. Choose one, then order it. We ship nationwide.',
    note: 'Choose the piece, then order that one.',
    items: [
      fromDigital('stamp-self-ink.webp'),
      fromDigital('seal-wax.webp'),
      fromDigital('seal-emboss.webp'),
      fromDigital('car-mat.webp'),
      fromDigital('table-mat.webp'),
      fromDigital('compliment.webp'),
      fromDigital('coupons.webp'),
      fromDigital('scratch.webp'),
      fromDigital('door-hanger.webp'),
      fromDigital('tent-card.webp'),
      fromDigital('cd.webp'),
      fromDigital('cd-cover.webp'),
      fromProduct('packaging'),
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
  <div class="store-grid">${category.items.map(categoryCard).join('')}</div>
</article>`,
    ),
  )
  return [path, category.title, category.description]
})

const indexable = [
  ['/shop.html', 'Print Products, Ships Nationwide | Stevdan Graphics', 'Shop business cards, postcards, flyers, posters, stickers, banners, window graphics, and packaging. Stevdan Graphics ships nationwide.'],
  ['/scarves.html', 'Custom Scarf Printing | Stevdan Graphics', 'Stevdan Graphics prints head scarves, neck scarves, and twill scarves on stretch crepe, silk sensation, or poly cotton. Send your artwork. We ship nationwide.'],
  ['/digital-print.html', 'Digital Print and Stationery | Stevdan Graphics', 'Stevdan Graphics prints business stationery, stickers, books, tags, brochures, and event pieces. Send the artwork. We ship nationwide in the United States.'],
  ...digitalRecords,
  ...categoryRecords,
  ['/', 'Nationwide Commercial Printing | Stevdan Graphics', 'Order commercial printing from Stevdan Graphics and ship it in the United States. Search cards, signs, stickers, and packaging. Ground shipping is free at $75.'],
  ['/design.html', 'Design Help for Print Files | Stevdan Graphics', 'Get design help before a file goes on press. Stevdan Graphics checks size, bleed, and type, then prints and ships the job anywhere in the United States.'],
  ['/samples.html', 'Material Samples for Print | Stevdan Graphics', 'Request paper and material samples from Stevdan Graphics before a large run. Say which stock you want to feel. Finished jobs ship nationwide.'],
  ['/account.html', 'Sign In | Stevdan Graphics', 'A password sign-in is not open yet. Orders placed in this browser stay here. A Stevdan Graphics business account is a rep for repeat jobs shipped nationwide.'],
  ['/order-status.html', 'Print Order Status | Stevdan Graphics', 'Check a Stevdan Graphics order saved in this browser. Press and carrier updates appear when the shop confirms the job. Orders ship nationwide.'],
  ['/about.html', 'About Stevdan Graphics', 'Stevdan Graphics is a New York commercial printer with more than 40 years of heritage through Stevdan Stationers in Greenwich Village.'],
  ['/services.html', 'Print Services, Ships Nationwide | Stevdan Graphics', 'Commercial printing, large-format graphics, signage, custom branding, and print finishing. Stevdan Graphics ships nationwide.'],
  ['/production.html', 'Print Production Equipment | Stevdan Graphics', 'Canon Colorado UVgel, Xerox Versant 280, Summa vinyl cutting, and DTF apparel. Stevdan Graphics ships finished work nationwide.'],
  ['/wholesale.html', 'Wholesale Printing Partnerships | Stevdan Graphics', 'Wholesale print production, print-shop partnerships, and recurring commercial accounts. Stevdan Graphics ships nationwide.'],
  ['/industries.html', 'Industries We Print For | Stevdan Graphics', 'Printing and signage for real estate, retail, construction, corporate, education, and print partners across New York and Long Island.'],
  ...trades.map((trade) => [`/${trade.slug}.html`, trade.title, trade.description]),
  ['/new-york-city.html', 'Printing for New York City | Stevdan Graphics', 'New York City print jobs are made in Hicksville and shipped to the five boroughs. There is no borough shop. Pickup is on Long Island.'],
  ['/new-york.html', 'Printing for New York State | Stevdan Graphics', 'New York State print orders ship from Hicksville on Long Island. Pickup is only at that shop. Ground shipping is $8.95 and free at $75.'],
  ['/new-york-places.html', 'New York Print Places | Stevdan Graphics', 'Hicksville is the shop. Nassau can pick up. Suffolk, New York City, and the rest of New York State are shipped from that press.'],
  ...nyPlaces.map((place) => [`/${place.slug}.html`, place.title, place.description]),
  ...products.map((product) => [`/${product.slug}.html`, product.title, product.description]),
  ...guides.map((guide) => [`/guides/${guide.slug}.html`, `${guide.title} | Stevdan Graphics`, guide.description]),
  ['/how-it-works.html', 'How Custom Printing Orders Work | Stevdan Graphics', 'See how a Stevdan Graphics order works: choose a product, pick a design or upload a file, set the options, and ship it in the U.S.'],
  ['/shipping.html', 'Nationwide Print Shipping | Stevdan Graphics', 'Stevdan Graphics ships print orders nationwide in the United States. Ground shipping is $8.95 and free at $75. Faster shipping is $18.95.'],
  ['/policies.html', 'Proof and Reprint Policy | Stevdan Graphics', 'Stevdan Graphics checks the file before printing. A press error is reprinted. A mistake in your file is not. Cash is due on delivery.'],
  ['/corporate.html', 'Corporate Print Rep | Stevdan Graphics', 'A Stevdan rep takes corporate print jobs: repeat orders, messy files, and multi-product runs. Leave a number and we call you.'],
  ['/faq.html', 'Custom Printing FAQ | Stevdan Graphics', 'Answers on uploading print files, bleed, postcard postage, U.S. shipping, and how a Stevdan Graphics order ticket is saved.'],
  ['/answers/index.html', 'Printing Questions and Answers | Stevdan Graphics', 'One hundred printing questions on bleed, paper, postcards, banners, stickers, files, and nationwide shipping from Stevdan Graphics.'],
  ...answerRecords,
  ['/education/index.html', 'Print Education Library | Stevdan Graphics', '125 print guides on business cards, paper, banners, packaging, color, and files. Each Stevdan Graphics guide has its own page.'],
  ...educationRecords,
]
for (const [path, title, description] of indexable) remember(title, description, path)

writeFileSync(
  join(publicDir, 'robots.txt'),
  `User-agent: *\nAllow: /\nDisallow: /cart.html\nDisallow: /checkout.html\nDisallow: /order.html\n\nSitemap: ${SITE}/sitemap.xml\n`,
)
writeFileSync(
  join(publicDir, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable
    .map(([path]) => `  <url><loc>${SITE}${path === '/' ? '/' : path}</loc><lastmod>2026-11-28</lastmod></url>`)
    .join('\n')}\n</urlset>\n`,
)
writeFileSync(
  join(publicDir, 'favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#14120f"/><rect x="6" y="8" width="20" height="4" fill="#c4310c"/><rect x="6" y="16" width="14" height="2" fill="#f3efe6"/><rect x="6" y="21" width="10" height="2" fill="#f3efe6"/></svg>\n`,
)
mkdirSync(join(publicDir, 'og'), { recursive: true })
writeFileSync(
  join(publicDir, 'og', 'mark.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#14120f"/><rect x="0" y="0" width="1200" height="16" fill="#0c7c86"/><rect x="0" y="16" width="1200" height="16" fill="#9d2458"/><rect x="0" y="32" width="1200" height="16" fill="#d4a017"/><text x="80" y="280" fill="#f3efe6" font-family="Georgia" font-size="92">Stevdan Graphics</text><text x="80" y="380" fill="#f3efe6" font-family="Georgia" font-size="42">Custom printing online</text></svg>\n`,
)

const problems = lengths.filter((item) => {
  if (
    (item.path.startsWith('/answers/') && item.path !== '/answers/index.html') ||
    (item.path.startsWith('/education/') && item.path !== '/education/index.html')
  ) {
    return item.title.length < 20 || item.description.length < 80 || item.description.length > 160
  }
  return item.title > 60 || item.description < 120 || item.description > 160
})
console.log(lengths.map((item) => `${item.title}c title, ${item.description}c desc  ${item.path}`).join('\n'))
if (problems.length) {
  console.error('\nSEO length problems:')
  for (const item of problems) console.error(item)
  process.exit(1)
}
console.log(`\nGenerated ${lengths.length} indexable pages.`)
