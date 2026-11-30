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
  const shot = (file, alt) =>
    `<img src="https://stevdanprints.com/images/digital/${file}" alt="${alt}" width="168" height="126" style="display:block;width:168px;height:126px;object-fit:cover;border-radius:12px;border:0;">`
  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;background:#15131d;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#15131d;padding:28px 12px 40px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#fff9f0;border-radius:20px;overflow:hidden;">
        <tr><td style="background:#15131d;padding:26px 32px;">
          <p style="margin:0;font-family:Georgia,serif;font-size:26px;color:#fff9f0;">Stevdan <span style="color:#c4b5fd;">Graphics</span></p>
        </td></tr>
        <tr><td style="padding:8px 8px 0;background:#5426a3;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
            <td width="33%" style="padding:4px;">${shot('business-cards.webp', 'Business cards')}</td>
            <td width="33%" style="padding:4px;">${shot('brochures.webp', 'Brochure')}</td>
            <td width="33%" style="padding:4px;">${shot('flyers.webp', 'Flyer')}</td>
          </tr></table>
        </td></tr>
        <tr><td style="padding:32px 32px 8px;">
          <p style="margin:0;font-family:Arial,sans-serif;letter-spacing:.16em;text-transform:uppercase;font-size:12px;color:#5426a3;">Welcome</p>
          <h1 style="margin:10px 0 0;font-family:Georgia,serif;font-size:40px;line-height:1.05;color:#15131d;">Make your business impossible to ignore.</h1>
        </td></tr>
        <tr><td style="padding:8px 32px 0;font-family:Arial,sans-serif;font-size:16px;line-height:1.55;color:#15131d;">
          Hello ${safe}. Your account is ready. Upload the artwork, look at it large on the page, then check out.
        </td></tr>
        <tr><td style="padding:22px 32px 8px;">
          <a href="https://stevdanprints.com/shop.html" style="background:#ffd84d;color:#15131d;text-decoration:none;font-family:Arial,sans-serif;font-weight:700;padding:14px 22px;border-radius:999px;display:inline-block;">Shop products</a>
        </td></tr>
        <tr><td style="padding:8px 32px 28px;font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#5c5348;">
          Cards, brochures, signs, labels, and packaging. Ground shipping is free at $75. A proof is available before the run.
        </td></tr>
        <tr><td style="background:#15131d;padding:18px 32px;font-family:Arial,sans-serif;font-size:12px;color:#d9d0e8;">
          Stevdan Graphics · Ships nationwide · (646) 796-8947
        </td></tr>
      </table>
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
