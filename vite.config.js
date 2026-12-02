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

function welcomeDev() {
  return {
    name: 'welcome-dev',
    configureServer(server) {
      loadLocalEnv()
      server.middlewares.use('/api/welcome', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ sent: false }))
          return
        }
        const chunks = []
        req.on('data', (chunk) => chunks.push(chunk))
        req.on('end', async () => {
          let body = {}
          try {
            body = JSON.parse(Buffer.concat(chunks).toString() || '{}')
          } catch {
            body = {}
          }
          const { welcomeResult } = await import('./api/welcome.js')
          const result = await welcomeResult(body, req.socket?.remoteAddress || '')
          res.statusCode = result.status
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ sent: result.sent, reason: result.reason || '' }))
        })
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
