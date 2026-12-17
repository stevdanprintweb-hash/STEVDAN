import { createHmac, timingSafeEqual } from 'node:crypto'
import { storeGet, storeSet, storeMode } from './store.js'
import { cleanText, hashPassword, verifyPassword } from './security.js'

const SESSION_TTL_MS = 60 * 60 * 24 * 14 * 1000

function envAdmin() {
  const username = String(process.env.ADMIN_USERNAME || '')
    .trim()
    .toLowerCase()
  const password = String(process.env.ADMIN_PASSWORD || '')
  if (!username || !password) return null
  return { username, password }
}

function sessionSecret() {
  const dedicated = String(process.env.ADMIN_SESSION_SECRET || '').trim()
  if (dedicated) return dedicated
  // Never use a hardcoded secret in production/Vercel — forged admin sessions become trivial.
  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    return ''
  }
  return (
    process.env.ADMIN_PASSWORD ||
    process.env.STAFF_API_KEY ||
    'stevdan-dev-admin-session'
  )
}

function b64url(value) {
  return Buffer.from(value).toString('base64url')
}

function fromB64url(value) {
  return Buffer.from(String(value || ''), 'base64url').toString('utf8')
}

function signPayload(payload) {
  return createHmac('sha256', sessionSecret()).update(payload).digest('base64url')
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a || ''))
  const right = Buffer.from(String(b || ''))
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

function cleanSessionToken(value) {
  return String(value || '')
    .trim()
    .replace(/[^A-Za-z0-9._-]/g, '')
    .slice(0, 400)
}

export async function ensureBootstrapAdmin() {
  const env = envAdmin()
  if (!env) return null
  const key = `admin-user:${env.username}`
  const existing = await storeGet(key)
  if (existing?.hash && existing?.salt) return existing
  const { salt, hash } = hashPassword(env.password)
  const user = {
    username: env.username,
    name: cleanText(process.env.ADMIN_NAME || env.username, 80),
    salt,
    hash,
    role: 'admin',
    createdAt: new Date().toISOString(),
  }
  await storeSet(key, user)
  return user
}

export async function verifyAdminCredentials(username, password) {
  const userName = String(username || '')
    .trim()
    .toLowerCase()
  const pass = String(password || '')
  if (!userName || pass.length < 8) return null

  await ensureBootstrapAdmin()
  const stored = await storeGet(`admin-user:${userName}`)
  // Once a durable admin hash exists, never fall back to ADMIN_PASSWORD from env
  // (otherwise rotating the password in the UI would leave the old env password live).
  if (stored?.hash && stored?.salt) {
    if (!verifyPassword(pass, stored.salt, stored.hash)) return null
    return { username: stored.username, name: stored.name || stored.username }
  }

  const env = envAdmin()
  if (env && userName === env.username && pass === env.password) {
    return { username: userName, name: cleanText(process.env.ADMIN_NAME || userName, 80) }
  }
  return null
}

export async function createAdminSession(user) {
  if (!sessionSecret()) {
    throw new Error('Set ADMIN_SESSION_SECRET in Vercel before admin sign-in.')
  }
  const exp = Date.now() + SESSION_TTL_MS
  const payload = b64url(
    JSON.stringify({
      u: user.username,
      n: user.name || user.username,
      exp,
    }),
  )
  const sig = signPayload(payload)
  const sessionToken = `${payload}.${sig}`

  // Best-effort metadata for logout / audit when KV is connected.
  try {
    await storeSet(
      `admin-session:${sessionToken.slice(0, 64)}`,
      {
        username: user.username,
        name: user.name,
        createdAt: new Date().toISOString(),
        exp,
        mode: storeMode(),
      },
      60 * 60 * 24 * 14,
    )
  } catch {
    // Signed token still works without durable session storage.
  }

  return sessionToken
}

export async function readAdminSession(sessionToken) {
  const tokenValue = cleanSessionToken(sessionToken)
  if (!tokenValue || !tokenValue.includes('.')) return null
  if (!sessionSecret()) return null

  const dot = tokenValue.lastIndexOf('.')
  const payload = tokenValue.slice(0, dot)
  const sig = tokenValue.slice(dot + 1)
  if (!payload || !sig) return null
  if (!safeEqual(sig, signPayload(payload))) return null

  let data
  try {
    data = JSON.parse(fromB64url(payload))
  } catch {
    return null
  }
  if (!data?.u || !data?.exp || Number(data.exp) < Date.now()) return null

  // Optional revoke list when durable store is available.
  try {
    const revoked = await storeGet(`admin-session-revoked:${tokenValue.slice(0, 64)}`)
    if (revoked?.expired) return null
  } catch {
    // Ignore revoke lookup failures in ephemeral mode.
  }

  return {
    username: String(data.u),
    name: String(data.n || data.u),
    exp: Number(data.exp),
  }
}

export async function destroyAdminSession(sessionToken) {
  const tokenValue = cleanSessionToken(sessionToken)
  if (!tokenValue) return
  try {
    await storeSet(`admin-session-revoked:${tokenValue.slice(0, 64)}`, { expired: true }, 60 * 60 * 24 * 14)
  } catch {
    // Client still clears the token locally.
  }
}

export function sessionFromReq(req) {
  return (
    cleanSessionToken(req.headers?.['x-admin-session'] || '') ||
    cleanSessionToken(String(req.headers?.authorization || '').replace(/^Bearer\s+/i, ''))
  )
}

export async function adminAuthorized(req) {
  const sessionToken = sessionFromReq(req)
  const session = await readAdminSession(sessionToken)
  if (session?.username && !session.expired) {
    return { ok: true, via: 'session', username: session.username, name: session.name, token: sessionToken }
  }
  return { ok: false }
}

export async function changeAdminPassword(username, currentPassword, nextPassword) {
  const user = await verifyAdminCredentials(username, currentPassword)
  if (!user) return { ok: false, reason: 'Current username or password is wrong.' }
  if (String(nextPassword || '').length < 8) return { ok: false, reason: 'New password must be at least 8 characters.' }
  const { salt, hash } = hashPassword(nextPassword)
  const key = `admin-user:${user.username}`
  const stored = (await storeGet(key)) || { username: user.username, name: user.name, role: 'admin' }
  stored.salt = salt
  stored.hash = hash
  stored.updatedAt = new Date().toISOString()
  await storeSet(key, stored)
  return { ok: true, reason: 'Password updated.' }
}
