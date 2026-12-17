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

async function sessionForToken(tokenValue) {
  const cleaned = cleanText(tokenValue, 80)
  if (!cleaned) return null
  return storeGet(`session:${cleaned}`)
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

  // Always mint the id on the server. Never accept a client-chosen id (overwrite risk).
  let id = orderId()
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const existing = await storeGet(`order:${id}`)
    if (!existing) break
    id = orderId()
  }
  if (await storeGet(`order:${id}`)) {
    return { status: 503, ok: false, reason: 'Could not allocate an order id. Try again.' }
  }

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
  if (rateLimited(`order-read:${query.email || query.id || 'anon'}`, 60)) {
    return { status: 429, ok: false, reason: 'Too many lookups. Wait and try again.' }
  }
  const id = cleanText(query.orderId || query.id, 40)
  const email = String(query.email || '')
    .trim()
    .toLowerCase()
  const accessToken = cleanText(query.accessToken || query.token, 80)
  const sessionToken = cleanText(query.sessionToken || query.session, 80)
  if (!id) return { status: 400, ok: false, reason: 'Missing order id.' }
  const order = await storeGet(`order:${id}`)
  if (!order) return { status: 404, ok: false, reason: 'Order not found in the cloud store.' }

  const tokenMatch = Boolean(accessToken && order.accessToken === accessToken)
  let sessionMatch = false
  if (sessionToken) {
    const session = await sessionForToken(sessionToken)
    sessionMatch = Boolean(session?.email && session.email === order.customer?.email)
  }
  // Email alone is not enough — requires access token from the confirmation email
  // or a signed-in cloud session for that same email.
  if (!tokenMatch && !sessionMatch) {
    return {
      status: 403,
      ok: false,
      reason: 'Use the access token from your confirmation email, or sign in with the order account.',
    }
  }
  // Only return the access token when the caller already proved possession of it.
  return { status: 200, ok: true, mode: storeMode(), order: publicOrder(order, { includeAccess: tokenMatch }) }
}

/** Internal / authenticated listing. Never expose without a verified session. */
export async function listOrdersForEmail(email, { includeAccess = false } = {}) {
  const clean = String(email || '')
    .trim()
    .toLowerCase()
  if (!emailOk(clean)) return { status: 400, ok: false, reason: 'Add a real email.' }
  const index = (await storeGet(`orders-by-email:${clean}`)) || []
  const orders = []
  for (const row of index.slice(0, 20)) {
    const order = await storeGet(`order:${row.id}`)
    if (order) orders.push(publicOrder(order, { includeAccess }))
  }
  return { status: 200, ok: true, mode: storeMode(), orders }
}

export async function listOrdersForSession(sessionToken) {
  if (rateLimited(`order-list:${sessionToken || 'anon'}`, 40)) {
    return { status: 429, ok: false, reason: 'Too many lookups. Wait and try again.' }
  }
  const session = await sessionForToken(sessionToken)
  if (!session?.email) {
    return { status: 401, ok: false, reason: 'Sign in to load cloud orders for your account.' }
  }
  return listOrdersForEmail(session.email, { includeAccess: true })
}

export default async function handler(req, res) {
  if (req.method === 'POST') {
    const result = await createOrder(req.body || {}, req.headers['x-forwarded-for'] || '')
    res.status(result.status).json(result)
    return
  }
  if (req.method === 'GET') {
    const q = req.query || {}
    // Public email dump removed. Require a cloud session token to list.
    if (q.email && !q.orderId && !q.id) {
      const sessionToken = q.sessionToken || q.session || req.headers['x-session-token'] || ''
      if (!sessionToken) {
        res.status(401).json({
          status: 401,
          ok: false,
          reason: 'Cloud order lists require sign-in. Or look up one order with its id and access token from your email.',
        })
        return
      }
      const session = await sessionForToken(sessionToken)
      if (!session?.email) {
        res.status(401).json({ status: 401, ok: false, reason: 'Session expired. Sign in again.' })
        return
      }
      const requested = String(q.email || '')
        .trim()
        .toLowerCase()
      if (requested && requested !== session.email) {
        res.status(403).json({ status: 403, ok: false, reason: 'That email does not match the signed-in account.' })
        return
      }
      const result = await listOrdersForEmail(session.email, { includeAccess: true })
      res.status(result.status).json(result)
      return
    }
    if (q.sessionToken || q.session || req.headers['x-session-token']) {
      if (!q.orderId && !q.id) {
        const result = await listOrdersForSession(q.sessionToken || q.session || req.headers['x-session-token'])
        res.status(result.status).json(result)
        return
      }
    }
    const result = await readOrder({
      ...q,
      sessionToken: q.sessionToken || q.session || req.headers['x-session-token'] || '',
    })
    res.status(result.status).json(result)
    return
  }
  res.status(405).json({ ok: false, reason: 'Use GET or POST.' })
}
