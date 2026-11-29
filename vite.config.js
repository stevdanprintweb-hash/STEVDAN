import { readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig, loadEnv } from 'vite'
import { deliverOrder } from './api/order.js'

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
  for (const [folder, prefix] of [
    [guides, 'guide'],
    [answers, 'answer'],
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

function orderApi() {
  return {
    name: 'order-api',
    configureServer(server) {
      server.middlewares.use('/api/order', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ error: 'Use POST.' }))
          return
        }
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        const env = { ...process.env, ...loadEnv('development', process.cwd(), '') }
        const result = await deliverOrder(Buffer.concat(chunks).toString('utf8'), env)
        res.statusCode = result.status
        res.setHeader('content-type', 'application/json')
        res.end(JSON.stringify(result.body))
      })
    },
  }
}

export default defineConfig({
  plugins: [orderApi()],
  server: { host: '0.0.0.0', port: 5173, strictPort: true },
  preview: { host: '0.0.0.0', port: 4173, strictPort: true },
  build: { rollupOptions: { input: htmlInputs(import.meta.dirname) } },
})
