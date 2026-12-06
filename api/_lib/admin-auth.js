import { storeGet, storeSet } from './store.js'
import { cleanText, hashPassword, token, verifyPassword } from './security.js'

function envAdmin() {
  const username = String(process.env.ADMIN_USERNAME || '')
    .trim()
    .toLowerCase()
  const password = String(process.env.ADMIN_PASSWORD || '')
  if (!username || !password) return null
  return { username, password }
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
  const sessionToken = token(24)
  await storeSet(
    `admin-session:${sessionToken}`,
    {
      username: user.username,
      name: user.name,
      createdAt: new Date().toISOString(),
    },
    60 * 60 * 24 * 14,
  )
  return sessionToken
}

export async function readAdminSession(sessionToken) {
  const tokenValue = cleanText(sessionToken, 80)
  if (!tokenValue) return null
  return storeGet(`admin-session:${tokenValue}`)
}

export async function destroyAdminSession(sessionToken) {
  const tokenValue = cleanText(sessionToken, 80)
  if (!tokenValue) return
  await storeSet(`admin-session:${tokenValue}`, { expired: true }, 1)
}

export function sessionFromReq(req) {
  return (
    cleanText(req.headers?.['x-admin-session'] || '', 80) ||
    cleanText(String(req.headers?.authorization || '').replace(/^Bearer\s+/i, ''), 80)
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
