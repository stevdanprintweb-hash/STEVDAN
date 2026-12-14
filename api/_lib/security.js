import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

export function token(bytes = 24) {
  return randomBytes(bytes).toString('hex')
}

export function orderId() {
  return `SD-${Math.floor(100000 + Math.random() * 900000)}`
}

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const derived = scryptSync(String(password), salt, 32).toString('hex')
  return { salt, hash: derived }
}

export function verifyPassword(password, salt, hash) {
  try {
    const next = scryptSync(String(password), salt, 32)
    const prev = Buffer.from(String(hash), 'hex')
    if (prev.length !== next.length) return false
    return timingSafeEqual(prev, next)
  } catch {
    return false
  }
}

export function emailOk(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '')) && String(value).length <= 120
}

export function cleanText(value, max = 200) {
  return String(value || '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

/** Keep intentional line breaks (brand lockups) while stripping markup. */
export function cleanMultiline(value, max = 200) {
  return String(value || '')
    .replace(/[<>]/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max)
}

export function accessDigest(orderId, email, accessToken) {
  return createHash('sha256').update(`${orderId}:${email}:${accessToken}`).digest('hex')
}

export function staffAuthorized(req) {
  const key = process.env.STAFF_API_KEY || ''
  if (!key) return false
  const header = String(req.headers['x-staff-key'] || '')
  const bearer = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  return header === key || bearer === key
}

const recent = new Map()
export function rateLimited(key, max = 20, windowMs = 60 * 60 * 1000) {
  const now = Date.now()
  const hits = (recent.get(key) || []).filter((time) => now - time < windowMs)
  if (hits.length >= max) return true
  hits.push(now)
  recent.set(key, hits)
  return false
}
