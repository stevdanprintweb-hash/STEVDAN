import { putBlob, storeGet, storeMode, storeSet } from './_lib/store.js'
import { cleanText, emailOk, rateLimited, token } from './_lib/security.js'

function decodeDataUrl(dataUrl) {
  const match = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/)
  if (!match) return null
  return { contentType: match[1], buffer: Buffer.from(match[2], 'base64') }
}

export async function uploadFile(body, ip = '') {
  if (rateLimited(`file:${ip}`, 40)) {
    return { status: 429, ok: false, reason: 'Too many uploads. Wait and try again.' }
  }
  const orderId = cleanText(body?.orderId, 40)
  const email = String(body?.email || '')
    .trim()
    .toLowerCase()
  const accessToken = cleanText(body?.accessToken, 80)
  const fileName = cleanText(body?.fileName || 'artwork.bin', 120) || 'artwork.bin'
  const dataUrl = body?.dataUrl || body?.preview || ''
  if (!orderId) return { status: 400, ok: false, reason: 'Missing order id.' }
  if (!emailOk(email) && !accessToken) return { status: 400, ok: false, reason: 'Email or access token required.' }

  const order = await storeGet(`order:${orderId}`)
  if (!order) return { status: 404, ok: false, reason: 'Order not found.' }
  if (email && order.customer?.email !== email && order.accessToken !== accessToken) {
    return { status: 403, ok: false, reason: 'Not allowed to attach files to this order.' }
  }
  if (accessToken && order.accessToken !== accessToken && order.customer?.email !== email) {
    return { status: 403, ok: false, reason: 'Not allowed to attach files to this order.' }
  }

  const decoded = decodeDataUrl(dataUrl)
  if (!decoded) {
    return { status: 400, ok: false, reason: 'Send a base64 data URL for the artwork preview or file.' }
  }
  if (decoded.buffer.length > 4.5 * 1024 * 1024) {
    return {
      status: 413,
      ok: false,
      reason: 'Cloud upload preview max is 4.5 MB. Keep the full print PDF for facility handoff by email if larger.',
    }
  }

  const fileId = token(10)
  const pathname = `orders/${orderId}/${fileId}-${fileName.replace(/[^\w.-]+/g, '_')}`
  const blob = await putBlob(pathname, decoded.buffer, decoded.contentType)
  const record = {
    id: fileId,
    orderId,
    fileName,
    contentType: decoded.contentType,
    bytes: decoded.buffer.length,
    url: blob.url,
    mode: blob.mode,
    uploadedAt: new Date().toISOString(),
  }
  if (!blob.url) {
    // Keep a short preview marker only; do not persist multi-MB base64 into KV.
    record.previewKeptLocally = true
    record.note = blob.reason
  }

  const files = Array.isArray(order.files) ? order.files : []
  files.unshift(record)
  order.files = files.slice(0, 10)
  order.updatedAt = new Date().toISOString()
  order.history = [
    { at: order.updatedAt, event: 'file-uploaded', note: `${fileName} attached (${blob.mode}).` },
    ...(order.history || []),
  ].slice(0, 40)
  await storeSet(`order:${orderId}`, order)
  await storeSet(`file:${orderId}:${fileId}`, record)

  return {
    status: 200,
    ok: true,
    mode: storeMode(),
    file: record,
    reason: blob.ok
      ? 'Artwork stored in cloud file storage.'
      : blob.reason || 'File metadata saved on the order. Connect BLOB_READ_WRITE_TOKEN for durable binary storage.',
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, reason: 'Use POST.' })
    return
  }
  const result = await uploadFile(req.body || {}, req.headers['x-forwarded-for'] || '')
  res.status(result.status).json(result)
}
