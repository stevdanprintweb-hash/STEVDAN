const memory = globalThis.__stevdanStore || new Map()
globalThis.__stevdanStore = memory

function kvConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || ''
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || ''
  if (!url || !token) return null
  return { url: url.replace(/\/$/, ''), token }
}

export function storeMode() {
  if (kvConfig()) return 'cloud'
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

export async function storeGet(key) {
  const cfg = kvConfig()
  if (!cfg) return memory.get(key) ?? null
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

export async function storeSet(key, value, ttlSeconds = 0) {
  const payload = typeof value === 'string' ? value : JSON.stringify(value)
  const cfg = kvConfig()
  if (!cfg) {
    memory.set(key, typeof value === 'string' ? value : JSON.parse(JSON.stringify(value)))
    return { mode: 'ephemeral' }
  }
  if (ttlSeconds > 0) await kvCommand(['set', key, payload, 'EX', String(ttlSeconds)])
  else await kvCommand(['set', key, payload])
  return { mode: 'cloud' }
}

export async function storeDel(key) {
  const cfg = kvConfig()
  if (!cfg) {
    memory.delete(key)
    return
  }
  await kvCommand(['del', key])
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
