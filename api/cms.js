import { publicCms } from './_lib/cms.js'

export async function cmsResult() {
  return publicCms()
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, reason: 'Use GET.' })
    return
  }
  const result = await cmsResult()
  res.status(result.status).json(result)
}
