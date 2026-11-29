import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { answers } from '../src/data/answers.js'
import { nyPlaces } from '../src/data/ny-places.js'
import { EMAIL, SHOP, SITE, SITE_NAME, guides, products, shopNav } from '../src/data/catalog.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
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
  const tx = (x, y, size, fill, text, weight = 700) =>
    `<text x="${x}" y="${y}" fill="${fill}" font-family="Arial, sans-serif" font-size="${size}" font-weight="${weight}">${String(text).replace(/&/g, '&amp;')}</text>`
  const frame = (label, inner) =>
    `<svg viewBox="0 0 320 200" role="img" aria-label="${label}"><rect width="320" height="200" fill="#efeae2"/>${inner}</svg>`
  const card = (name, role, phone, color) =>
    frame(
      `${name} business card`,
      `<rect x="58" y="46" width="204" height="116" rx="8" fill="#fff" filter=""/>
       <rect x="58" y="46" width="12" height="116" fill="${color}"/>
       ${tx(86, 92, 20, '#14120f', name)}
       ${tx(86, 114, 12, '#5c5348', role, 500)}
       ${tx(86, 140, 12, color, phone, 600)}`,
    )
  const scenes = {
    'business-cards': [
      ['Ellis Lane', 'Maya Ellis, broker · Hicksville', card('Ellis Lane', 'Real estate', '516-555-0148', '#3c2778')],
      ['Harbor & Rye', 'Restaurant card · both sides', card('Harbor & Rye', 'Hicksville dining', '516-555-0194', '#9d2458')],
      ['Keel Site Co', 'Contractor card · 16 pt', card('Keel Site Co', 'Site work', '516-555-0172', '#0c7c86')],
    ],
    postcards: [
      ['Ellis Lane', 'Just listed · 4 × 6 in', frame('Ellis Lane postcard', `<rect x="28" y="42" width="264" height="124" rx="4" fill="#fff"/><rect x="28" y="42" width="108" height="124" fill="#3c2778"/>${tx(152, 92, 18, '#14120f', 'Just listed')}${tx(152, 114, 13, '#5c5348', 'Ellis Lane', 500)}${tx(152, 138, 12, '#3c2778', '4 x 6 in', 600)}`)],
      ['Harbor & Rye', 'Sunday supper mailer', frame('Harbor and Rye postcard', `<rect x="28" y="42" width="264" height="124" rx="4" fill="#9d2458"/>${tx(48, 100, 26, '#fffaf2', 'Harbor & Rye')}${tx(48, 128, 14, '#d4a017', 'Sunday supper', 600)}`)],
      ['Keel Site Co', 'Open house for the job site', frame('Keel Site postcard', `<rect x="28" y="42" width="264" height="124" rx="4" fill="#0c7c86"/>${tx(48, 100, 24, '#fffaf2', 'Keel Site Co')}${tx(48, 128, 14, '#f4efe6', 'Now hiring crews', 500)}`)],
    ],
    'die-cut-postcards': [
      ['Harbor & Rye', 'Circle coaster card', frame('Harbor and Rye die-cut', `<circle cx="160" cy="104" r="72" fill="#9d2458"/>${tx(108, 100, 16, '#fffaf2', 'Harbor')}${tx(124, 122, 14, '#d4a017', '& Rye')}`)],
      ['Ellis Lane', 'Key-tag card', frame('Ellis Lane ticket card', `<rect x="46" y="62" width="228" height="84" rx="20" fill="#3c2778"/><circle cx="46" cy="104" r="14" fill="#efeae2"/><circle cx="274" cy="104" r="14" fill="#efeae2"/>${tx(78, 100, 16, '#fffaf2', 'Ellis Lane')}${tx(78, 122, 12, '#d4a017', 'Open Sunday', 500)}`)],
      ['Marlowe Room', 'Arch appointment card', frame('Marlowe Room arch card', `<path d="M78 156 V96 a82 64 0 0 1 164 0 V156 Z" fill="#14120f"/>${tx(112, 118, 16, '#fffaf2', 'Marlowe')}${tx(128, 140, 13, '#d4a017', 'Room', 500)}`)],
    ],
    flyers: [
      ['Harbor & Rye', 'Dinner menu · 8.5 × 11', frame('Harbor and Rye menu', `<rect x="104" y="18" width="112" height="164" fill="#fff"/><rect x="104" y="18" width="112" height="46" fill="#9d2458"/>${tx(118, 46, 13, '#fffaf2', 'Harbor & Rye')}${tx(118, 88, 14, '#14120f', 'Dinner')}${tx(118, 110, 11, '#5c5348', 'Mains from $18', 500)}${tx(118, 128, 11, '#5c5348', 'Hicksville', 500)}`)],
      ['Ellis Lane', 'Listing flyer · both sides', frame('Ellis Lane flyer', `<rect x="104" y="18" width="112" height="164" fill="#f7f4ff"/><rect x="116" y="34" width="88" height="52" fill="#3c2778"/>${tx(116, 112, 13, '#14120f', 'Ellis Lane')}${tx(116, 132, 11, '#5c5348', '3 bed · Nassau', 500)}${tx(116, 150, 11, '#3c2778', 'Open Sunday', 600)}`)],
      ['Parcel & Pine', 'Pack-in card · half letter', frame('Parcel and Pine flyer', `<rect x="118" y="22" width="84" height="156" fill="#fffaf2"/><rect x="118" y="22" width="84" height="28" fill="#0c7c86"/>${tx(126, 42, 11, '#fffaf2', 'Parcel')}${tx(126, 78, 13, '#14120f', '& Pine')}${tx(126, 102, 10, '#5c5348', 'Inside the box', 500)}`)],
    ],
    posters: [
      ['Harbor & Rye', 'Tonight’s special · 18 × 24', frame('Harbor and Rye poster', `<rect x="98" y="14" width="124" height="172" fill="#9d2458"/>${tx(112, 70, 16, '#fffaf2', 'Tonight')}${tx(112, 96, 18, '#d4a017', 'Harbor')}${tx(112, 122, 14, '#fffaf2', '& Rye', 500)}${tx(112, 156, 12, '#fffaf2', '18 x 24 in', 500)}`)],
      ['Keel Site Co', 'Job board · 24 × 36', frame('Keel Site poster', `<rect x="98" y="14" width="124" height="172" fill="#0c7c86"/>${tx(110, 78, 16, '#fffaf2', 'Keel Site')}${tx(110, 104, 13, '#f4efe6', 'Now hiring', 500)}${tx(110, 150, 12, '#fffaf2', '24 x 36 in', 500)}`)],
      ['Marlowe Room', 'Price list · satin', frame('Marlowe Room poster', `<rect x="98" y="14" width="124" height="172" fill="#fffaf2"/><rect x="98" y="14" width="124" height="36" fill="#14120f"/>${tx(110, 38, 13, '#d4a017', 'Marlowe')}${tx(112, 90, 16, '#14120f', 'Cut  $48')}${tx(112, 116, 16, '#14120f', 'Color $92')}${tx(112, 156, 12, '#5c5348', 'Satin poster', 500)}`)],
    ],
    stickers: [
      ['Harbor & Rye', 'Jar label · 2 × 2 in', frame('Harbor and Rye sticker', `<circle cx="160" cy="104" r="62" fill="#9d2458"/>${tx(118, 100, 16, '#fffaf2', 'Harbor')}${tx(132, 122, 14, '#d4a017', '& Rye')}`)],
      ['Parcel & Pine', 'Box seal · clear vinyl', frame('Parcel and Pine sticker', `<rect x="78" y="62" width="164" height="76" rx="38" fill="#fff" stroke="#0c7c86" stroke-width="4"/>${tx(104, 96, 16, '#0c7c86', 'Parcel')}${tx(118, 118, 14, '#14120f', '& Pine', 600)}`)],
      ['Keel Site Co', 'Hard-hat mark · 3 × 3', frame('Keel Site sticker', `<circle cx="118" cy="104" r="46" fill="#0c7c86"/><circle cx="202" cy="104" r="40" fill="#14120f"/>${tx(92, 108, 12, '#fffaf2', 'KEEL')}${tx(178, 108, 12, '#d4a017', 'SITE')}`)],
    ],
    banners: [
      ['Keel Site Co', '2 × 4 ft · hem and grommets', frame('Keel Site banner', `<rect x="18" y="68" width="284" height="68" fill="#0c7c86"/><circle cx="34" cy="84" r="4" fill="#efeae2"/><circle cx="286" cy="84" r="4" fill="#efeae2"/><circle cx="34" cy="120" r="4" fill="#efeae2"/><circle cx="286" cy="120" r="4" fill="#efeae2"/>${tx(56, 100, 22, '#fffaf2', 'Keel Site Co')}${tx(56, 122, 12, '#d4a017', 'Site banner', 500)}`)],
      ['Harbor & Rye', '3 × 6 ft storefront', frame('Harbor and Rye banner', `<rect x="18" y="64" width="284" height="76" fill="#9d2458"/>${tx(40, 100, 26, '#fffaf2', 'Harbor & Rye')}${tx(40, 124, 13, '#d4a017', 'Open for dinner', 500)}`)],
      ['Ellis Lane', 'Open house banner', frame('Ellis Lane banner', `<rect x="18" y="68" width="284" height="68" fill="#3c2778"/>${tx(40, 100, 22, '#fffaf2', 'Ellis Lane')}${tx(40, 122, 13, '#d4a017', 'Open Sunday 1–3', 500)}`)],
    ],
    stationery: [
      ['Ellis Lane', 'Letterhead · 70 lb writing', frame('Ellis Lane letterhead', `<rect x="46" y="28" width="128" height="156" fill="#fff"/>${tx(62, 56, 14, '#3c2778', 'Ellis Lane')}${tx(62, 76, 10, '#5c5348', 'Hicksville', 500)}<rect x="168" y="78" width="112" height="78" fill="#f4efe6" stroke="#14120f"/><polygon points="168,78 224,112 280,78" fill="#e7dfd4"/>${tx(188, 128, 11, '#14120f', 'Ellis Lane', 600)}`)],
      ['Harbor & Rye', 'Note card for reservations', frame('Harbor and Rye note', `<rect x="48" y="48" width="224" height="108" rx="4" fill="#fff"/>${tx(68, 92, 22, '#9d2458', 'Harbor & Rye')}${tx(68, 118, 13, '#5c5348', 'Table for two', 500)}`)],
      ['Parcel & Pine', 'Packing list sheet', frame('Parcel and Pine letterhead', `<rect x="70" y="24" width="120" height="156" fill="#fffaf2"/><rect x="70" y="24" width="120" height="22" fill="#0c7c86"/>${tx(82, 40, 12, '#fffaf2', 'Parcel & Pine')}${tx(82, 72, 11, '#5c5348', 'Packed in NY', 500)}`)],
    ],
    'window-graphics': [
      ['Harbor & Rye', 'Clear film on the glass', frame('Harbor and Rye window', `<rect x="78" y="24" width="164" height="156" fill="#d7e6ee"/><rect x="92" y="40" width="136" height="124" fill="#9d2458"/>${tx(104, 100, 16, '#fffaf2', 'Harbor')}${tx(118, 124, 16, '#d4a017', '& Rye')}`)],
      ['Marlowe Room', 'White vinyl hours panel', frame('Marlowe Room window', `<rect x="96" y="22" width="128" height="160" fill="#eef5f8"/><rect x="108" y="40" width="104" height="124" fill="#fff"/>${tx(118, 68, 13, '#14120f', 'Marlowe')}${tx(118, 96, 12, '#5c5348', 'Tue–Sat', 500)}${tx(118, 116, 12, '#5c5348', '10–7', 500)}${tx(118, 142, 11, '#9d2458', 'Walk in', 600)}`)],
      ['Ellis Lane', 'Office glass · 24 × 36', frame('Ellis Lane window', `<rect x="100" y="20" width="120" height="164" fill="#d5e4ee"/><rect x="112" y="36" width="96" height="132" fill="#3c2778"/>${tx(122, 96, 13, '#fffaf2', 'Ellis')}${tx(122, 116, 13, '#d4a017', 'Lane')}${tx(122, 146, 11, '#fffaf2', '24 x 36', 500)}`)],
    ],
    packaging: [
      ['Parcel & Pine', 'Mailer · dieline in the notes', frame('Parcel and Pine mailer', `<polygon points="70,88 160,48 250,88 160,128" fill="#d4a017"/><polygon points="70,88 160,128 160,168 70,128" fill="#b88912"/><polygon points="250,88 160,128 160,168 250,128" fill="#8c6a10"/>${tx(118, 108, 14, '#14120f', 'Parcel')}`)],
      ['Harbor & Rye', 'Sleeve for the bottle', frame('Harbor and Rye sleeve', `<rect x="86" y="46" width="148" height="112" rx="6" fill="#9d2458"/>${tx(104, 100, 16, '#fffaf2', 'Harbor')}${tx(118, 124, 14, '#d4a017', '& Rye')}`)],
      ['Keel Site Co', 'Carton label', frame('Keel Site label', `<rect x="92" y="36" width="136" height="128" fill="#e7d7b8"/><rect x="108" y="56" width="104" height="88" fill="#fff"/>${tx(118, 92, 14, '#0c7c86', 'Keel Site')}${tx(118, 114, 11, '#5c5348', 'Job carton', 500)}`)],
    ],
  }
  return (scenes[slug] || scenes['business-cards']).map(([name, note, svg]) => ({
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    name,
    note,
    svg,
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
  <meta name="theme-color" content="#14120f">
  <link rel="icon" href="/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,560;12..96,720&family=Outfit:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/src/styles.css">
  ${schemas.map((schema) => jsonLd(schema)).join('\n  ')}
</head>`
}

function header() {
  const cats = shopNav
    .map(([href, label]) => `<a href="${href}">${label}</a>`)
    .join('')
  return `<a class="skip" href="#main">Skip to content</a>
<div class="promise">Press in Hicksville · New York City and New York State ship from here · Nationwide too</div>
<header class="mast">
  <div class="bar">
    <a class="logo" href="/"><img src="/logo.svg" alt="Stevdan Graphics" width="210" height="48"></a>
    <form class="find" action="/shop.html" role="search">
      <label class="sr" for="q">Search products</label>
      <input id="q" name="q" type="search" placeholder="Search cards, banners, stickers">
    </form>
    <a class="order-link" href="/cart.html">Cart <span data-cart-count>0</span></a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
  </div>
  <nav id="site-nav" class="cats" aria-label="Products">${cats}<a href="/about.html">About</a></nav>
</header>`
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
    <nav aria-label="Guides">${guideLinks}<a href="/how-it-works.html">How ordering works</a><a href="/shipping.html">Shipping</a><a href="/hicksville.html">Hicksville</a><a href="/long-island.html">Long Island</a><a href="/new-york-city.html">New York City</a><a href="/new-york.html">New York State</a><a href="/new-york-places.html">All New York</a><a href="/policies.html">Proof and reprint</a><a href="/faq.html">FAQ</a><a href="/answers/index.html">Printing answers</a></nav>
  </div>
</footer>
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
      { '@type': 'AdministrativeArea', name: 'Long Island' },
      { '@type': 'City', name: 'New York City' },
      { '@type': 'State', name: 'New York' },
      { '@type': 'Country', name: 'United States' },
    ],
    description:
      'Stevdan Graphics prints in Hicksville on Long Island, ships to New York City and New York State, and also ships across the United States.',
  }
}

function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE,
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
    ['Can I upload my own design?', 'Yes. Every product page accepts a PDF, PNG, or JPG. You can also start from one of three layouts on the page.'],
    ['Do you ship?', 'Yes. Orders ship nationwide in the United States. Ground shipping is $8.95, and it is free when the print total is $75 or more.'],
    ['Where is the shop?', 'Stevdan Graphics, Inc., 459 S Broadway, Hicksville, NY 11801. Call (646) 796-8947. Instagram is @stevdanprints. Current hours are on the Google listing.'],
    ['Will I be charged when I place an order on this site?', 'You pay cash on delivery, or cash at the shop if you pick the order up. Checkout saves the job ticket and does not charge a card.'],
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
        <strong>${esc(product.name)}</strong>
        <p>${esc(scene.name)}</p>
        <span>${esc(scene.note)}</span>
        <em>From $${money(low)}</em>
      </a>`
    })
    .join('')
}

function homePage() {
  const faqs = homeFaqs()
  return shell(
    {
      title: 'Printing in New York | Stevdan Graphics',
      description:
        'Stevdan Graphics prints in Hicksville on Long Island. New York City and New York State orders ship from that shop. Pickup is free. The rest of the U.S. ships.',
      path: '/',
      schemas: [orgSchema(), websiteSchema(), faqSchema(faqs)],
    },
    `<section class="slider" data-slider aria-roledescription="carousel" aria-label="Start an order">
  <div class="cmyk" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
  <div class="slider-viewport">
    <article class="slide is-on" data-slide style="--slide:#3c2778">
      <p class="kicker">February 1, 2027</p>
      <h1>Start your print order</h1>
      <p>Stevdan Graphics is taking orders for that date. Pick the product, upload the file, and pay cash on delivery.</p>
      <a class="button" href="/shop.html">Start an order</a>
    </article>
    <article class="slide" data-slide hidden style="--slide:#0c7c86">
      <p class="kicker">Business cards</p>
      <h2>Cards on the press</h2>
      <p>Spot UV, both sides, and rounded corners. A card file with bleed is 3.75 by 2.25 inches.</p>
      <a class="button" href="/business-cards.html">Order cards</a>
    </article>
    <article class="slide" data-slide hidden style="--slide:#9d2458">
      <p class="kicker">Large format</p>
      <h2>Banners and signs</h2>
      <p>Vinyl banners, window graphics, and posters. Ground shipping is free when the print total reaches $75.</p>
      <a class="button" href="/banners.html">Order banners</a>
    </article>
  </div>
  <div class="slider-controls">
    <button type="button" data-slider-prev>Previous</button>
    <div class="slider-dots">
      <button type="button" data-slider-dot aria-selected="true">February 1, 2027</button>
      <button type="button" data-slider-dot aria-selected="false">Business cards</button>
      <button type="button" data-slider-dot aria-selected="false">Banners</button>
    </div>
    <button type="button" data-slider-next>Next</button>
  </div>
</section>
<section class="trust" aria-label="How ordering works">
  <div class="wrap trust-row">
    <p><strong>Design or upload</strong><span>Three layouts, or your PDF, PNG, or JPG.</span></p>
    <p><strong>Live price</strong><span>Size, stock, sides, corners, and quantity.</span></p>
    <p><strong>Ships nationwide</strong><span>Free ground shipping at $75.</span></p>
  </div>
</section>
<section class="wrap band" aria-labelledby="ny-heading">
  <h2 id="ny-heading">New York first</h2>
  <p>The press is in Hicksville. Long Island jobs can be picked up there. New York City and the rest of New York State are shipped from that shop. Other states use the same ground shipping after New York.</p>
  <div class="text-links">
    <a href="/hicksville.html">Hicksville</a>
    <a href="/nassau-county.html">Nassau</a>
    <a href="/suffolk-county.html">Suffolk</a>
    <a href="/long-island.html">Long Island</a>
    <a href="/new-york-city.html">New York City</a>
    <a href="/new-york.html">New York State</a>
    <a href="/new-york-places.html">All New York places</a>
  </div>
</section>
<section class="wrap band" aria-labelledby="trades-heading">
  <h2 id="trades-heading">Print for your business</h2>
  <div class="text-links">${[
    ['/restaurants.html', 'Restaurants'],
    ['/real-estate.html', 'Real estate'],
    ['/contractors.html', 'Contractors'],
    ['/salons.html', 'Salons'],
    ['/events.html', 'Events'],
    ['/packaging-brands.html', 'Packaging'],
    ['/long-island.html', 'Long Island'],
  ].map(([href, label]) => `<a href="${href}">${label}</a>`).join('')}</div>
</section>
<section class="wrap band" aria-labelledby="shop-heading">
  <h2 id="shop-heading">Shop print</h2>
  <p>Each picture is an example brand. Your file replaces it.</p>
  <div class="store-grid">${storeCards()}</div>
</section>
<section class="wrap band">
  <h2>How an order moves</h2>
  <ol class="steps">
    <li><strong>Choose the product</strong><span>Cards with spot UV, window graphics, signage, banners, posters, packaging, flyers, and more.</span></li>
    <li><strong>Choose a design or upload a file</strong><span>Three press layouts, or a PDF, PNG, or JPG you already have.</span></li>
    <li><strong>Ship it nationwide</strong><span>Ground shipping is $8.95, or free at $75. Faster shipping is $18.95.</span></li>
  </ol>
</section>
<section class="visit" id="visit">
  <div class="wrap">
    <p class="kicker">Contact</p>
    <h2>Ships nationwide</h2>
    <p class="visit-place">${SHOP.city}, ${SHOP.region} ${SHOP.postal} · ${SHOP.legalName}</p>
    <p class="visit-links"><a href="tel:${SHOP.phoneTel}">${SHOP.phoneDisplay}</a> <a href="${SHOP.instagram}">Instagram ${SHOP.instagramHandle}</a> <a href="${SHOP.maps}">${SHOP.googleRating} from ${SHOP.googleReviewCount} Google reviews</a></p>
    <p>Window graphics, signage, banners, posters, spot UV business cards, brochures, and custom packaging. Hours change, so check the Google listing before you drive over.</p>
  </div>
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
  const designButtons = productScenes(product.slug)
    .map(
      (scene) => `<button class="design" type="button" data-design="${scene.id}" data-design-name="${esc(scene.name)}" aria-pressed="false">
        ${scene.svg}
        <span>${esc(scene.name)}</span>
        <small>${esc(scene.note)}</small>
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
  ${copy}
  <dl class="specs">${specs}</dl>
  <div class="builder" id="builder" data-slug="${product.slug}" data-name="${esc(product.name)}" data-prices='${JSON.stringify(matrix)}'>
    <div>
      <h2 id="examples">Choose an example or upload your file</h2>
      <p class="note">These pictures show the product. They are examples, not your name. Upload a file to replace them.</p>
      <div class="designs">${designButtons}</div>
      <label class="upload">
        <span>Upload a PDF, PNG, or JPG</span>
        <input id="file" name="file" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg">
      </label>
      <p id="file-note" class="note" aria-live="polite"></p>
      <div id="preview"></div>
    </div>
    <form class="options" id="options">
      <h2>Size, stock, and quantity</h2>
      <label><span>Size</span><select name="size">${sizeOptions}</select></label>
      <p id="size-note" class="note">${esc(product.sizes[0].note)}</p>
      <label><span>Stock</span><select name="stock">${stockOptions}</select></label>
      <label><span>Sides</span><select name="sides">
        <option value="front" data-factor="1" selected>Front only</option>
        <option value="both" data-factor="1.6">Front and back</option>
      </select></label>
      ${['banners', 'posters', 'window-graphics', 'packaging'].includes(product.slug) ? '' : `<label><span>Corners</span><select name="corners">
        <option value="square" data-factor="1" selected>Square</option>
        <option value="rounded" data-factor="1.08">Rounded</option>
      </select></label>`}
      <label><span>Production</span><select name="turn">
        <option value="standard" data-factor="1" selected>Standard, ships nationwide</option>
        <option value="faster" data-factor="1.25">Faster production</option>
      </select></label>
      <label><span>Quantity</span><select name="qty">${qtyOptions}</select></label>
      <label><span>Notes for the press</span><textarea name="notes" maxlength="500" placeholder="Names, colors, or a cut path called Cut"></textarea></label>
      <p class="price">$<span id="price" aria-live="polite">${defaultPrice}</span></p>
      <p id="form-error" class="error" role="alert"></p>
      <button class="button" id="add-to-order" type="submit">Add to order</button>
    </form>
  </div>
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
  <li><strong>Pay cash on delivery</strong><span>Checkout takes the address, then cash on delivery. A confirmation email goes to you and to the shop. A card is not charged.</span></li>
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
<p>Pay cash on delivery, or cash at the shop for pickup. Production starts after the job ticket is reviewed. If the file is missing bleed or the cut path, we need a new file before printing. A card is not charged.</p>`,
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

write(
  'shop.html',
  simplePage({
    title: 'Print Products, Ships Nationwide | Stevdan Graphics',
    description:
      'Shop business cards, postcards, flyers, posters, stickers, banners, window graphics, and packaging. Stevdan Graphics ships nationwide.',
    path: '/shop.html',
    h1: 'Print products, shipped nationwide',
    kicker: 'Shop',
    body: `<p class="lede">Every tile shows an example brand on the piece. Your file replaces it. Set the size, stock, sides, corners, quantity, and production speed. The price updates before the item goes in the cart.</p>
<div class="store-grid">${storeCards()}</div>`,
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
      description: 'Enter a U.S. address and pay cash on delivery. Stevdan Graphics does not charge a card on this order.',
      path: '/checkout.html',
      robots: 'noindex, follow',
    },
    `<article class="wrap sheet">
  <h1>Checkout</h1>
  <p class="lede">Review the print, enter where it goes, and pay cash on delivery. A confirmation email goes to you and to the shop. A card is not charged.</p>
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
      <legend>Payment</legend>
      <label class="choice"><input type="radio" name="pay" value="cod" checked> <span id="cod-label">Cash on delivery. Pay when the order arrives.</span></label>
      <label class="choice"><input type="radio" name="pay" value="card" disabled> Card. Closed for this test.</label>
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
<p>Pay cash on delivery, or cash at the shop for pickup. A card is not charged. We email you when a shipped order leaves, or when a pickup order is ready. The site does not show a delivery calendar date.</p>
<p><a class="button" href="/shop.html">Order now</a></p>`,
  }),
)

const indexable = [
  ['/shop.html', 'Print Products, Ships Nationwide | Stevdan Graphics', 'Shop business cards, postcards, flyers, posters, stickers, banners, window graphics, and packaging. Stevdan Graphics ships nationwide.'],
  ['/', 'Printing in New York | Stevdan Graphics', 'Stevdan Graphics prints in Hicksville on Long Island. New York City and New York State orders ship from that shop. Pickup is free. The rest of the U.S. ships.'],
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
  ['/faq.html', 'Custom Printing FAQ | Stevdan Graphics', 'Answers on uploading print files, bleed, postcard postage, U.S. shipping, and how a Stevdan Graphics order ticket is saved.'],
  ['/answers/index.html', 'Printing Questions and Answers | Stevdan Graphics', 'One hundred printing questions on bleed, paper, postcards, banners, stickers, files, and nationwide shipping from Stevdan Graphics.'],
  ...answerRecords,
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
  if (item.path.startsWith('/answers/') && item.path !== '/answers/index.html') {
    return item.title.length < 20 || item.description.length < 80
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
