const SHOP_EMAIL = 'gstevdan@gmail.com'
const WEBSITE_EMAIL = 'stevdanprintweb@gmail.com'
const DEFAULT_FROM = 'Stevdan Graphics <orders@stevdanprints.com>'

function text(value, max) {
  const next = String(value ?? '').trim()
  if (!next || next.length > max) return ''
  return next
}

function phoneOk(value) {
  return text(value, 30).replace(/\D/g, '').length >= 10
}

async function sendOne(fetchImpl, env, { to, replyTo, subject, textBody }) {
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
      text: textBody,
    }),
  })
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    return { ok: false, error: String(payload.message || 'The desk email was not sent.') }
  }
  return { ok: true }
}

export async function deliverDesk(raw, env, fetchImpl = fetch) {
  if (!env.RESEND_API_KEY) return { status: 503, body: { error: 'The desk email is not configured yet.' } }
  let body = raw
  if (typeof raw === 'string') {
    try {
      body = JSON.parse(raw)
    } catch {
      return { status: 400, body: { error: 'The request could not be read.' } }
    }
  }
  const kind = body?.kind === 'corporate' ? 'corporate' : body?.kind === 'call' ? 'call' : ''
  const name = text(body?.name, 80)
  const phone = text(body?.phone, 30)
  const note = text(body?.note, 800)
  const company = text(body?.company, 120)
  const email = text(body?.email, 120)
  if (!kind) return { status: 400, body: { error: 'Choose a call or a corporate request.' } }
  if (!name) return { status: 400, body: { error: 'Add your name.' } }
  if (!phoneOk(phone)) return { status: 400, body: { error: 'Add a phone number we can call.' } }
  if (kind === 'corporate' && !company) return { status: 400, body: { error: 'Add the company name.' } }
  if (kind === 'corporate' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: 400, body: { error: 'Add a work email.' } }
  }
  const shop = env.ORDER_INBOX || SHOP_EMAIL
  const website = env.WEBSITE_INBOX || WEBSITE_EMAIL
  const subject = kind === 'call' ? `Call request from ${name}` : `Corporate rep request from ${company}`
  const lines = [
    kind === 'call' ? 'Get a call in minutes' : 'Corporate rep request',
    `Name: ${name}`,
    `Phone: ${phone}`,
    company ? `Company: ${company}` : '',
    email ? `Email: ${email}` : '',
    note ? `Note: ${note}` : '',
  ].filter(Boolean)
  const textBody = lines.join('\n')
  const replyTo = email || shop
  const first = await sendOne(fetchImpl, env, { to: shop, replyTo, subject, textBody })
  if (!first.ok) return { status: 502, body: { error: 'The request was not sent. Call (646) 796-8947.' } }
  if (website.toLowerCase() !== shop.toLowerCase()) {
    await sendOne(fetchImpl, env, { to: website, replyTo, subject: `Test copy: ${subject}`, textBody })
  }
  return {
    status: 200,
    body: {
      ok: true,
      message:
        kind === 'call'
          ? 'Request received. During shop hours we call this number within minutes.'
          : 'Request received. A rep will call this number about the corporate job.',
    },
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST.' })
    return
  }
  const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {})
  const result = await deliverDesk(raw, process.env)
  res.status(result.status).json(result.body)
}
