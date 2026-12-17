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
    if (node.classList.contains('fold-headline')) {
      const text = String(value).trim()
      const parts = text.match(/^(.+?[.!?])\s+(.+)$/)
      if (parts && parts[2]) {
        node.innerHTML = `${esc(parts[1])} <em>${esc(parts[2])}</em>`
        return
      }
    }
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
  })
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
}

export async function applyCms() {
  try {
    const response = await fetch('/api/cms')
    const data = await response.json()
    if (!data?.ok) return data
    applySite(data.site)
    for (const product of data.products || []) {
      applyProductCard(product)
      applyProductPage(product)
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
