/**
 * Local verification for order confirmation email + admin artwork paths.
 * Does not send real email unless RESEND_API_KEY is set; by default mocks Resend.
 */
import assert from 'node:assert/strict'
import { createOrder } from '../api/orders.js'
import { uploadFile } from '../api/files.js'
import { storeGet } from '../api/_lib/store.js'

const calls = []
const originalFetch = globalThis.fetch

function tinyPngDataUrl() {
  // 1x1 PNG
  return 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
}

globalThis.fetch = async (url, options = {}) => {
  const href = String(url)
  if (href.includes('api.resend.com')) {
    calls.push({ url: href, body: JSON.parse(options.body || '{}') })
    return {
      ok: true,
      status: 200,
      async json() {
        return { id: `email_${calls.length}` }
      },
    }
  }
  if (href.includes('blob.vercel-storage.com')) {
    return {
      ok: false,
      status: 401,
      async json() {
        return { error: { message: 'no blob in test' } }
      },
    }
  }
  return originalFetch(url, options)
}

process.env.RESEND_API_KEY = 're_test_key'
process.env.RESEND_FROM = 'Stevdan Prints <onboarding@resend.dev>'
process.env.PROOF_INBOX = 'desk@stevdanprints.com'
delete process.env.BLOB_READ_WRITE_TOKEN

const orderBody = {
  customer: {
    name: 'Test Buyer',
    email: 'buyer@example.com',
    phone: '555-0100',
    street: '1 Main',
    city: 'Hicksville',
    state: 'NY',
    zip: '11801',
  },
  items: [
    {
      name: 'Business cards',
      design: 'File: logo.png',
      size: '3.5 × 2',
      stock: '14pt',
      qty: '100',
      price: 29,
      preview: 'x'.repeat(9000),
      previewOmitted: true,
    },
  ],
  method: 'ground',
  payment: 'cod',
  paymentLabel: 'Cash on delivery',
  shipping: 8.95,
  total: 37.95,
}

const created = await createOrder(orderBody, '127.0.0.1')
assert.equal(created.ok, true, 'createOrder should succeed')
assert.equal(created.email?.ok, true, 'confirmation email should report ok when Resend key is set')
assert.ok(calls.length >= 1, 'Resend should be called for customer email')
assert.equal(calls[0].body.to[0], 'buyer@example.com')
assert.match(calls[0].body.subject, /Order confirmed/)
assert.ok(calls.some((call) => call.body.to?.[0] === 'desk@stevdanprints.com'), 'facility copy should send')

const stored = await storeGet(`order:${created.order.id}`)
assert.equal(stored.items[0].preview, '', 'large preview should be stripped from stored order')
assert.equal(stored.items[0].previewOmitted, true)

const upload = await uploadFile(
  {
    orderId: created.order.id,
    email: 'buyer@example.com',
    accessToken: created.order.accessToken,
    fileName: 'logo-preview.png',
    dataUrl: tinyPngDataUrl(),
  },
  '127.0.0.1',
)
assert.equal(upload.ok, true, 'uploadFile should succeed without Blob')
assert.ok(upload.file?.url?.startsWith('data:image/png'), 'inline preview URL required when Blob missing')
assert.equal(upload.file.mode, 'inline')

const afterFile = await storeGet(`order:${created.order.id}`)
assert.ok(Array.isArray(afterFile.files) && afterFile.files[0]?.url?.startsWith('data:image'), 'order.files should keep inline url')
assert.ok(afterFile.items[0].previewUrl?.startsWith('data:image'), 'item.previewUrl should be set for admin')

// Simulate admin card shape
const card = {
  files: Array.isArray(afterFile.files) ? afterFile.files : [],
  items: afterFile.items,
}
assert.ok(card.files.length, 'admin card must expose files')
assert.ok(card.items[0].previewUrl, 'admin card items must expose previewUrl')

globalThis.fetch = originalFetch
console.log(
  JSON.stringify(
    {
      ok: true,
      orderId: created.order.id,
      emailCalls: calls.length,
      fileMode: upload.file.mode,
      hasInlinePreview: Boolean(afterFile.items[0].previewUrl),
    },
    null,
    2,
  ),
)
