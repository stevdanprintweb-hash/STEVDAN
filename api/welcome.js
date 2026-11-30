const recent = new Map()

const emailOk = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 120

export function cleanName(value) {
  return String(value || '')
    .replace(/[<>&"']/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
}

function limited(key) {
  const now = Date.now()
  const hits = (recent.get(key) || []).filter((time) => now - time < 60 * 60 * 1000)
  if (hits.length >= 3) return true
  hits.push(now)
  recent.set(key, hits)
  return false
}

export function welcomeHtml(name) {
  const safe = cleanName(name) || 'there'
  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;background:#fff9f0;color:#15131d;font-family:Georgia,serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#15131d;padding:28px 20px;">
    <tr><td style="color:#fff9f0;font-size:22px;">Stevdan <span style="color:#c4b5fd;">Graphics</span></td></tr>
  </table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;padding:28px 20px 40px;">
    <tr><td>
      <p style="letter-spacing:.14em;text-transform:uppercase;font-family:Arial,sans-serif;font-size:12px;color:#5426a3;">Welcome</p>
      <h1 style="font-size:36px;line-height:1.1;margin:8px 0 12px;">Make your business impossible to ignore.</h1>
      <p style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;">Hello ${safe}. Your Stevdan Graphics account is ready on this browser. Upload the artwork, look at it, then check out.</p>
      <p style="margin:22px 0;">
        <a href="https://stevdanprints.com/shop.html" style="background:#ffd84d;color:#15131d;text-decoration:none;font-family:Arial,sans-serif;font-weight:700;padding:12px 18px;border-radius:8px;display:inline-block;">Shop products</a>
      </p>
      <p style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#5c5348;">Cards, brochures, signs, labels, and packaging. Ground shipping is free at $75. A proof is available before the run.</p>
    </td></tr>
  </table>
</body>
</html>`
}

export async function welcomeResult(body, ip = '') {
  const name = cleanName(body?.name)
  const email = String(body?.email || '').trim().toLowerCase()
  if (!name) return { status: 400, sent: false, reason: 'Add your name.' }
  if (!emailOk(email)) return { status: 400, sent: false, reason: 'Add a real email address.' }
  if (limited(`${ip}:${email}`)) return { status: 429, sent: false, reason: 'A welcome email was already sent to that address.' }
  const key = process.env.RESEND_API_KEY
  if (!key) return { status: 503, sent: false, reason: 'Welcome email is not connected on this server yet.' }
  const from = process.env.RESEND_FROM || 'Stevdan Graphics <hello@stevdanprints.com>'
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [email],
      subject: 'Welcome to Stevdan Graphics',
      html: welcomeHtml(name),
    }),
  })
  if (!response.ok) return { status: 502, sent: false, reason: 'The welcome email did not send. Your account is still saved.' }
  return { status: 200, sent: true }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ sent: false, reason: 'Use POST.' })
    return
  }
  const result = await welcomeResult(req.body, req.headers['x-forwarded-for'] || '')
  res.status(result.status).json({ sent: result.sent, reason: result.reason || '' })
}
