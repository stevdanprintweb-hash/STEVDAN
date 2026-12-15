const memory = globalThis.__stevdanStore || new Map()
globalThis.__stevdanStore = memory

function kvConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || ''
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ''
  if (!url || !token) return null
  return { url: url.replace(/\/$/, ''), token }
}

function redisUrl() {
  return String(process.env.REDIS_URL || '').trim()
}

export function storeMode() {
  if (kvConfig() || redisUrl()) return 'cloud'
  if (process.env.BLOB_READ_WRITE_TOKEN) return 'partial'
  return 'ephemeral'
}

async function kvCommand(parts) {
  const cfg = kvConfig()
  if (!cfg) return null
  const path = parts.map((part) => encodeURIComponent(String(part))).join('/')
  const response = await fetch(`${cfg.url}/${path}`, {
    headers: { Authorization: `Bearer ${cfg.token}` },
    cache: 'no-store',
  })
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new Error(`KV command failed: ${response.status} ${text.slice(0, 120)}`)
  }
  return response.json()
}

async function getRedisClient() {
  const url = redisUrl()
  if (!url) return null
  if (!globalThis.__stevdanRedisPromise) {
    globalThis.__stevdanRedisPromise = (async () => {
      const { createClient } = await import('redis')
      const client = createClient({ url })
      client.on('error', () => {
        // Connection errors surface on command calls; avoid crashing the process.
      })
      await client.connect()
      return client
    })().catch((error) => {
      globalThis.__stevdanRedisPromise = null
      throw error
    })
  }
  return globalThis.__stevdanRedisPromise
}

export async function storeGet(key) {
  const cfg = kvConfig()
  if (cfg) {
    const result = await kvCommand(['get', key])
    const value = result?.result
    if (value == null) return null
    if (typeof value === 'string') {
      try {
        return JSON.parse(value)
      } catch {
        return value
      }
    }
    return value
  }

  if (redisUrl()) {
    const client = await getRedisClient()
    const value = await client.get(String(key))
    if (value == null) return null
    try {
      return JSON.parse(value)
    } catch {
      return value
    }
  }

  return memory.get(key) ?? null
}

export async function storeSet(key, value, ttlSeconds = 0) {
  const payload = typeof value === 'string' ? value : JSON.stringify(value)
  const cfg = kvConfig()
  if (cfg) {
    if (ttlSeconds > 0) await kvCommand(['set', key, payload, 'EX', String(ttlSeconds)])
    else await kvCommand(['set', key, payload])
    return { mode: 'cloud' }
  }

  if (redisUrl()) {
    const client = await getRedisClient()
    if (ttlSeconds > 0) await client.set(String(key), payload, { EX: ttlSeconds })
    else await client.set(String(key), payload)
    return { mode: 'cloud' }
  }

  memory.set(key, typeof value === 'string' ? value : JSON.parse(JSON.stringify(value)))
  return { mode: 'ephemeral' }
}

export async function storeDel(key) {
  const cfg = kvConfig()
  if (cfg) {
    await kvCommand(['del', key])
    return
  }

  if (redisUrl()) {
    const client = await getRedisClient()
    await client.del(String(key))
    return
  }

  memory.delete(key)
}

export async function listPush(key, value, max = 50) {
  const list = (await storeGet(key)) || []
  const next = [value, ...(Array.isArray(list) ? list : [])].slice(0, max)
  await storeSet(key, next)
  return next
}

export async function listIds(key) {
  const list = (await storeGet(key)) || []
  return Array.isArray(list) ? list : []
}

export function memoryKeys(prefix = '') {
  return [...memory.keys()].filter((key) => String(key).startsWith(prefix))
}

export async function putBlob(pathname, body, contentType = 'application/octet-stream') {
  const token = process.env.BLOB_READ_WRITE_TOKEN
  if (!token) {
    return {
      ok: false,
      mode: 'local',
      reason: 'Blob storage is not connected. Artwork metadata stays on the order record only.',
      url: null,
    }
  }
  const response = await fetch(`https://blob.vercel-storage.com/${encodeURIComponent(pathname)}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'x-content-type': contentType,
      'x-add-random-suffix': '1',
    },
    body,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    return {
      ok: false,
      mode: 'blob-error',
      reason: data?.error?.message || 'File upload to cloud storage failed.',
      url: null,
    }
  }
  return { ok: true, mode: 'blob', url: data.url || null, pathname: data.pathname || pathname }
}
