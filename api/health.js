import { storeMode } from './_lib/store.js'
import { adminAuthorized } from './_lib/admin-auth.js'

export function healthResult({ detailed = false } = {}) {
  const mode = storeMode()
  // Public callers only learn that the API is up — not which secrets are wired.
  if (!detailed) {
    return {
      status: 200,
      ok: true,
      service: 'stevdan-cloud',
      mode,
      reason: 'API is live.',
    }
  }
  const checks = {
    store: mode,
    kv: Boolean(
      process.env.KV_REST_API_URL ||
        process.env.UPSTASH_REDIS_REST_URL ||
        process.env.REDIS_URL,
    ),
    blob: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    email: Boolean(process.env.RESEND_API_KEY),
    staff: Boolean(process.env.STAFF_API_KEY),
    adminLogin: Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD),
    adminSessionSecret: Boolean(process.env.ADMIN_SESSION_SECRET),
  }
  const readyForNationalAds = checks.kv && checks.blob && checks.email
  return {
    status: 200,
    ok: true,
    service: 'stevdan-cloud',
    mode,
    checks,
    readyForNationalAds,
    reason: readyForNationalAds
      ? 'Cloud order database, file storage, and email notifications are connected.'
      : checks.kv
        ? 'API is live. Connect Blob and Resend before national advertising.'
        : 'API is live, but a database is missing — admin dashboard changes will not stick until REDIS_URL or KV_REST_API_URL + KV_REST_API_TOKEN are set.',
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, reason: 'Use GET.' })
    return
  }
  const auth = await adminAuthorized(req)
  const result = healthResult({ detailed: Boolean(auth?.ok) })
  res.status(result.status).json(result)
}
