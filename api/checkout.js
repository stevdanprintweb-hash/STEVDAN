const SITE = process.env.SITE_URL || 'https://stevdanprints.com'

function moneyCents(value) {
  const n = Number(value)
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.round(n * 100)
}

export async function checkoutResult(body, origin = SITE) {
  const orderId = String(body?.orderId || '').trim().slice(0, 40)
  const email = String(body?.email || '').trim().toLowerCase()
  const total = moneyCents(body?.total)
  const items = Array.isArray(body?.items) ? body.items.slice(0, 20) : []
  if (!orderId) return { status: 400, ok: false, reason: 'Missing order id.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { status: 400, ok: false, reason: 'Add a real email.' }
  if (!total) return { status: 400, ok: false, reason: 'Order total is empty.' }

  const key = process.env.STRIPE_SECRET_KEY
  if (!key) {
    return {
      status: 200,
      ok: true,
      mode: 'mock',
      reason: 'Stripe is not connected on this host. Order saved as card-ready without a charge.',
      url: null,
    }
  }

  const params = new URLSearchParams()
  params.set('mode', 'payment')
  params.set('customer_email', email)
  params.set('success_url', `${origin}/order.html?paid=1&order=${encodeURIComponent(orderId)}`)
  params.set('cancel_url', `${origin}/checkout.html?canceled=1&order=${encodeURIComponent(orderId)}`)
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
  const origin = String(req.headers.origin || req.headers.referer || SITE).replace(/\/$/, '')
  const hostOrigin = origin.startsWith('http') ? new URL(origin).origin : SITE
  const result = await checkoutResult(req.body || {}, hostOrigin)
  res.status(result.status).json(result)
}
