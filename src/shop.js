const CART_KEY = 'stevdan-cart'
const ORDER_KEY = 'stevdan-order'
const GROUND = 8.95
const FASTER = 18.95
const FREE_AT = 75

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

function paintCount(items = readCart()) {
  document.querySelectorAll('[data-cart-count]').forEach((node) => {
    node.textContent = String(items.length)
  })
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

paintCount()

const query = new URLSearchParams(window.location.search).get('q')?.trim().toLowerCase()
const searchBox = document.querySelector('#q')
if (searchBox && query) searchBox.value = query
function filterCards(term) {
  const needle = term.trim().toLowerCase()
  document.querySelectorAll('.store-card').forEach((card) => {
    card.hidden = needle.length > 0 && !card.textContent.toLowerCase().includes(needle)
  })
}
if (query) filterCards(query)
searchBox?.addEventListener('input', () => filterCards(searchBox.value))

const builder = document.querySelector('#builder')
if (builder) {
  const form = document.querySelector('#options')
  const prices = JSON.parse(builder.dataset.prices)
  const priceNode = document.querySelector('#price')
  const errorNode = document.querySelector('#form-error')
  const fileInput = document.querySelector('#file')
  const fileNote = document.querySelector('#file-note')
  const preview = document.querySelector('#preview')
  const sizeNote = document.querySelector('#size-note')

  const factorOf = (select) => Number(select?.selectedOptions?.[0]?.dataset.factor || 1)
  const selectedPrice = () => {
    const base = Number(prices[form.size.value][form.stock.value][form.qty.value])
    const next = base * factorOf(form.sides) * factorOf(form.corners) * factorOf(form.turn)
    return Math.round(next * 100) / 100
  }

  const paintPrice = () => {
    priceNode.textContent = Number(selectedPrice()).toFixed(2)
  }

  form.size.addEventListener('change', () => {
    sizeNote.textContent = form.size.selectedOptions[0].dataset.note || ''
    paintPrice()
  })
  ;['stock', 'sides', 'corners', 'turn', 'qty'].forEach((name) => {
    form[name]?.addEventListener('change', paintPrice)
  })

  builder.querySelectorAll('.design').forEach((button) => {
    button.addEventListener('click', () => {
      builder.querySelectorAll('.design').forEach((other) => {
        other.setAttribute('aria-pressed', String(other === button))
      })
      fileInput.value = ''
      fileNote.textContent = ''
      preview.replaceChildren()
      errorNode.textContent = ''
    })
  })

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0]
    preview.replaceChildren()
    if (!file) return
    if (file.size > 25 * 1024 * 1024) {
      fileInput.value = ''
      fileNote.textContent = 'That file is over 25 MB. Export a smaller PDF and try again.'
      return
    }
    builder.querySelectorAll('.design').forEach((button) => button.setAttribute('aria-pressed', 'false'))
    fileNote.textContent = `${file.name} is attached for this order. Refreshing the page clears the file.`
    errorNode.textContent = ''
    if (file.type.startsWith('image/')) {
      const image = document.createElement('img')
      image.alt = `Preview of ${file.name}`
      image.src = URL.createObjectURL(file)
      preview.append(image)
    }
  })

  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const design = builder.querySelector('.design[aria-pressed="true"]')
    const file = fileInput.files?.[0]
    if (!design && !file) {
      errorNode.textContent = 'Choose a design or upload a file.'
      return
    }
    const item = {
      id: crypto.randomUUID(),
      slug: builder.dataset.slug,
      name: builder.dataset.name,
      design: file ? `File: ${file.name}` : design.dataset.designName,
      size: form.size.selectedOptions[0].textContent,
      stock: form.stock.selectedOptions[0].textContent,
      sides: form.sides?.selectedOptions?.[0]?.textContent || 'Front only',
      corners: form.corners?.selectedOptions?.[0]?.textContent || '',
      turn: form.turn?.selectedOptions?.[0]?.textContent || 'Standard',
      qty: form.qty.value,
      notes: form.notes.value.trim(),
      price: Number(selectedPrice()),
    }
    const items = readCart()
    items.push(item)
    writeCart(items)
    window.location.href = '/cart.html'
  })
}

function lineMarkup(item, { removable = false } = {}) {
  return `<article class="line">
    <h2>${esc(item.name)}</h2>
    <p>${esc(item.design)} · ${esc(item.size)} · ${esc(item.stock)} · ${esc(item.sides || 'Front only')}${item.corners ? ` · ${esc(item.corners)}` : ''} · ${esc(item.turn || 'Standard')} · Quantity ${esc(item.qty)}</p>
    ${item.notes ? `<p>${esc(item.notes)}</p>` : ''}
    <p class="line-price">${money(item.price)}</p>
    ${removable ? `<button type="button" data-remove="${esc(item.id)}">Remove</button>` : ''}
  </article>`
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
  paint()
}

const checkout = document.querySelector('#checkout')
if (checkout) {
  const lines = document.querySelector('#checkout-lines')
  const totalNode = document.querySelector('#checkout-total')
  const errorNode = document.querySelector('#checkout-error')
  const items = readCart()
  if (!items.length) {
    lines.innerHTML = '<p>The order is empty. <a href="/business-cards.html">Choose a product</a>.</p>'
    checkout.querySelector('button').disabled = true
  } else {
    lines.innerHTML = items.map(lineMarkup).join('')
  }

  const paintTotal = () => {
    const method = checkout.ship.value
    const goods = subtotal(readCart())
    const shipping = shipCost(goods, method)
    totalNode.textContent = `Print ${money(goods)} + shipping ${money(shipping)} = ${money(goods + shipping)}`
  }
  checkout.addEventListener('change', paintTotal)
  paintTotal()

  checkout.addEventListener('submit', (event) => {
    event.preventDefault()
    const current = readCart()
    if (!current.length) {
      errorNode.textContent = 'Add a product before you place the order.'
      return
    }
    const data = new FormData(checkout)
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
    const method = data.get('ship') === 'faster' ? 'faster' : data.get('ship') === 'ground' ? 'ground' : 'pickup'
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
    const goods = subtotal(current)
    const shipping = shipCost(goods, method)
    const order = {
      id: `SD-${Math.floor(100000 + Math.random() * 900000)}`,
      items: current,
      customer,
      method,
      shipping,
      total: goods + shipping,
      placedAt: new Date().toISOString(),
    }
    sessionStorage.setItem(ORDER_KEY, JSON.stringify(order))
    localStorage.removeItem(CART_KEY)
    paintCount([])
    window.location.href = '/order.html'
  })
}

const orderRoot = document.querySelector('#order-root')
if (orderRoot && document.querySelector('body') && window.location.pathname.endsWith('/order.html')) {
  let order = null
  try {
    order = JSON.parse(sessionStorage.getItem(ORDER_KEY) || 'null')
  } catch {
    order = null
  }
  if (order?.id) {
    const when = new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'America/New_York',
    }).format(new Date(order.placedAt))
    orderRoot.innerHTML = `<p class="kicker">Saved in this browser</p>
      <p class="price">${esc(order.id)}</p>
      <p>Saved ${esc(when)} Eastern. You were not charged. Card payment is not connected on this version.</p>
      ${order.items.map(lineMarkup).join('')}
      <h2>Ship to</h2>
      <p>${esc(order.customer.name)}<br>${esc(order.customer.street)}<br>${esc(order.customer.city)}, ${esc(order.customer.state)} ${esc(order.customer.zip)}</p>
      <p>${esc(order.customer.email)} · ${esc(order.customer.phone)}</p>
      <p>Delivery: ${order.method === 'faster' ? 'Faster' : order.method === 'ground' ? 'Ground' : 'Pickup at 459 S Broadway, Hicksville'}, ${money(order.shipping)}</p>
      <p class="price">Total ${money(order.total)}</p>`
  }
}
