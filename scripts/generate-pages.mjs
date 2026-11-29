import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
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

function designSvg(kind, color) {
  const ink = '#2a2158'
  const paper = '#f7f4ff'
  if (kind === 'name') {
    return `<svg viewBox="0 0 280 160" role="img" aria-label="Example name card for Stevdan Graphics"><rect width="280" height="160" fill="${paper}"/><rect x="16" y="22" width="36" height="6" fill="${color}"/><text x="16" y="58" fill="${ink}" font-family="Georgia, serif" font-size="22">Stevdan Graphics</text><text x="16" y="82" fill="${color}" font-family="Arial, sans-serif" font-size="11" letter-spacing="1.5">YOUR VISION. OUR PRINT.</text><text x="16" y="112" fill="${ink}" font-family="Arial, sans-serif" font-size="13">(646) 796-8947</text><text x="16" y="132" fill="${ink}" font-family="Arial, sans-serif" font-size="12">gstevdan@gmail.com</text></svg>`
  }
  if (kind === 'services') {
    return `<svg viewBox="0 0 280 160" role="img" aria-label="Example services card for Stevdan Graphics"><rect width="280" height="160" fill="${color}"/><text x="18" y="42" fill="${paper}" font-family="Georgia, serif" font-size="20">Stevdan</text><text x="18" y="68" fill="${paper}" font-family="Arial, sans-serif" font-size="13">Design</text><text x="18" y="88" fill="${paper}" font-family="Arial, sans-serif" font-size="13">Print</text><text x="18" y="108" fill="${paper}" font-family="Arial, sans-serif" font-size="13">Signage</text><text x="18" y="128" fill="${paper}" font-family="Arial, sans-serif" font-size="13">Brand</text><text x="120" y="128" fill="${paper}" font-family="Arial, sans-serif" font-size="12">Ships nationwide</text></svg>`
  }
  return `<svg viewBox="0 0 280 160" role="img" aria-label="Example split card for Stevdan Graphics"><rect width="108" height="160" fill="${color}"/><rect x="108" width="172" height="160" fill="${paper}"/><text x="18" y="78" fill="${paper}" font-family="Georgia, serif" font-size="28">SG</text><text x="124" y="58" fill="${ink}" font-family="Georgia, serif" font-size="16">Stevdan Graphics</text><text x="124" y="82" fill="${color}" font-family="Arial, sans-serif" font-size="11">YOUR VISION. OUR PRINT.</text><text x="124" y="112" fill="${ink}" font-family="Arial, sans-serif" font-size="12">Cards · Signs · Banners</text><text x="124" y="132" fill="${ink}" font-family="Arial, sans-serif" font-size="12">(646) 796-8947</text></svg>`
}

const designs = [
  ['name', 'Name card', 'Example: company name, tagline, phone, and email.'],
  ['services', 'Services', 'Example: design, print, signage, and brand.'],
  ['mark', 'Split mark', 'Example: initials on one side, contact line on the other.'],
]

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
<div class="promise">Ships nationwide · Free ground shipping at $75 · Design on the page or upload a file</div>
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
    <nav aria-label="Guides">${guideLinks}<a href="/how-it-works.html">How ordering works</a><a href="/shipping.html">Shipping</a><a href="/faq.html">FAQ</a></nav>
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
    areaServed: { '@type': 'Country', name: 'United States' },
    description:
      'Stevdan Graphics ships commercial printing, large-format graphics, signage, and custom branding nationwide across the United States.',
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
    ['Will I be charged when I place an order on this site?', 'No. Placing an order saves the job ticket in your browser. Card payment is not connected yet, so the site does not charge you.'],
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
      return `<a class="store-card" href="/${product.slug}.html">
        <span>Ships nationwide</span>
        <strong>${esc(product.name)}</strong>
        <p>${esc(product.blurb)}</p>
        <em>From $${money(low)}</em>
      </a>`
    })
    .join('')
}

function homePage() {
  const faqs = homeFaqs()
  return shell(
    {
      title: 'Commercial Printing, Ships Nationwide | Stevdan Graphics',
      description:
        'Order commercial printing from Stevdan Graphics. Business cards, signs, banners, and packaging ship nationwide across the United States.',
      path: '/',
      schemas: [orgSchema(), websiteSchema(), faqSchema(faqs)],
    },
    `<section class="billboard">
  <div class="wrap billboard-grid">
    <div>
      <p class="kicker">Your vision. Our print.</p>
      <h1>Commercial printing, shipped nationwide.</h1>
      <p class="lede">Stevdan Graphics prints business cards, signs, banners, window graphics, and packaging for companies across the United States. Upload a file or start from a layout. Ground shipping is $8.95, and free at $75.</p>
      <div class="actions">
        <a class="button" href="/shop.html">Shop all products</a>
        <a class="button ghost" href="/business-cards.html">Start with cards</a>
      </div>
    </div>
    <ul class="pillars" aria-label="What we do">
      <li>Design</li>
      <li>Print</li>
      <li>Signage</li>
      <li>Brand</li>
      <li>Create</li>
    </ul>
  </div>
</section>
<section class="trust" aria-label="How ordering works">
  <div class="wrap trust-row">
    <p><strong>Design or upload</strong><span>Three layouts, or your PDF, PNG, or JPG.</span></p>
    <p><strong>Live price</strong><span>Size, stock, sides, corners, and quantity.</span></p>
    <p><strong>Ships nationwide</strong><span>Free ground shipping at $75.</span></p>
  </div>
</section>
<section class="wrap band" aria-labelledby="shop-heading">
  <h2 id="shop-heading">Shop print</h2>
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
  const designButtons = designs
    .map(
      ([id, name, note]) => `<button class="design" type="button" data-design="${id}" data-design-name="${esc(name)}" aria-pressed="false">
        ${designSvg(id, product.color)}
        <span>${esc(name)}</span>
        <small>${esc(note)}</small>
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
      <p class="note">These three pieces use Stevdan Graphics details so you can see the layout. Your own file replaces them.</p>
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
  <li><strong>Save the job ticket</strong><span>This version stores the ticket in your browser. Card payment is not connected, so you are not charged.</span></li>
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
<p>Production starts after the job ticket is reviewed. If the file is missing bleed or the cut path, we need a new file before printing. This site does not charge a card yet.</p>`,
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
    body: `<p class="lede">Every product can start from a layout or your own file. Set the size, stock, sides, corners, quantity, and production speed. The price updates before the item goes in the cart.</p>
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
    body: `<ol class="steps">
  <li><strong>Real estate and property</strong><span>Brochures, listing booklets, signs, and window graphics.</span></li>
  <li><strong>Retail and hospitality</strong><span>Storefront graphics, menus, posters, decals, and displays.</span></li>
  <li><strong>Construction and development</strong><span>Site banners, project boards, and construction signs.</span></li>
  <li><strong>Corporate and professional</strong><span>Business cards, folders, company profiles, catalogs, and stationery.</span></li>
  <li><strong>Education and organizations</strong><span>Programs, booklets, banners, and posters.</span></li>
  <li><strong>Print and design partners</strong><span>Wholesale production and outsourced large-format graphics.</span></li>
</ol>`,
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
      title: 'Ship a Print Order | Stevdan Graphics',
      description: 'Enter a U.S. shipping address for your Stevdan Graphics order. Card payment is not charged on this version.',
      path: '/checkout.html',
      robots: 'noindex, follow',
    },
    `<article class="wrap sheet">
  <h1>Shipping address</h1>
  <p class="lede">The job ticket stays in this browser. Card payment is not connected, so placing the order does not charge you.</p>
  <form id="checkout" class="checkout">
    <div id="checkout-lines"></div>
    <label><span>Name</span><input name="name" autocomplete="name" required></label>
    <label><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
    <label><span>Phone</span><input name="phone" type="tel" autocomplete="tel" required></label>
    <label><span>Street</span><input name="street" autocomplete="address-line1" required></label>
    <label><span>City</span><input name="city" autocomplete="address-level2" required></label>
    <label><span>State</span><input name="state" autocomplete="address-level1" maxlength="2" placeholder="NY" required></label>
    <label><span>ZIP code</span><input name="zip" autocomplete="postal-code" inputmode="numeric" required></label>
    <fieldset>
      <legend>Shipping</legend>
      <label class="choice"><input type="radio" name="ship" value="ground" checked> Ground, ships nationwide, $8.95 (free at $75)</label>
      <label class="choice"><input type="radio" name="ship" value="pickup"> Pickup at the shop, free</label>
      <label class="choice"><input type="radio" name="ship" value="faster"> Faster, $18.95</label>
    </fieldset>
    <p id="checkout-total" class="price" aria-live="polite"></p>
    <p id="checkout-error" class="error" role="alert"></p>
    <button class="button" type="submit">Place the order</button>
  </form>
</article>`,
  ),
)

write(
  'order.html',
  shell(
    {
      title: 'Print Order Ticket | Stevdan Graphics',
      description: 'Your Stevdan Graphics job ticket, saved in this browser.',
      path: '/order.html',
      robots: 'noindex, nofollow',
    },
    `<article class="wrap sheet">
  <h1>Job ticket</h1>
  <div id="order-root"><p>This browser does not have a saved ticket.</p></div>
</article>`,
  ),
)

const indexable = [
  ['/shop.html', 'Print Products, Ships Nationwide | Stevdan Graphics', 'Shop business cards, postcards, flyers, posters, stickers, banners, window graphics, and packaging. Stevdan Graphics ships nationwide.'],
  ['/', 'Commercial Printing, Ships Nationwide | Stevdan Graphics', 'Order commercial printing from Stevdan Graphics. Business cards, signs, banners, and packaging ship nationwide across the United States.'],
  ['/about.html', 'About Stevdan Graphics', 'Stevdan Graphics is a New York commercial printer with more than 40 years of heritage through Stevdan Stationers in Greenwich Village.'],
  ['/services.html', 'Print Services, Ships Nationwide | Stevdan Graphics', 'Commercial printing, large-format graphics, signage, custom branding, and print finishing. Stevdan Graphics ships nationwide.'],
  ['/production.html', 'Print Production Equipment | Stevdan Graphics', 'Canon Colorado UVgel, Xerox Versant 280, Summa vinyl cutting, and DTF apparel. Stevdan Graphics ships finished work nationwide.'],
  ['/wholesale.html', 'Wholesale Printing Partnerships | Stevdan Graphics', 'Wholesale print production, print-shop partnerships, and recurring commercial accounts. Stevdan Graphics ships nationwide.'],
  ['/industries.html', 'Industries We Print For | Stevdan Graphics', 'Printing and signage for real estate, retail, construction, corporate, education, and print partners across New York and Long Island.'],
  ...products.map((product) => [`/${product.slug}.html`, product.title, product.description]),
  ...guides.map((guide) => [`/guides/${guide.slug}.html`, `${guide.title} | Stevdan Graphics`, guide.description]),
  ['/how-it-works.html', 'How Custom Printing Orders Work | Stevdan Graphics', 'See how a Stevdan Graphics order works: choose a product, pick a design or upload a file, set the options, and ship it in the U.S.'],
  ['/shipping.html', 'Nationwide Print Shipping | Stevdan Graphics', 'Stevdan Graphics ships print orders nationwide in the United States. Ground shipping is $8.95 and free at $75. Faster shipping is $18.95.'],
  ['/faq.html', 'Custom Printing FAQ | Stevdan Graphics', 'Answers on uploading print files, bleed, postcard postage, U.S. shipping, and how a Stevdan Graphics order ticket is saved.'],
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

const problems = lengths.filter((item) => item.title > 60 || item.description < 120 || item.description > 160)
console.log(lengths.map((item) => `${item.title}c title, ${item.description}c desc  ${item.path}`).join('\n'))
if (problems.length) {
  console.error('\nSEO length problems:')
  for (const item of problems) console.error(item)
  process.exit(1)
}
console.log(`\nGenerated ${lengths.length} indexable pages.`)
