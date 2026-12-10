import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig } from 'vite'

function loadLocalEnv() {
  try {
    const text = readFileSync(new URL('./.env', import.meta.url), 'utf8')
    for (const line of text.split('\n')) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/)
      if (!match || process.env[match[1]]) continue
      process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, '')
    }
  } catch {
    // Production reads env from the host. Local .env is optional.
  }
}

function jsonBody(req) {
  return new Promise((resolve) => {
    const chunks = []
    req.on('data', (chunk) => chunks.push(chunk))
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}'))
      } catch {
        resolve({})
      }
    })
  })
}

function sendJson(res, result) {
  res.statusCode = result.status || 200
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify(result))
}

function queryOf(req) {
  try {
    return Object.fromEntries(new URL(req.url, 'http://local').searchParams)
  } catch {
    return {}
  }
}

function welcomeDev() {
  return {
    name: 'welcome-dev',
    configureServer(server) {
      loadLocalEnv()
      server.middlewares.use('/api/health', async (req, res) => {
        const { healthResult } = await import('./api/health.js')
        sendJson(res, healthResult())
      })
      server.middlewares.use('/api/welcome', async (req, res) => {
        if (req.method !== 'POST') return sendJson(res, { status: 405, sent: false })
        const body = await jsonBody(req)
        const { welcomeResult } = await import('./api/welcome.js')
        const result = await welcomeResult(body, req.socket?.remoteAddress || '')
        sendJson(res, result)
      })
      server.middlewares.use('/api/checkout', async (req, res) => {
        if (req.method !== 'POST') return sendJson(res, { status: 405, ok: false })
        const body = await jsonBody(req)
        const origin = `http://${req.headers.host || '127.0.0.1:5173'}`
        const { checkoutResult } = await import('./api/checkout.js')
        sendJson(res, await checkoutResult(body, origin))
      })
      server.middlewares.use('/api/proof', async (req, res) => {
        if (req.method !== 'POST') return sendJson(res, { status: 405, ok: false })
        const body = await jsonBody(req)
        const { proofResult } = await import('./api/proof.js')
        sendJson(res, await proofResult(body, req.socket?.remoteAddress || ''))
      })
      server.middlewares.use('/api/orders', async (req, res) => {
        const { createOrder, listOrdersForEmail, readOrder } = await import('./api/orders.js')
        if (req.method === 'POST') {
          sendJson(res, await createOrder(await jsonBody(req), req.socket?.remoteAddress || ''))
          return
        }
        if (req.method === 'GET') {
          const q = queryOf(req)
          if (q.email && !q.orderId && !q.id) return sendJson(res, await listOrdersForEmail(q.email))
          return sendJson(res, await readOrder(q))
        }
        sendJson(res, { status: 405, ok: false, reason: 'Use GET or POST.' })
      })
      server.middlewares.use('/api/accounts', async (req, res) => {
        const { readSession, registerAccount, signInAccount } = await import('./api/accounts.js')
        if (req.method === 'GET') {
          sendJson(res, await readSession(queryOf(req).token || req.headers['x-session-token'] || ''))
          return
        }
        if (req.method === 'POST') {
          const body = await jsonBody(req)
          const action = String(body.action || 'signin').toLowerCase()
          const result =
            action === 'register' || action === 'create'
              ? await registerAccount(body, req.socket?.remoteAddress || '')
              : await signInAccount(body, req.socket?.remoteAddress || '')
          sendJson(res, result)
          return
        }
        sendJson(res, { status: 405, ok: false })
      })
      server.middlewares.use('/api/files', async (req, res) => {
        if (req.method !== 'POST') return sendJson(res, { status: 405, ok: false })
        const { uploadFile } = await import('./api/files.js')
        sendJson(res, await uploadFile(await jsonBody(req), req.socket?.remoteAddress || ''))
      })
      server.middlewares.use('/api/status', async (req, res) => {
        const fakeReq = { headers: req.headers, query: queryOf(req) }
        if (req.method === 'GET') {
          const { default: handler } = await import('./api/status.js')
          const bag = { statusCode: 200, payload: null }
          await handler(fakeReq, {
            status(code) {
              bag.statusCode = code
              return this
            },
            json(payload) {
              bag.payload = payload
              sendJson(res, { status: bag.statusCode, ...payload })
            },
          })
          return
        }
        if (req.method === 'POST') {
          const { updateStatus } = await import('./api/status.js')
          sendJson(res, await updateStatus(await jsonBody(req), fakeReq))
          return
        }
        sendJson(res, { status: 405, ok: false })
      })
      server.middlewares.use('/api/prices', async (req, res) => {
        if (req.method !== 'GET') return sendJson(res, { status: 405, ok: false })
        const { pricesResult } = await import('./api/prices.js')
        sendJson(res, await pricesResult(queryOf(req)))
      })
      server.middlewares.use('/api/cms', async (req, res) => {
        if (req.method !== 'GET') return sendJson(res, { status: 405, ok: false })
        const { cmsResult } = await import('./api/cms.js')
        sendJson(res, await cmsResult())
      })
      server.middlewares.use('/api/admin', async (req, res) => {
        const fakeReq = { method: req.method, headers: req.headers, query: queryOf(req) }
        const { adminResult } = await import('./api/admin.js')
        if (req.method === 'GET') {
          sendJson(res, await adminResult(fakeReq, {}, queryOf(req)))
          return
        }
        if (req.method === 'POST') {
          sendJson(res, await adminResult(fakeReq, await jsonBody(req), queryOf(req)))
          return
        }
        sendJson(res, { status: 405, ok: false })
      })
    },
  }
}

function htmlInputs(dir) {
  const inputs = {}
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (name.endsWith('.html') && statSync(full).isFile()) {
      inputs[name.replace(/\.html$/, '')] = resolve(full)
    }
  }
  const guides = join(dir, 'guides')
  const answers = join(dir, 'answers')
  const education = join(dir, 'education')
  const blog = join(dir, 'blog')
  const digital = join(dir, 'digital')
  for (const [folder, prefix] of [
    [guides, 'guide'],
    [answers, 'answer'],
    [education, 'education'],
    [blog, 'blog'],
    [digital, 'piece'],
    [join(dir, 'c'), 'cat'],
    [join(dir, 'hicksville'), 'hicksville'],
    [join(dir, 'kits'), 'kit'],
    [join(dir, 'cases'), 'case'],
    [join(dir, 'compare'), 'compare'],
    [join(dir, 'markets'), 'market'],
  ]) {
    try {
      for (const name of readdirSync(folder)) {
        if (name.endsWith('.html')) inputs[`${prefix}-${name.replace(/\.html$/, '')}`] = resolve(folder, name)
      }
    } catch {
      // Guides and answers are generated before dev and build.
    }
  }
  return inputs
}

export default defineConfig({
  plugins: [welcomeDev()],
  server: { host: '0.0.0.0', port: 5173, strictPort: true },
  preview: { host: '0.0.0.0', port: 4173, strictPort: true },
  build: { rollupOptions: { input: htmlInputs(import.meta.dirname) } },
})
