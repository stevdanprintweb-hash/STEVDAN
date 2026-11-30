import { EMAIL } from './data/catalog.js'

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

function paymentCopy(method) {
  if (method === 'pickup') {
    return {
      label: 'Cash at pickup. Testing only. Pay when you collect the order.',
      due: 'Due at pickup',
      ticket: 'This is the test payment. Pay this amount in cash when you pick up the order. Cash is removed when card billing is on.',
    }
  }
  return {
    label: 'Cash on delivery. Testing only. Pay when the order arrives.',
    due: 'Due on delivery',
    ticket: 'This is the test payment. Pay this amount in cash when the order is delivered. Cash is removed when card billing is on.',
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
      <p>Checkout uses cash on delivery while billing is in test.</p>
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
  const dueNode = document.querySelector('#checkout-due')
  const errorNode = document.querySelector('#checkout-error')
  const addressFields = document.querySelector('#address-fields')
  const codLabel = document.querySelector('#cod-label')
  const items = readCart()
  if (!items.length) {
    lines.innerHTML = '<p>The order is empty. <a href="/business-cards.html">Choose a product</a>.</p>'
    checkout.querySelector('button').disabled = true
  } else {
    lines.innerHTML = items.map(lineMarkup).join('')
  }

  const shipMethod = () => {
    const value = checkout.ship.value
    if (value === 'faster' || value === 'pickup') return value
    return 'ground'
  }

  const paintTotal = () => {
    const method = shipMethod()
    const copy = paymentCopy(method)
    const goods = subtotal(readCart())
    const shipping = shipCost(goods, method)
    const due = goods + shipping
    const pickup = method === 'pickup'
    addressFields.hidden = pickup
    for (const input of addressFields.querySelectorAll('input')) {
      input.required = !pickup
      input.disabled = pickup
    }
    codLabel.textContent = copy.label
    checkout.querySelector('button').textContent = pickup ? 'Place cash at pickup order' : 'Place cash on delivery order'
    totalNode.textContent = `Print ${money(goods)} + shipping ${money(shipping)} = ${money(due)}`
    dueNode.textContent = `${copy.due}: ${money(due)}. No card is charged.`
  }
  checkout.addEventListener('change', paintTotal)
  paintTotal()

  checkout.addEventListener('submit', async (event) => {
    event.preventDefault()
    const current = readCart()
    if (!current.length) {
      errorNode.textContent = 'Add a product before you place the order.'
      return
    }
    const data = new FormData(checkout)
    if (data.get('pay') !== 'cod') {
      errorNode.textContent = 'Cash on delivery is the test payment. Card billing is not on yet.'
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
    const goods = subtotal(current)
    const shipping = shipCost(goods, method)
    const order = {
      id: `SD-${Math.floor(100000 + Math.random() * 900000)}`,
      items: current,
      customer,
      method,
      payment: 'cod',
      paymentLabel: method === 'pickup' ? 'Cash at pickup' : 'Cash on delivery',
      shipping,
      total: Math.round((goods + shipping) * 100) / 100,
      placedAt: new Date().toISOString(),
    }
    const button = checkout.querySelector('button')
    button.disabled = true
    errorNode.textContent = 'Sending the confirmation…'
    try {
      const response = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order),
      })
      const payload = await response.json().catch(() => ({}))
      order.email = response.ok
        ? { ok: true, shop: payload.shop !== false }
        : { ok: false, error: payload.error || 'The confirmation email was not sent.' }
    } catch {
      order.email = { ok: false, error: 'The confirmation email was not sent.' }
    }
    const saved = JSON.stringify(order)
    sessionStorage.setItem(ORDER_KEY, saved)
    localStorage.setItem(ORDER_KEY, saved)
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
  if (order?.id) {
    const when = new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'America/New_York',
    }).format(new Date(order.placedAt))
    const copy = paymentCopy(order.method)
    orderRoot.innerHTML = `<p class="kicker">Order placed</p>
      <p class="price">${esc(order.id)}</p>
      <p>Placed ${esc(when)} Eastern.</p>
      ${order.items.map(lineMarkup).join('')}
      <h2>${order.method === 'pickup' ? 'Pickup' : 'Ship to'}</h2>
      <p>${esc(order.customer.name)}<br>${esc(order.customer.street)}<br>${esc(order.customer.city)}, ${esc(order.customer.state)} ${esc(order.customer.zip)}</p>
      <p>${esc(order.customer.email)} · ${esc(order.customer.phone)}</p>
      <p>Delivery: ${order.method === 'faster' ? 'Faster' : order.method === 'ground' ? 'Ground' : 'Pickup at the shop'}, ${money(order.shipping)}</p>
      <h2>Payment</h2>
      <p>${esc(order.paymentLabel || 'Cash on delivery')}</p>
      <p>${esc(copy.ticket)}</p>
      <p class="price">${esc(copy.due)} ${money(order.total)}</p>
      <p>${
        order.email?.ok
          ? `Confirmation sent to ${esc(order.customer.email)}${order.email.shop === false ? '. The shop copy was not sent.' : ' and to the shop.'}`
          : esc(order.email?.error || 'The confirmation email was not sent.')
      }</p>
      ${order.email?.ok ? '' : `<p><a class="button" href="${ticketMail(order, copy)}">Send this ticket to the shop</a></p>`}`
  }
}

const callDesk = document.querySelector('#call-desk')
document.querySelectorAll('[data-open-call]').forEach((button) => {
  button.addEventListener('click', () => callDesk?.showModal())
})
document.querySelector('[data-close-call]')?.addEventListener('click', () => callDesk?.close())

async function sendDesk(form, status, payload) {
  status.textContent = 'Sending…'
  try {
    const response = await fetch('/api/desk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const body = await response.json().catch(() => ({}))
    status.textContent = body.message || body.error || 'The request was not sent. Call (646) 796-8947.'
    if (response.ok) form.reset()
  } catch {
    status.textContent = 'The request was not sent. Call (646) 796-8947.'
  }
}

document.querySelector('#call-form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  const data = new FormData(event.currentTarget)
  sendDesk(event.currentTarget, document.querySelector('#call-status'), {
    kind: 'call',
    name: data.get('name'),
    phone: data.get('phone'),
    note: data.get('note'),
  })
})

document.querySelector('#corporate-form')?.addEventListener('submit', (event) => {
  event.preventDefault()
  const data = new FormData(event.currentTarget)
  sendDesk(event.currentTarget, document.querySelector('#corporate-status'), {
    kind: 'corporate',
    company: data.get('company'),
    name: data.get('name'),
    email: data.get('email'),
    phone: data.get('phone'),
    note: data.get('note'),
  })
})
