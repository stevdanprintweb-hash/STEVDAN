const recent = new Map()

function limited(key) {
  const now = Date.now()
  const hits = (recent.get(key) || []).filter((time) => now - time < 60 * 60 * 1000)
  if (hits.length >= 8) return true
  hits.push(now)
  recent.set(key, hits)
  return false
}

export async function proofResult(body, ip = '') {
  const orderId = String(body?.orderId || '').trim().slice(0, 40)
  const action = String(body?.action || '').trim().toLowerCase()
  const email = String(body?.email || '').trim().toLowerCase()
  const note = String(body?.note || '').trim().slice(0, 500)
  const version = Number(body?.version || 1)
  if (!orderId) return { status: 400, ok: false, reason: 'Missing order id.' }
  if (!['approve', 'change', 'request'].includes(action)) {
    return { status: 400, ok: false, reason: 'Choose approve, change, or request.' }
  }
  if (limited(`${ip}:${orderId}:${action}`)) {
    return { status: 429, ok: false, reason: 'Too many proof updates for this order. Wait and try again.' }
  }

  const key = process.env.RESEND_API_KEY
  const desk = process.env.PROOF_INBOX || process.env.RESEND_FROM || 'gstevdan@gmail.com'
  if (!key) {
    return {
      status: 200,
      ok: true,
      mode: 'local',
      reason: 'Proof action saved in this browser. Facility email is not connected on this host yet.',
    }
  }

  const subject =
    action === 'approve'
      ? `Proof approved · ${orderId} · v${version}`
      : action === 'change'
        ? `Proof change requested · ${orderId} · next v${version}`
        : `PDF proof requested · ${orderId}`
  const html = `<p>Order <strong>${orderId}</strong></p>
<p>Action: <strong>${action}</strong></p>
<p>Version: ${version}</p>
<p>Customer email: ${email || 'not provided'}</p>
<p>Note: ${note || 'none'}</p>
<p>This message was sent from the Stevdan proof controls.</p>`

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'Stevdan Graphics <hello@stevdanprints.com>',
      to: [String(desk).replace(/^.*<|>$/g, '') || 'gstevdan@gmail.com'],
      subject,
      html,
      ...(email ? { reply_to: email } : {}),
    }),
  })
  if (!response.ok) {
    return { status: 502, ok: false, reason: 'Proof notice did not send. The browser ticket still updated.' }
  }
  return { status: 200, ok: true, mode: 'email', reason: 'Facility notified.' }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, reason: 'Use POST.' })
    return
  }
  const result = await proofResult(req.body || {}, req.headers['x-forwarded-for'] || '')
  res.status(result.status).json(result)
}
