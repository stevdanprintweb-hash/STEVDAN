import { storeGet, storeMode, storeSet } from './_lib/store.js'
import { cleanText, rateLimited } from './_lib/security.js'

export async function proofResult(body, ip = '') {
  const orderId = String(body?.orderId || '').trim().slice(0, 40)
  const action = String(body?.action || '').trim().toLowerCase()
  const email = String(body?.email || '').trim().toLowerCase()
  const accessToken = cleanText(body?.accessToken || body?.token, 80)
  const note = String(body?.note || '').trim().slice(0, 500)
  const version = Number(body?.version || 1)
  if (!orderId) return { status: 400, ok: false, reason: 'Missing order id.' }
  if (!['approve', 'change', 'request'].includes(action)) {
    return { status: 400, ok: false, reason: 'Choose approve, change, or request.' }
  }
  if (rateLimited(`${ip}:${orderId}:${action}`, 8)) {
    return { status: 429, ok: false, reason: 'Too many proof updates for this order. Wait and try again.' }
  }

  const order = await storeGet(`order:${orderId}`)
  if (order) {
    if (!accessToken || order.accessToken !== accessToken) {
      return {
        status: 403,
        ok: false,
        reason: 'Access token from your confirmation email is required to update this proof.',
      }
    }
    if (email && order.customer?.email && order.customer.email !== email) {
      return { status: 403, ok: false, reason: 'Email does not match this order.' }
    }
    const now = new Date().toISOString()
    if (action === 'approve') {
      order.proof = {
        version,
        status: 'approved',
        note: note || 'Customer approved the PDF proof in the cloud order record.',
        updatedAt: now,
      }
      order.status = { ...(order.status || {}), proof: 'approved' }
    } else if (action === 'change') {
      order.proof = {
        version: version + 1,
        status: 'change',
        note: note || `Customer requested a change. Next proof version is v${version + 1}.`,
        updatedAt: now,
      }
      order.status = { ...(order.status || {}), proof: 'change' }
    } else {
      order.proof = {
        version,
        status: 'hold',
        note: note || 'PDF proof requested.',
        updatedAt: now,
      }
      order.status = { ...(order.status || {}), proof: 'waiting' }
    }
    order.updatedAt = now
    order.history = [
      { at: now, event: `proof-${action}`, note: order.proof.note },
      ...(order.history || []),
    ].slice(0, 40)
    await storeSet(`order:${orderId}`, order)
  }

  const key = process.env.RESEND_API_KEY
  const desk = process.env.PROOF_INBOX || process.env.RESEND_FROM || 'gstevdan@gmail.com'
  if (!key) {
    return {
      status: 200,
      ok: true,
      mode: storeMode(),
      cloud: Boolean(order),
      reason: order
        ? 'Proof action saved in the cloud order record. Facility email is not connected yet.'
        : 'Proof action saved in this browser. Connect KV and Resend for cloud + email.',
    }
  }

  const subject =
    action === 'approve'
      ? `Proof approved · ${orderId} · v${version}`
      : action === 'change'
        ? `Proof change requested · ${orderId} · next v${version}`
        : `PDF proof requested · ${orderId}`
  const html = `<p>Order <strong>${cleanText(orderId, 40)}</strong></p>
<p>Action: <strong>${action}</strong></p>
<p>Version: ${version}</p>
<p>Customer email: ${email || 'not provided'}</p>
<p>Note: ${note || 'none'}</p>
<p>Cloud store mode: ${storeMode()}</p>
<p>This message was sent from the Stevdan proof controls.</p>`

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'Stevdan Prints <hello@stevdanprints.com>',
      to: [String(desk).replace(/^.*<|>$/g, '') || 'gstevdan@gmail.com'],
      subject,
      html,
      ...(email ? { reply_to: email } : {}),
    }),
  })
  if (!response.ok) {
    return {
      status: 502,
      ok: false,
      mode: storeMode(),
      cloud: Boolean(order),
      reason: 'Proof notice did not send. The cloud/browser ticket still updated.',
    }
  }
  return {
    status: 200,
    ok: true,
    mode: 'email',
    cloud: Boolean(order),
    reason: order ? 'Cloud order updated and facility notified.' : 'Facility notified.',
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, reason: 'Use POST.' })
    return
  }
  const result = await proofResult(req.body || {}, req.headers['x-forwarded-for'] || '')
  res.status(result.status).json(result)
}
