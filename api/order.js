const SHOP_EMAIL = 'gstevdan@gmail.com'
const WEBSITE_EMAIL = 'stevdanprintweb@gmail.com'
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
      corners: text(item?.corners, 40) || '',
      turn: text(item?.turn, 60) || '',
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

function specLine(item) {
  return [item.size, item.stock, item.sides, item.corners, item.turn].filter(Boolean).join(' · ')
}

export function messageFor(order, audience) {
  const who = order.customer
  const goods = order.items.reduce((sum, item) => sum + item.price, 0)
  const dueLabel = order.method === 'pickup' ? 'Due at pickup' : 'Due on delivery'
  const headline = audience === 'shop' ? 'New order for the press' : 'Your print order is in'
  const intro =
    audience === 'shop'
      ? `${who.name} placed ${order.id}. Review the job below.`
      : `Thank you, ${who.name}. Order ${order.id} is saved. Pay cash. A card was not charged.`
  const itemRows = order.items
    .map(
      (item) => `<tr>
        <td style="padding:14px 16px;border-bottom:1px solid #ddd4c4;font-family:Georgia,serif;font-size:18px;color:#14120f;">
          <strong>${esc(item.name)}</strong><br>
          <span style="font-family:Arial,sans-serif;font-size:13px;color:#5c5348;">${esc(item.design)}<br>${esc(specLine(item))}${item.notes ? `<br>${esc(item.notes)}` : ''}</span>
        </td>
        <td style="padding:14px 8px;border-bottom:1px solid #ddd4c4;font-family:Arial,sans-serif;font-size:14px;color:#14120f;text-align:center;">${esc(item.qty)}</td>
        <td style="padding:14px 16px;border-bottom:1px solid #ddd4c4;font-family:Georgia,serif;font-size:18px;color:#3c2778;text-align:right;">${money(item.price)}</td>
      </tr>`,
    )
    .join('')
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;background:#f4f0e6;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f0e6;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:#fffaf2;">
        <tr>
          <td width="150" height="8" bgcolor="#0c7c86" style="background:#0c7c86;font-size:0;line-height:0;">&nbsp;</td>
          <td width="150" height="8" bgcolor="#9d2458" style="background:#9d2458;font-size:0;line-height:0;">&nbsp;</td>
          <td width="150" height="8" bgcolor="#d4a017" style="background:#d4a017;font-size:0;line-height:0;">&nbsp;</td>
          <td width="150" height="8" bgcolor="#14120f" style="background:#14120f;font-size:0;line-height:0;">&nbsp;</td>
        </tr>
        <tr><td colspan="4" bgcolor="#3c2778" style="background:#3c2778;padding:28px 32px 24px;">
          <p style="margin:0;font-family:Arial,sans-serif;font-size:12px;letter-spacing:2px;color:#d4a017;">STEVDAN GRAPHICS</p>
          <p style="margin:8px 0 0;font-family:Georgia,serif;font-size:32px;line-height:1.05;color:#fffaf2;">${esc(headline)}</p>
          <p style="margin:12px 0 0;font-family:Arial,sans-serif;font-size:16px;line-height:1.45;color:#e4dcf6;">${esc(intro)}</p>
          <p style="margin:18px 0 0;display:inline-block;background:#d4a017;color:#14120f;font-family:Arial,sans-serif;font-size:14px;letter-spacing:1px;padding:8px 12px;"><strong>${esc(order.id)}</strong> · ${esc(order.paymentLabel)}</p>
        </td></tr>
        <tr><td colspan="4" style="padding:8px 24px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td style="padding:16px 16px 8px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:1px;color:#9d2458;">PRINT JOB</td>
              <td style="padding:16px 8px 8px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:1px;color:#9d2458;text-align:center;">QTY</td>
              <td style="padding:16px 16px 8px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:1px;color:#9d2458;text-align:right;">PRICE</td>
            </tr>
            ${itemRows}
          </table>
        </td></tr>
        <tr><td colspan="4" style="padding:8px 24px 20px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f0e6;">
            <tr><td style="padding:14px 16px;font-family:Arial,sans-serif;font-size:14px;color:#5c5348;">Print</td><td style="padding:14px 16px;font-family:Arial,sans-serif;font-size:14px;color:#14120f;text-align:right;">${money(goods)}</td></tr>
            <tr><td style="padding:0 16px 14px;font-family:Arial,sans-serif;font-size:14px;color:#5c5348;">${esc(deliveryLine(order))}</td><td style="padding:0 16px 14px;font-family:Arial,sans-serif;font-size:14px;color:#14120f;text-align:right;">${money(order.shipping)}</td></tr>
            <tr><td bgcolor="#3c2778" style="background:#3c2778;padding:16px;font-family:Arial,sans-serif;font-size:14px;letter-spacing:1px;color:#fffaf2;">${esc(dueLabel).toUpperCase()}</td><td bgcolor="#3c2778" style="background:#3c2778;padding:16px;font-family:Georgia,serif;font-size:28px;color:#d4a017;text-align:right;">${money(order.total)}</td></tr>
          </table>
        </td></tr>
        <tr><td colspan="4" style="padding:0 24px 24px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td width="50%" valign="top" style="background:#fff;border-top:4px solid #0c7c86;padding:16px;font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#14120f;">
                <strong style="color:#0c7c86;letter-spacing:1px;font-size:12px;">${order.method === 'pickup' ? 'PICKUP' : 'SHIP TO'}</strong><br>
                ${esc(who.name)}<br>${esc(who.street)}<br>${esc(who.city)}, ${esc(who.state)} ${esc(who.zip)}<br>${esc(who.email)}<br>${esc(who.phone)}
              </td>
              <td width="16"></td>
              <td width="50%" valign="top" style="background:#fff;border-top:4px solid #9d2458;padding:16px;font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#14120f;">
                <strong style="color:#9d2458;letter-spacing:1px;font-size:12px;">PAYMENT</strong><br>
                ${esc(order.paymentLabel)}<br>No card was charged.<br>Questions: (646) 796-8947
              </td>
            </tr>
          </table>
        </td></tr>
        <tr><td colspan="4" bgcolor="#14120f" style="background:#14120f;padding:20px 32px;font-family:Arial,sans-serif;font-size:13px;line-height:1.5;color:#f4f0e6;">
          Stevdan Graphics, Inc.<br>459 S Broadway, Hicksville, NY 11801<br>
          <a href="https://stevdanprints.com" style="color:#d4a017;">stevdanprints.com</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`
  const textBody = [
    headline,
    intro,
    order.id,
    order.paymentLabel,
    ...order.items.map(
      (item) =>
        `${item.name} — ${item.design}; ${specLine(item)}; quantity ${item.qty}; ${money(item.price)}${item.notes ? `; ${item.notes}` : ''}`,
    ),
    `Print ${money(goods)}`,
    `${deliveryLine(order)} ${money(order.shipping)}`,
    `${dueLabel} ${money(order.total)}`,
    `${who.name}, ${who.street}, ${who.city}, ${who.state} ${who.zip}`,
    `${who.email} · ${who.phone}`,
    'Stevdan Graphics, Inc., 459 S Broadway, Hicksville, NY 11801',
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
  const website = env.WEBSITE_INBOX || WEBSITE_EMAIL
  const customerMail = messageFor(order, 'customer')
  const customer = await sendOne(fetchImpl, env, {
    to: order.customer.email,
    replyTo: shop,
    subject: customerMail.subject,
    html: customerMail.html,
    textBody: customerMail.text,
  })
  if (!customer.ok) return { status: 502, body: { error: customer.error } }
  const shopMail = messageFor(order, 'shop')
  let shopOk = true
  if (order.customer.email.toLowerCase() !== shop.toLowerCase()) {
    const copy = await sendOne(fetchImpl, env, {
      to: shop,
      replyTo: order.customer.email,
      subject: shopMail.subject,
      html: shopMail.html,
      textBody: shopMail.text,
    })
    shopOk = copy.ok
  }
  const site = await sendOne(fetchImpl, env, {
    to: website,
    replyTo: order.customer.email,
    subject: `Test copy: ${shopMail.subject}`,
    html: shopMail.html,
    textBody: shopMail.text,
  })
  return { status: 200, body: { ok: true, customer: true, shop: shopOk, website: site.ok } }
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
