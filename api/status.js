import { storeGet, storeMode, storeSet } from './_lib/store.js'
import { cleanText, staffAuthorized } from './_lib/security.js'

const ALLOWED = new Set(['waiting', 'page-check', 'approved', 'change', 'hold', 'design', 'printing', 'printed', 'shipped', 'picked-up', 'problem'])

export async function updateStatus(body, req) {
  if (!staffAuthorized(req)) {
    return {
      status: 401,
      ok: false,
      reason: 'Staff key required. Set STAFF_API_KEY and send it as x-staff-key.',
    }
  }
  const orderId = cleanText(body?.orderId || body?.id, 40)
  if (!orderId) return { status: 400, ok: false, reason: 'Missing order id.' }
  const order = await storeGet(`order:${orderId}`)
  if (!order) return { status: 404, ok: false, reason: 'Order not found.' }

  const now = new Date().toISOString()
  const proofStatus = cleanText(body?.proof, 40)
  const printing = cleanText(body?.printing, 40)
  const shipped = cleanText(body?.shipped, 40)
  const note = cleanText(body?.note, 300)

  if (proofStatus) {
    if (!ALLOWED.has(proofStatus)) return { status: 400, ok: false, reason: 'Invalid proof status.' }
    order.proof = {
      ...(order.proof || {}),
      status: proofStatus,
      note: note || order.proof?.note || 'Facility updated proof status.',
      updatedAt: now,
      version: Number(order.proof?.version || 1),
    }
    order.status = { ...(order.status || {}), proof: proofStatus }
  }
  if (printing) {
    if (!ALLOWED.has(printing)) return { status: 400, ok: false, reason: 'Invalid printing status.' }
    order.status = { ...(order.status || {}), printing }
  }
  if (shipped) {
    if (!ALLOWED.has(shipped)) return { status: 400, ok: false, reason: 'Invalid shipped status.' }
    order.status = { ...(order.status || {}), shipped }
  }
  if (body?.tracking) order.tracking = cleanText(body.tracking, 80)
  order.updatedAt = now
  order.history = [
    { at: now, event: 'staff-update', note: note || 'Facility updated order status.' },
    ...(order.history || []),
  ].slice(0, 40)

  await storeSet(`order:${orderId}`, order)
  return {
    status: 200,
    ok: true,
    mode: storeMode(),
    order: { ...order, accessToken: undefined },
    reason: 'Order status updated in the cloud store.',
  }
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    if (!staffAuthorized(req)) {
      res.status(401).json({ ok: false, reason: 'Staff key required.' })
      return
    }
    const orderId = cleanText(req.query?.orderId || req.query?.id, 40)
    if (!orderId) {
      res.status(400).json({ ok: false, reason: 'Missing order id.' })
      return
    }
    const order = await storeGet(`order:${orderId}`)
    if (!order) {
      res.status(404).json({ ok: false, reason: 'Order not found.' })
      return
    }
    const safe = { ...order }
    delete safe.accessToken
    delete safe.passwordHash
    res.status(200).json({ ok: true, mode: storeMode(), order: safe })
    return
  }
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, reason: 'Use GET or POST.' })
    return
  }
  const result = await updateStatus(req.body || {}, req)
  res.status(result.status).json(result)
}
