const SHOP_EMAIL = 'gstevdan@gmail.com'
const DEFAULT_FROM = 'Stevdan Graphics <orders@stevdanprints.com>'

const esc = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char])

const money = (value) => `$${Number(value).toFixed(2)}`

function text(value, max) {
  const next = String(value ?? '').trim()
  if (!next || next.length > max) return null
  return next
}

export function readOrder(raw) {
  let body = raw
  if (typeof raw === 'string') {
    if (raw.length > 20000) return { error: 'That order is too large.' }
    try {
      body = JSON.parse(raw)
    } catch {
      return { error: 'The order could not be read.' }
    }
  }
  if (!body || typeof body !== 'object') return { error: 'The order could not be read.' }
  if (!/^SD-\d{6}$/.test(body.id || '')) return { error: 'The order number is missing.' }
  if (!['ground', 'faster', 'pickup'].includes(body.method)) return { error: 'Choose a shipping method.' }
  if (body.payment !== 'cod') return { error: 'Cash on delivery is the only payment open.' }
  const customer = body.customer || {}
  const name = text(customer.name, 80)
  const email = text(customer.email, 120)
  const phone = text(customer.phone, 30)
  const street = text(customer.street, 120)
  const city = text(customer.city, 80)
  const state = text(customer.state, 2)?.toUpperCase()
  const zip = text(customer.zip, 10)
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '')) return { error: 'Add a name and a real email address.' }
  if (!phone || phone.replace(/\D/g, '').length < 10) return { error: 'Add a phone number.' }
  if (!street || !city || !/^[A-Z]{2}$/.test(state || '') || !/^\d{5}(-\d{4})?$/.test(zip || '')) {
    return { error: 'Add a U.S. street, city, state, and ZIP code.' }
  }
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 12) {
    return { error: 'The order needs at least one print job.' }
  }
  const items = []
  for (const item of body.items) {
    const price = Number(item?.price)
    const qty = text(item?.qty, 12)
    if (!qty || !Number.isFinite(price) || price < 0 || price > 100000) return { error: 'A print price is missing.' }
    const row = {
      name: text(item?.name, 80),
      design: text(item?.design, 160),
      size: text(item?.size, 80),
      stock: text(item?.stock, 80),
      sides: text(item?.sides, 40) || 'Front only',
      qty,
      price,
    }
    if (!row.name || !row.design || !row.size || !row.stock) return { error: 'A print job is incomplete.' }
    if (item?.notes) row.notes = text(item.notes, 400) || ''
    items.push(row)
  }
  const total = Number(body.total)
  const shipping = Number(body.shipping)
  if (!Number.isFinite(total) || total < 0 || total > 100000) return { error: 'The order total is missing.' }
  if (!Number.isFinite(shipping) || shipping < 0 || shipping > 1000) return { error: 'The shipping amount is missing.' }
  return {
    order: {
      id: body.id,
      items,
      customer: { name, email, phone, street, city, state, zip },
      method: body.method,
      paymentLabel: body.method === 'pickup' ? 'Cash at pickup' : 'Cash on delivery',
      shipping,
      total,
    },
  }
}

function deliveryLine(order) {
  if (order.method === 'pickup') return 'Pickup at 459 S Broadway, Hicksville, NY 11801'
  if (order.method === 'faster') return 'Faster shipping'
  return 'Ground shipping'
}

function dueLine(order) {
  return order.method === 'pickup' ? `Due at pickup ${money(order.total)}` : `Due on delivery ${money(order.total)}`
}

export function messageFor(order, audience) {
  const who = order.customer
  const rows = order.items
    .map((item) => {
      const note = item.notes ? `<br>${esc(item.notes)}` : ''
      return `<p><strong>${esc(item.name)}</strong><br>${esc(item.design)} · ${esc(item.size)} · ${esc(item.stock)} · ${esc(item.sides)} · Quantity ${esc(item.qty)}${note}<br>${money(item.price)}</p>`
    })
    .join('')
  const intro =
    audience === 'shop'
      ? `<p>New print order <strong>${esc(order.id)}</strong>.</p>`
      : `<p>Your print order <strong>${esc(order.id)}</strong> is in. Pay cash. A card was not charged.</p>`
  const html = `<div style="font-family:Georgia,serif;color:#1c1612;line-height:1.45">
  ${intro}
  ${rows}
  <p>${esc(deliveryLine(order))}. Shipping ${money(order.shipping)}.<br><strong>${esc(dueLine(order))}</strong></p>
  <p>${esc(who.name)}<br>${esc(who.street)}<br>${esc(who.city)}, ${esc(who.state)} ${esc(who.zip)}<br>${esc(who.email)} · ${esc(who.phone)}</p>
  <p>Stevdan Graphics, Inc.<br>459 S Broadway, Hicksville, NY 11801<br>(646) 796-8947</p>
</div>`
  const textBody = [
    audience === 'shop' ? `New print order ${order.id}` : `Your print order ${order.id} is in. Pay cash. A card was not charged.`,
    ...order.items.map(
      (item) =>
        `${item.name} — ${item.design}, ${item.size}, ${item.stock}, ${item.sides}, quantity ${item.qty}, ${money(item.price)}${item.notes ? `, ${item.notes}` : ''}`,
    ),
    `${deliveryLine(order)}. Shipping ${money(order.shipping)}.`,
    dueLine(order),
    `${who.name}, ${who.street}, ${who.city}, ${who.state} ${who.zip}`,
    `${who.email} · ${who.phone}`,
  ].join('\n')
  return {
    subject: audience === 'shop' ? `New print order ${order.id}` : `Your Stevdan Graphics order ${order.id}`,
    html,
    text: textBody,
  }
}

async function sendOne(fetchImpl, env, { to, replyTo, subject, html, textBody }) {
  const response = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.RESEND_FROM || DEFAULT_FROM,
      to: [to],
      reply_to: replyTo,
      subject,
      html,
      text: textBody,
    }),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    const message = String(payload.message || 'Resend did not accept the email.').replaceAll(env.RESEND_API_KEY || '___', '')
    if (message.includes('domain is not verified')) {
      return { ok: false, error: 'The confirmation email could not be sent yet because stevdanprints.com is not verified in Resend. The order is still saved.' }
    }
    return { ok: false, error: 'The confirmation email could not be sent. The order is still saved.' }
  }
  return { ok: true }
}

export async function deliverOrder(raw, env, fetchImpl = fetch) {
  if (!env.RESEND_API_KEY) return { status: 503, body: { error: 'Order email is not configured yet.' } }
  const parsed = readOrder(raw)
  if (parsed.error) return { status: 400, body: { error: parsed.error } }
  const order = parsed.order
  const shop = env.ORDER_INBOX || SHOP_EMAIL
  const customerMail = messageFor(order, 'customer')
  const customer = await sendOne(fetchImpl, env, {
    to: order.customer.email,
    replyTo: shop,
    subject: customerMail.subject,
    html: customerMail.html,
    textBody: customerMail.text,
  })
  if (!customer.ok) return { status: 502, body: { error: customer.error } }
  if (order.customer.email.toLowerCase() === shop.toLowerCase()) {
    return { status: 200, body: { ok: true, customer: true, shop: true } }
  }
  const shopMail = messageFor(order, 'shop')
  const copy = await sendOne(fetchImpl, env, {
    to: shop,
    replyTo: order.customer.email,
    subject: shopMail.subject,
    html: shopMail.html,
    textBody: shopMail.text,
  })
  if (!copy.ok) return { status: 200, body: { ok: true, customer: true, shop: false, error: copy.error } }
  return { status: 200, body: { ok: true, customer: true, shop: true } }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST.' })
    return
  }
  const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {})
  const result = await deliverOrder(raw, process.env)
  res.status(result.status).json(result.body)
}
