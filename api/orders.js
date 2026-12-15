import { listPush, storeGet, storeMode, storeSet } from './_lib/store.js'
import { cleanText, emailOk, orderId, rateLimited, token } from './_lib/security.js'
import { sendOrderConfirmation } from './_lib/email.js'

function publicOrder(order, { includeAccess = false } = {}) {
  if (!order) return null
  const copy = { ...order }
  if (!includeAccess) delete copy.accessToken
  delete copy.passwordHash
  return copy
}

export async function createOrder(body, ip = '') {
  if (rateLimited(`order-create:${ip}`, 30)) {
    return { status: 429, ok: false, reason: 'Too many orders from this network. Wait and try again.' }
  }
  const customer = body?.customer || {}
  const email = String(customer.email || body?.email || '')
    .trim()
    .toLowerCase()
  if (!emailOk(email)) return { status: 400, ok: false, reason: 'Add a real email.' }
  const items = (Array.isArray(body?.items) ? body.items.slice(0, 30) : []).map((item) => {
    const copy = { ...(item || {}) }
    if (typeof copy.preview === 'string' && copy.preview.length > 8000) {
      copy.preview = ''
      copy.previewOmitted = true
    }
    if (typeof copy.fileData === 'string' && copy.fileData.length > 2000) {
      copy.fileData = ''
      copy.fileOmitted = true
    }
    return copy
  })
  if (!items.length) return { status: 400, ok: false, reason: 'Cart is empty.' }

  const id = cleanText(body?.id || orderId(), 40) || orderId()
  const accessToken = token(18)
  const now = new Date().toISOString()
  const proofChoice = items.some((item) => /design review/i.test(item.proof || ''))
    ? 'design'
    : items.some((item) => /pdf proof|hold for approval|hold for a proof/i.test(item.proof || ''))
      ? 'hold'
      : 'page-check'

  const order = {
    id,
    accessToken,
    items,
    customer: {
      name: cleanText(customer.name, 80),
      email,
      phone: cleanText(customer.phone, 40),
      street: cleanText(customer.street, 120),
      city: cleanText(customer.city, 80),
      state: cleanText(customer.state, 40),
      zip: cleanText(customer.zip, 20),
    },
    method: cleanText(body?.method || 'ground', 40),
    payment: cleanText(body?.payment || 'cod', 40),
    paymentLabel: cleanText(body?.paymentLabel || 'Cash on delivery', 120),
    shipping: Number(body?.shipping || 0),
    total: Number(body?.total || 0),
    placedAt: body?.placedAt || now,
    updatedAt: now,
    proof: {
      version: 1,
      status: proofChoice,
      note:
        proofChoice === 'hold'
          ? 'Free PDF proof held in the cloud order record.'
          : proofChoice === 'design'
            ? 'Design review before the run.'
            : 'Free artwork check. Facility reviews the file, then prints.',
      updatedAt: now,
    },
    status: {
      saved: true,
      cloud: true,
      proof: proofChoice === 'page-check' ? 'page-check' : 'waiting',
      printing: 'waiting',
      shipped: 'waiting',
      payment: cleanText(body?.status?.payment || body?.payment || 'cod', 40),
    },
    history: [{ at: now, event: 'created', note: 'Order saved to Stevdan cloud store.' }],
    store: storeMode(),
  }

  await storeSet(`order:${id}`, order)
  await storeSet(`order-access:${id}:${accessToken}`, { id, email })
  await listPush(`orders-by-email:${email}`, { id, accessToken, placedAt: order.placedAt, total: order.total }, 40)
  await listPush(
    'orders:all',
    {
      id,
      email,
      total: order.total,
      placedAt: order.placedAt,
      proof: order.proof?.status,
      printing: order.status?.printing,
      shipped: order.status?.shipped,
      payment: order.status?.payment,
    },
    200,
  )

  // Confirmation email is best-effort. Order save already succeeded.
  const emailResult = await sendOrderConfirmation(order)
  order.email = {
    ok: Boolean(emailResult.ok),
    shop: emailResult.shop,
    error: emailResult.error || '',
    sentAt: emailResult.ok ? new Date().toISOString() : undefined,
  }
  order.history = [
    {
      at: new Date().toISOString(),
      event: emailResult.ok ? 'email-sent' : 'email-skipped',
      note: emailResult.ok
        ? emailResult.shop === false
          ? 'Customer confirmation sent. Facility copy failed.'
          : 'Order confirmation emailed to customer and facility.'
        : emailResult.error || 'Confirmation email was not sent.',
    },
    ...(order.history || []),
  ].slice(0, 40)
  await storeSet(`order:${id}`, order)

  return {
    status: 200,
    ok: true,
    mode: storeMode(),
    order: publicOrder(order, { includeAccess: true }),
    email: order.email,
    reason:
      storeMode() === 'cloud'
        ? 'Order saved in the cloud database.'
        : 'Order API accepted the ticket. Connect KV_REST_API_URL for durable multi-device storage.',
  }
}

export async function readOrder(query = {}) {
  const id = cleanText(query.orderId || query.id, 40)
  const email = String(query.email || '')
    .trim()
    .toLowerCase()
  const accessToken = cleanText(query.accessToken || query.token, 80)
  if (!id) return { status: 400, ok: false, reason: 'Missing order id.' }
  const order = await storeGet(`order:${id}`)
  if (!order) return { status: 404, ok: false, reason: 'Order not found in the cloud store.' }
  const emailMatch = email && order.customer?.email === email
  const tokenMatch = accessToken && order.accessToken === accessToken
  if (!emailMatch && !tokenMatch) {
    return { status: 403, ok: false, reason: 'Email or access token does not match this order.' }
  }
  return { status: 200, ok: true, mode: storeMode(), order: publicOrder(order, { includeAccess: tokenMatch }) }
}

export async function listOrdersForEmail(email) {
  const clean = String(email || '')
    .trim()
    .toLowerCase()
  if (!emailOk(clean)) return { status: 400, ok: false, reason: 'Add a real email.' }
  const index = (await storeGet(`orders-by-email:${clean}`)) || []
  const orders = []
  for (const row of index.slice(0, 20)) {
    const order = await storeGet(`order:${row.id}`)
    if (order) orders.push(publicOrder(order, { includeAccess: true }))
  }
  return { status: 200, ok: true, mode: storeMode(), orders }
}

export default async function handler(req, res) {
  if (req.method === 'POST') {
    const result = await createOrder(req.body || {}, req.headers['x-forwarded-for'] || '')
    res.status(result.status).json(result)
    return
  }
  if (req.method === 'GET') {
    const q = req.query || {}
    if (q.email && !q.orderId && !q.id) {
      const result = await listOrdersForEmail(q.email)
      res.status(result.status).json(result)
      return
    }
    const result = await readOrder(q)
    res.status(result.status).json(result)
    return
  }
  res.status(405).json({ ok: false, reason: 'Use GET or POST.' })
}
