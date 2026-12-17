import { storeGet, storeMode, storeSet } from './_lib/store.js'
import { cleanText, emailOk, hashPassword, rateLimited, token, verifyPassword } from './_lib/security.js'
import { listOrdersForEmail } from './orders.js'

export async function registerAccount(body, ip = '') {
  if (rateLimited(`account:${ip}`, 12)) {
    return { status: 429, ok: false, reason: 'Too many account attempts. Wait and try again.' }
  }
  const name = cleanText(body?.name, 80)
  const email = String(body?.email || '')
    .trim()
    .toLowerCase()
  const password = String(body?.password || '')
  if (!name) return { status: 400, ok: false, reason: 'Add your name.' }
  if (!emailOk(email)) return { status: 400, ok: false, reason: 'Add a real email.' }
  if (password.length < 8) return { status: 400, ok: false, reason: 'Use a password with at least 8 characters.' }

  const existing = await storeGet(`account:${email}`)
  if (existing) return { status: 409, ok: false, reason: 'An account with that email already exists. Sign in instead.' }

  const { salt, hash } = hashPassword(password)
  const account = {
    name,
    email,
    salt,
    hash,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  await storeSet(`account:${email}`, account)
  const sessionToken = token(24)
  await storeSet(`session:${sessionToken}`, { email, name, createdAt: new Date().toISOString() }, 60 * 60 * 24 * 30)
  return {
    status: 200,
    ok: true,
    mode: storeMode(),
    session: { token: sessionToken, email, name },
    reason: storeMode() === 'cloud' ? 'Account saved in the cloud database.' : 'Account API ready. Connect KV for durable accounts.',
  }
}

export async function signInAccount(body, ip = '') {
  if (rateLimited(`account:${ip}`, 12)) {
    return { status: 429, ok: false, reason: 'Too many account attempts. Wait and try again.' }
  }
  const email = String(body?.email || '')
    .trim()
    .toLowerCase()
  const password = String(body?.password || '')
  if (!emailOk(email) || password.length < 8) {
    return { status: 400, ok: false, reason: 'Check email and password.' }
  }
  const account = await storeGet(`account:${email}`)
  if (!account || !verifyPassword(password, account.salt, account.hash)) {
    return { status: 401, ok: false, reason: 'Email or password did not match.' }
  }
  const sessionToken = token(24)
  await storeSet(
    `session:${sessionToken}`,
    { email, name: account.name, createdAt: new Date().toISOString() },
    60 * 60 * 24 * 30,
  )
  const orders = await listOrdersForEmail(email, { includeAccess: true })
  return {
    status: 200,
    ok: true,
    mode: storeMode(),
    session: { token: sessionToken, email, name: account.name },
    orders: orders.orders || [],
    reason: 'Signed in.',
  }
}

export async function readSession(tokenValue) {
  const session = await storeGet(`session:${cleanText(tokenValue, 80)}`)
  if (!session) return { status: 401, ok: false, reason: 'Session expired. Sign in again.' }
  const orders = await listOrdersForEmail(session.email, { includeAccess: true })
  return {
    status: 200,
    ok: true,
    mode: storeMode(),
    session: { token: tokenValue, email: session.email, name: session.name },
    orders: orders.orders || [],
  }
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const result = await readSession(req.query?.token || req.headers['x-session-token'] || '')
    res.status(result.status).json(result)
    return
  }
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, reason: 'Use GET or POST.' })
    return
  }
  const body = req.body || {}
  const action = String(body.action || 'signin').toLowerCase()
  const result =
    action === 'register' || action === 'create'
      ? await registerAccount(body, req.headers['x-forwarded-for'] || '')
      : await signInAccount(body, req.headers['x-forwarded-for'] || '')
  res.status(result.status).json(result)
}
