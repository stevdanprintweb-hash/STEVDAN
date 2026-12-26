const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char])

function setText(selector, value) {
  if (value == null || value === '') return
  document.querySelectorAll(selector).forEach((node) => {
    node.textContent = value
  })
}

function setBrandLockup(selector, value) {
  if (value == null || value === '') return
  const lines = String(value)
    .split(/\n|<br\s*\/?>/i)
    .map((part) => part.trim())
    .filter(Boolean)
  document.querySelectorAll(selector).forEach((node) => {
    if (lines.length > 1) {
      node.innerHTML = lines.map((line) => esc(line)).join('<br>')
      return
    }
    node.textContent = lines[0] || value
  })
}

function setPathLabel(selector, value) {
  if (value == null || value === '') return
  document.querySelectorAll(selector).forEach((node) => {
    const label = node.querySelector('strong')
    if (label) {
      label.textContent = value
      return
    }
    node.textContent = value
  })
}

function setHref(selector, value) {
  if (!value) return
  document.querySelectorAll(selector).forEach((node) => {
    node.setAttribute('href', value)
  })
}

function setSrc(selector, value) {
  if (!value) return
  document.querySelectorAll(selector).forEach((node) => {
    node.setAttribute('src', value)
  })
}

function applySite(site) {
  if (!site) return
  setBrandLockup('[data-cms="hero.brand"]', site.heroBrand)
  setText('[data-cms="hero.headline"]', site.heroHeadline)
  setText('[data-cms="hero.lede"]', site.heroLede)
  setSrc('[data-cms="hero.image"]', site.heroImage)
  setPathLabel('[data-cms="hero.cta"]', site.heroCtaLabel)
  setHref('[data-cms="hero.cta"]', site.heroCtaHref)
  setPathLabel('[data-cms="hero.secondary"]', site.heroSecondaryLabel)
  setHref('[data-cms="hero.secondary"]', site.heroSecondaryHref)
  setText('[data-cms="catalog.kicker"]', site.catalogKicker)
  setText('[data-cms="catalog.heading"]', site.catalogHeading)
  setText('[data-cms="catalog.lede"]', site.catalogLede)
}

function startingPrice(product) {
  const qty = Object.keys(product.base || {})[0]
  const size = product.sizes?.[0]
  const stock = product.stocks?.[0]
  const base = Number(product.base?.[qty])
  if (!Number.isFinite(base)) return null
  return Math.round(base * Number(size?.factor || 1) * Number(stock?.factor || 1) * 100) / 100
}

function applyProductCard(product) {
  const cards = document.querySelectorAll(`[data-product-slug="${product.slug}"]`)
  cards.forEach((card) => {
    if (product.enabled === false) {
      card.hidden = true
      card.style.display = 'none'
      return
    }
    card.hidden = false
    card.style.display = ''
    if (product.family) card.dataset.family = product.family
    const strong = card.querySelector('strong')
    // Never target `.shot` — writing blurb text there wipes the product image.
    const blurb = card.querySelector(
      '.card-blurb, .card-copy .card-blurb, .info > span:not(.ready-badge):not(.price-note):not(.buy)',
    )
    const img = card.querySelector('.shot img, img')
    if (strong && product.name) strong.textContent = product.name
    if (blurb && product.blurb && !blurb.querySelector('img') && !blurb.classList.contains('shot')) {
      blurb.textContent = product.blurb
    }
    if (img && product.imageUrl) img.src = product.imageUrl
    const from = card.querySelector('em')
    const price = startingPrice(product)
    if (from && price != null && /^From \$/.test(from.textContent || '')) from.textContent = `From $${price.toFixed(2)}`
  })
}

function applyCustomCards(products) {
  const grid = document.querySelector('#by-product .store-grid')
  if (!grid) return
  for (const product of products || []) {
    if (!product.custom || product.enabled === false) continue
    if (grid.querySelector(`[data-product-slug="${product.slug}"]`)) continue
    const price = startingPrice(product)
    const card = document.createElement('a')
    card.className = 'store-card'
    card.href = product.path || `/product.html?slug=${encodeURIComponent(product.slug)}`
    card.dataset.productSlug = product.slug
    card.dataset.ready = 'ready'
    card.dataset.family = product.family || 'more'
    card.dataset.search = `${product.name} ${product.blurb || ''} ${product.slug}`.toLowerCase()
    card.innerHTML = `<span class="shot">${
      product.imageUrl
        ? `<img src="${esc(product.imageUrl)}" alt="${esc(product.name)}">`
        : `<span class="piece paper card"><b>${esc(product.name)}</b></span>`
    }</span>
      <span class="info">
        <strong>${esc(product.name)}</strong>
        <span>${esc(product.blurb || '')}</span>
        <em>${price != null ? `From $${price.toFixed(2)}` : 'See price'}</em>
        <span class="price-note">Live print price · ships or pickup</span>
        <span class="buy">Shop now</span>
      </span>`
    grid.appendChild(card)
  }
}

function applyCategories(categories) {
  const row = document.querySelector('.family-filters')
  if (!row || !Array.isArray(categories) || !categories.length) return
  const current = row.querySelector('[aria-pressed="true"]')?.dataset.familyFilter || 'all'
  row.innerHTML = `<button type="button" class="ready-filter" data-family-filter="all" aria-pressed="${current === 'all' ? 'true' : 'false'}">Every category</button>${categories
    .map(
      (item) =>
        `<button type="button" class="ready-filter" data-family-filter="${esc(item.id)}" aria-pressed="${current === item.id ? 'true' : 'false'}">${esc(item.label)}</button>`,
    )
    .join('')}`
}

function applyWork(items) {
  const grid = document.querySelector('#cms-work')
  if (!grid || !Array.isArray(items)) return
  grid.innerHTML = items
    .map(
      (item) => `<a class="kit-card" href="${esc(item.href || `/work.html?id=${encodeURIComponent(item.id)}`)}">
      <img src="${esc(item.image || '')}" alt="${esc(item.title || '')}" loading="lazy">
      <p class="kicker">${esc(item.label || 'Facility example')}</p>
      <strong>${esc(item.title || '')}</strong>
      <span>${esc(item.text || '')}</span>
      <em>View example</em>
    </a>`,
    )
    .join('')
}

function priceMatrix(product) {
  const matrix = {}
  for (const size of product.sizes || []) {
    matrix[size.id] = {}
    for (const stock of product.stocks || []) {
      matrix[size.id][stock.id] = {}
      for (const [qty, price] of Object.entries(product.base || {})) {
        matrix[size.id][stock.id][qty] = Math.round(Number(price) * Number(size.factor || 1) * Number(stock.factor || 1) * 100) / 100
      }
    }
  }
  return matrix
}

function productImages(product) {
  return [...new Set([product.imageUrl, ...(product.galleryUrls || [])].filter(Boolean))]
}

function applyProductGallery(root, product) {
  const images = productImages(product)
  if (!images.length) return
  const set = root.querySelector('[data-photo-set]')
  const main = root.querySelector('.photo-main')
  if (main) main.src = images[0]
  if (!set) return
  let thumbs = set.querySelector('.photo-thumbs')
  if (!thumbs) {
    thumbs = document.createElement('div')
    thumbs.className = 'photo-thumbs'
    set.appendChild(thumbs)
  }
  thumbs.innerHTML = images
    .map(
      (url, index) =>
        `<button type="button" data-src="${esc(url)}" aria-pressed="${index === 0 ? 'true' : 'false'}"><img src="${esc(url)}" alt=""></button>`,
    )
    .join('')
  thumbs.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => {
      if (main) main.src = button.dataset.src
      thumbs.querySelectorAll('button').forEach((other) => {
        other.setAttribute('aria-pressed', String(other === button))
      })
    })
  })
}

function applyProductPage(product) {
  const root = document.querySelector(`[data-cms-product="${product.slug}"]`)
  if (!root) return
  if (product.enabled === false && !root.querySelector('[data-cms-hidden-note]')) {
    const note = document.createElement('p')
    note.className = 'note'
    note.dataset.cmsHiddenNote = '1'
    note.textContent = 'This product is currently hidden from the shop. Sign in to admin to re-enable it.'
    root.prepend(note)
  }
  const h1 = root.querySelector('h1')
  if (h1 && product.h1) h1.textContent = product.h1
  if (product.name) {
    const crumb = document.querySelector('.crumbs [aria-current="page"]')
    if (crumb && location.pathname.endsWith('/product.html')) crumb.textContent = product.name
  }
  const from = root.querySelector('.product-from')
  const start = startingPrice(product)
  if (from && start != null) from.textContent = `From $${start.toFixed(2)} · Free artwork check · Pickup or U.S. shipping`
  const qtyNote = root.querySelector('.order-panel-note')
  const qtys = Object.keys(product.base || {})
  if (qtyNote && qtys.length) {
    qtyNote.textContent = `Choose size, stock, quantity, and speed. The print price updates here. Quantities run from ${qtys[0]} to ${qtys.at(-1)}.`
  }
  const images = productImages(product)
  const placeholder = root.querySelector('.piece.paper.card')
  if (placeholder && images.length) {
    const figure = document.createElement('div')
    figure.className = 'photo-set'
    figure.dataset.photoSet = '1'
    figure.innerHTML = `<img class="photo-main" src="${esc(images[0])}" alt="${esc(product.name || '')}">`
    placeholder.replaceWith(figure)
  }
  applyProductGallery(root, product)
  if (Array.isArray(product.copy) && product.copy.length) {
    const copyNodes = root.querySelectorAll('[data-cms-copy]')
    if (copyNodes.length) {
      copyNodes.forEach((node, index) => {
        if (product.copy[index]) node.textContent = product.copy[index]
      })
    }
  }
  const builder = document.querySelector('#builder')
  if (builder && product.name) builder.dataset.name = product.name
  if (builder && product.sizes?.length && product.stocks?.length && product.base) {
    const matrix = priceMatrix(product)
    builder.dataset.prices = JSON.stringify(matrix)
    builder.dataset.cmsCatalog = '1'
    const size = builder.querySelector('select[name="size"]')
    const stock = builder.querySelector('select[name="stock"]')
    const qty = builder.querySelector('select[name="qty"]')
    if (size) {
      const custom = size.querySelector('option[value="custom"]')
      size.innerHTML = product.sizes
        .map(
          (item, index) =>
            `<option value="${esc(item.id)}" data-note="${esc(item.note || '')}"${index === 0 ? ' selected' : ''}>${esc(item.label)}</option>`,
        )
        .join('')
      if (custom) size.appendChild(custom)
      else {
        size.insertAdjacentHTML(
          'beforeend',
          '<option value="custom" data-note="Enter custom width and height below. Price scales from the standard size by area.">Custom size</option>',
        )
      }
    }
    if (stock) {
      stock.innerHTML = product.stocks
        .map((item, index) => `<option value="${esc(item.id)}"${index === 0 ? ' selected' : ''}>${esc(item.label)}</option>`)
        .join('')
    }
    if (qty) {
      qty.innerHTML = Object.keys(product.base)
        .map((item, index) => `<option value="${esc(item)}"${index === 0 ? ' selected' : ''}>${esc(item)}</option>`)
        .join('')
    }
    builder.dispatchEvent(new CustomEvent('stevdan-catalog', { detail: { prices: matrix, product } }))
  }
}

function bindCustomProductShell() {
  if (!location.pathname.endsWith('/product.html')) return
  const slug = new URLSearchParams(location.search).get('slug') || ''
  const article = document.querySelector('[data-cms-product]')
  const builder = document.querySelector('#builder')
  if (article) article.dataset.cmsProduct = slug
  if (builder && slug) builder.dataset.slug = slug
}

export async function applyCms() {
  try {
    bindCustomProductShell()
    const response = await fetch('/api/cms')
    const data = await response.json()
    if (!data?.ok) return data
    applySite(data.site)
    applyCategories(data.categories)
    applyWork(data.work)
    for (const product of data.products || []) {
      applyProductCard(product)
      applyProductPage(product)
    }
    applyCustomCards(data.products)
    if (location.pathname.endsWith('/product.html')) {
      const slug = new URLSearchParams(location.search).get('slug') || ''
      const product = (data.products || []).find((item) => item.slug === slug)
      const heading = document.querySelector('[data-cms-product] h1')
      if (!product && heading) heading.textContent = 'This product is not in the shop.'
      if (product?.enabled === false && heading) heading.textContent = 'This product is hidden from the shop.'
    }
    const workRoot = document.querySelector('[data-cms-work]')
    if (workRoot && Array.isArray(data.work)) {
      const id = new URLSearchParams(location.search).get('id') || ''
      const item = data.work.find((entry) => entry.id === id)
      if (item) {
        const title = document.querySelector('h1')
        const lede = workRoot.querySelector('.lede')
        document.title = `${item.title} | Stevdan Prints`
        const gallery = workRoot.querySelector('.kit-hero-gallery')
        if (title) title.textContent = item.title
        if (lede) lede.textContent = item.text
        if (gallery) {
          gallery.innerHTML = (item.images?.length ? item.images : [item.image])
            .filter(Boolean)
            .map((src, index) => `<img src="${esc(src)}" alt="${esc(item.title)} photo ${index + 1}" loading="lazy">`)
            .join('')
        }
      }
    }
    return data
  } catch {
    return null
  }
}

export function cmsProductOptionHtml(products) {
  return (products || [])
    .map((product) => `<option value="${esc(product.slug)}">${esc(product.name)}</option>`)
    .join('')
}
