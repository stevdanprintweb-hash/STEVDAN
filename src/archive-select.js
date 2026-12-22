import { products } from './data/catalog.js'
import { digitalCatalog } from './data/digital.js'

const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char])

const money = (value) => `$${Number(value).toFixed(2)}`

const productImages = {
  'business-cards': '/images/digital/business-cards.webp',
  postcards: '/images/digital/postcards.webp',
  'die-cut-postcards': '/images/digital/sticker-diecut.webp',
  flyers: '/images/digital/flyers.webp',
  posters: '/images/digital/tent-card.webp',
  stickers: '/images/digital/sticker-diecut.webp',
  banners: '/images/digital/banners.webp',
  stationery: '/images/digital/letterheads.webp',
  'window-graphics': '/images/digital/cd.webp',
  packaging: '/images/digital/packaging-inserts.webp',
}

function liveStartPrice(item) {
  const qty = Object.keys(item.base || {})[0]
  const price = qty ? item.base[qty] : null
  return Number.isFinite(Number(price)) ? money(price) : ''
}

function catalogEntries() {
  const live = products
    .filter((item) => item.base)
    .map((item) => ({
      href: `/${item.slug}.html`,
      name: item.name,
      blurb: item.blurb || '',
      price: liveStartPrice(item) ? `From ${liveStartPrice(item)}` : 'Live price',
      image: productImages[item.slug] || '/images/digital/business-cards.webp',
    }))
  const digital = digitalCatalog.flatMap((group) =>
    (group.items || []).map((item) => {
      const file = String(item.file || '').replace(/\.webp$/, '')
      return {
        href: `/digital/${file}.html`,
        name: item.name,
        blurb: item.text || '',
        price: liveStartPrice(item) ? `From ${liveStartPrice(item)}` : 'Live price',
        image: `/images/digital/${item.file}`,
      }
    }),
  )
  return [...live, ...digital]
}

export function initOptionPicker() {
  const form = document.querySelector('#options')
  if (!form || form.dataset.archivePicker === '1') return
  form.dataset.archivePicker = '1'
  form.classList.add('archive-options')
  const priceNode = document.querySelector('#price')
  if (priceNode && !form.querySelector('.pick-price')) {
    const sticky = document.createElement('div')
    sticky.className = 'pick-price'
    sticky.innerHTML = `<p class="pick-kicker">(Live print price)</p><p class="price">$<span data-pick-price>${priceNode.textContent}</span></p>`
    form.prepend(sticky)
    const sync = () => {
      const node = sticky.querySelector('[data-pick-price]')
      if (node) node.textContent = priceNode.textContent
    }
    new MutationObserver(sync).observe(priceNode, { childList: true, characterData: true, subtree: true })
    form.addEventListener('change', sync)
  }

  form.querySelectorAll('label').forEach((label) => {
    const select = label.querySelector('select')
    if (!select || label.querySelector('.pick-group')) return
    const group = document.createElement('div')
    group.className = 'pick-group'
    const title = label.querySelector('span')?.textContent?.trim() || select.name
    group.innerHTML = `<p class="pick-kicker">(${esc(title)})</p><p class="pick-hint">Select an option to set the order</p>`
    const list = document.createElement('div')
    list.className = 'pick-list'
    list.setAttribute('role', 'listbox')
    list.setAttribute('aria-label', title)

    const paint = () => {
      ;[...list.querySelectorAll('.pick-row')].forEach((row) => {
        const on = row.dataset.value === select.value
        row.classList.toggle('is-selected', on)
        row.setAttribute('aria-selected', String(on))
        const note = row.querySelector('.pick-note')
        if (note) note.hidden = !on
      })
    }

    ;[...select.options].forEach((option, index) => {
      const row = document.createElement('button')
      row.type = 'button'
      row.className = 'pick-row'
      row.dataset.value = option.value
      row.setAttribute('role', 'option')
      const noteText = option.dataset.note || option.dataset.turnNote || ''
      row.innerHTML = `<span class="pick-index">${String(index + 1).padStart(2, '0')}</span>
        <strong>${esc(option.textContent.trim())}</strong>
        <span class="pick-meta">${esc(noteText ? 'Detail' : title)}</span>
        ${noteText ? `<span class="pick-note" hidden>${esc(noteText)}</span>` : ''}`
      row.addEventListener('click', () => {
        select.value = option.value
        select.dispatchEvent(new Event('change', { bubbles: true }))
        paint()
      })
      list.append(row)
    })

    group.append(list)
    select.classList.add('pick-native')
    select.setAttribute('tabindex', '-1')
    select.setAttribute('aria-hidden', 'true')
    label.classList.add('pick-label')
    label.append(group)
    select.addEventListener('change', paint)
    paint()
  })
}

function previewPane() {
  const pane = document.createElement('aside')
  pane.className = 'catalog-preview'
  pane.innerHTML = `<p class="pick-kicker">(Preview)</p>
    <img alt="">
    <strong></strong>
    <span></span>
    <em></em>
    <a class="button buy" href="/shop.html">Open product</a>`
  return pane
}

function bindPreview(pane, source) {
  const img = pane.querySelector('img')
  const title = pane.querySelector('strong')
  const blurb = pane.querySelector('span:not(.pick-kicker)')
  const price = pane.querySelector('em')
  const link = pane.querySelector('a')
  const name = source.name || source.querySelector?.('strong')?.textContent || ''
  const text =
    source.blurb ||
    source.querySelector?.('.info > span:not(.ready-badge):not(.price-note)')?.textContent ||
    ''
  const from = source.price || source.querySelector?.('em')?.textContent || ''
  const href = source.href || source.getAttribute?.('href') || '/shop.html'
  const image = source.image || source.querySelector?.('img')?.getAttribute('src') || ''
  if (img) {
    img.src = image
    img.alt = name
  }
  if (title) title.textContent = name
  if (blurb) blurb.textContent = text
  if (price) price.textContent = from
  if (link) {
    link.href = href
    link.textContent = 'Select and order'
  }
}

export function initShopIndex() {
  const grid = document.querySelector('.store-grid')
  if (!grid || grid.dataset.archiveIndex === '1') return
  grid.dataset.archiveIndex = '1'
  document.body.classList.add('is-catalog')
  const wrap = document.createElement('div')
  wrap.className = 'catalog-stage'
  grid.parentNode.insertBefore(wrap, grid)
  const pane = previewPane()
  wrap.append(grid, pane)

  const cards = [...grid.querySelectorAll('.store-card')]
  cards.forEach((card, index) => {
    card.classList.add('catalog-row')
    if (!card.querySelector('.catalog-index')) {
      const mark = document.createElement('span')
      mark.className = 'catalog-index'
      mark.textContent = String(index + 1).padStart(2, '0')
      card.prepend(mark)
    }
    card.addEventListener('mouseenter', () => bindPreview(pane, card))
    card.addEventListener('focus', () => bindPreview(pane, card))
  })
  const first = cards.find((card) => !card.hidden) || cards[0]
  if (first) bindPreview(pane, first)
}

export function initHomeIndex() {
  if (!document.body.classList.contains('is-home')) return
  if (document.querySelector('.product-index')) return
  const stage = document.querySelector('[data-press-stage]')
  if (!stage) return
  const entries = catalogEntries()
  const section = document.createElement('section')
  section.className = 'product-index wrap'
  section.setAttribute('aria-labelledby', 'product-index-heading')
  section.innerHTML = `<div class="product-index-head">
      <p class="pick-kicker">(Catalog)</p>
      <h2 id="product-index-heading">Select a product</h2>
      <p>Select a line to preview the sample, then open the order page to choose stock, size, and quantity.</p>
    </div>
    <div class="catalog-stage">
      <div class="product-index-list" role="list"></div>
    </div>`
  const list = section.querySelector('.product-index-list')
  const pane = previewPane()
  section.querySelector('.catalog-stage').append(pane)
  entries.forEach((item, index) => {
    const row = document.createElement('a')
    row.className = 'product-index-row catalog-row'
    row.href = item.href
    row.setAttribute('role', 'listitem')
    row.innerHTML = `<span class="catalog-index">${String(index + 1).padStart(2, '0')}</span>
      <strong>${esc(item.name)}</strong>
      <span class="pick-meta">${esc(item.blurb)}</span>
      <em>${esc(item.price)}</em>`
    row.addEventListener('mouseenter', () => bindPreview(pane, item))
    row.addEventListener('focus', () => bindPreview(pane, item))
    list.append(row)
  })
  stage.insertAdjacentElement('afterend', section)
  if (entries[0]) bindPreview(pane, entries[0])
}

export function initArchiveSelect() {
  document.body.classList.add('is-archive')
  initOptionPicker()
  initShopIndex()
  initHomeIndex()
}
