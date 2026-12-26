import { storeGet } from './_lib/store.js'

const SITE = process.env.SITE_URL || 'https://www.stevdanprints.com'

function moneyCents(value) {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.round(n * 100)
}

function allowedCheckoutOrigin(candidate) {
  const allowed = new Set([
    SITE.replace(/\/$/, ''),
    'https://stevdanprints.com',
    'https://www.stevdanprints.com',
  ])
  try {
    const origin = new URL(String(candidate || '')).origin
    if (allowed.has(origin)) return origin
    // Vercel preview deploys for this project only.
    if (/^https:\/\/stevdanprints[a-z0-9-]*\.vercel\.app$/i.test(origin)) return origin
  } catch {
    // fall through
  }
  return SITE.replace(/\/$/, '')
}

export async function checkoutResult(body, origin = SITE) {
  const orderId = String(body?.orderId || '').trim().slice(0, 40)
  const email = String(body?.email || '').trim().toLowerCase()
  const accessToken = String(body?.accessToken || body?.token || '').trim()
  if (!orderId) return { status: 400, ok: false, reason: 'Missing order id.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: 400, ok: false, reason: 'Add a real email.' }

  // Prefer the cloud order total so the client cannot invent a $0.01 charge.
  const stored = await storeGet(`order:${orderId}`)
  if (stored) {
    if (stored.customer?.email && stored.customer.email !== email) {
      return { status: 403, ok: false, reason: 'Email does not match this order.' }
    }
    if (accessToken && stored.accessToken && accessToken !== stored.accessToken) {
      return { status: 403, ok: false, reason: 'Access token does not match this order.' }
    }
  }
  const total = moneyCents(stored?.total ?? body?.total)
  const items = Array.isArray(stored?.items)
    ? stored.items.slice(0, 20)
    : Array.isArray(body?.items)
      ? body.items.slice(0, 20)
      : []
  if (!total) return { status: 400, ok: false, reason: 'Order total is empty.' }

  const key = process.env.STRIPE_SECRET_KEY
  if (!key) {
    return {
      status: 503,
      ok: false,
      mode: 'unavailable',
      reason: 'Card payment is not open. Pay cash on delivery or cash at pickup, or call (646) 796-8947.',
      url: null,
    }
  }

  const safeOrigin = allowedCheckoutOrigin(origin)
  const params = new URLSearchParams()
  params.set('mode', 'payment')
  params.set('customer_email', email)
  params.set('success_url', `${safeOrigin}/order.html?paid=1&order=${encodeURIComponent(orderId)}`)
  params.set('cancel_url', `${safeOrigin}/checkout.html?canceled=1&order=${encodeURIComponent(orderId)}`)
  params.set('client_reference_id', orderId)
  params.set('metadata[orderId]', orderId)
  params.set('automatic_payment_methods[enabled]', 'true')

  if (items.length) {
    items.forEach((item, index) => {
      const name = String(item?.name || 'Print order').slice(0, 120)
      const amount = moneyCents(item?.price) || Math.round(total / items.length)
      params.set(`line_items[${index}][quantity]`, '1')
      params.set(`line_items[${index}][price_data][currency]`, 'usd')
      params.set(`line_items[${index}][price_data][unit_amount]`, String(amount))
      params.set(`line_items[${index}][price_data][product_data][name]`, name)
    })
  } else {
    params.set('line_items[0][quantity]', '1')
    params.set('line_items[0][price_data][currency]', 'usd')
    params.set('line_items[0][price_data][unit_amount]', String(total))
    params.set('line_items[0][price_data][product_data][name]', `Stevdan order ${orderId}`)
  }

  const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok || !data.url) {
    return {
      status: 502,
      ok: false,
      reason: data?.error?.message || 'Stripe checkout did not start. Try cash on delivery or call the facility.',
    }
  }
  return { status: 200, ok: true, mode: 'stripe', url: data.url, sessionId: data.id }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, reason: 'Use POST.' })
    return
  }
  const raw = String(req.headers.origin || req.headers.referer || SITE)
  let hostOrigin = SITE
  try {
    hostOrigin = new URL(raw).origin
  } catch {
    hostOrigin = SITE
  }
  const result = await checkoutResult(req.body || {}, hostOrigin)
  res.status(result.status).json(result)
}
