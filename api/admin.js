import { listIds, storeGet, storeMode, storeSet } from './_lib/store.js'
import { cleanText, rateLimited } from './_lib/security.js'
import {
  createProductCms,
  deleteProductCms,
  readCategories,
  readWork,
  removeMedia,
  saveCategories,
  saveWork,
} from './_lib/cms.js'
import {
  adminAuthorized,
  changeAdminPassword,
  createAdminSession,
  destroyAdminSession,
  sessionFromReq,
  verifyAdminCredentials,
} from './_lib/admin-auth.js'
import { catalogSnapshot, readPriceBook } from './prices.js'
import { healthResult } from './health.js'
import {
  listMedia,
  listProductCms,
  publicCms,
  readProductCms,
  readSiteCms,
  removeProductImage,
  saveProductCms,
  saveSiteCms,
  setProductCover,
  uploadCmsMedia,
} from './_lib/cms.js'

function unauthorized() {
  return {
    status: 401,
    ok: false,
    reason: 'Sign in with your admin username and password.',
  }
}

function durableNotice(okReason) {
  if (storeMode() === 'cloud') return okReason
  return `${okReason} Warning: the database is not connected, so this save only lives on the current server and can disappear after a refresh. Add REDIS_URL or KV_REST_API_URL + KV_REST_API_TOKEN in Vercel.`
}

function withStoreMeta(payload) {
  return {
    ...payload,
    mode: storeMode(),
    durable: storeMode() === 'cloud',
  }
}

async function loginAdmin(body, ip = '') {
  if (rateLimited(`admin-login:${ip}`, 12)) {
    return { status: 429, ok: false, reason: 'Too many login attempts. Wait and try again.' }
  }
  const user = await verifyAdminCredentials(body?.username, body?.password)
  if (!user) {
    return {
      status: 401,
      ok: false,
      reason: 'Username or password is wrong. Set ADMIN_USERNAME and ADMIN_PASSWORD in Vercel if this is the first login.',
    }
  }
  let sessionToken
  try {
    sessionToken = await createAdminSession(user)
  } catch (error) {
    return {
      status: 503,
      ok: false,
      reason: error?.message || 'Set ADMIN_SESSION_SECRET in Vercel before admin sign-in.',
    }
  }
  return withStoreMeta({
    status: 200,
    ok: true,
    session: { token: sessionToken, username: user.username, name: user.name },
    reason:
      storeMode() === 'cloud'
        ? 'Signed in.'
        : 'Signed in. Connect KV in Vercel so admin changes stay saved after refresh.',
  })
}

async function loadAllOrders() {
  const index = await listIds('orders:all')
  const orders = []
  for (const row of index.slice(0, 200)) {
    const id = typeof row === 'string' ? row : row?.id
    if (!id) continue
    const order = await storeGet(`order:${id}`)
    if (order) orders.push(order)
  }
  return orders.sort((a, b) => String(b.placedAt || '').localeCompare(String(a.placedAt || '')))
}

function summarize(orders) {
  const open = orders.filter((order) => !order.status?.canceled && order.status?.shipped !== 'shipped' && order.status?.shipped !== 'picked-up')
  const proofHold = orders.filter((order) => ['hold', 'waiting', 'change', 'design'].includes(order.proof?.status) && !order.status?.canceled)
  const canceled = orders.filter((order) => order.status?.canceled)
  const confirmed = orders.filter((order) => order.status?.confirmed && !order.status?.canceled)
  const revenue = orders
    .filter((order) => !order.status?.canceled)
    .reduce((sum, order) => sum + Number(order.total || 0), 0)
  return {
    totalOrders: orders.length,
    openOrders: open.length,
    proofQueue: proofHold.length,
    confirmed: confirmed.length,
    canceled: canceled.length,
    revenue: Math.round(revenue * 100) / 100,
  }
}

async function overview() {
  const orders = await loadAllOrders()
  const book = await readPriceBook()
  const health = healthResult({ detailed: true })
  return withStoreMeta({
    status: 200,
    ok: true,
    stats: summarize(orders),
    recent: orders.slice(0, 8).map(adminOrderCard),
    proofQueue: orders
      .filter((order) => ['hold', 'waiting', 'change', 'design'].includes(order.proof?.status) && !order.status?.canceled)
      .slice(0, 20)
      .map(adminOrderCard),
    shipping: book.shipping,
    health: health.checks,
    reason: 'Admin overview loaded.',
  })
}

function adminOrderCard(order) {
  return {
    id: order.id,
    placedAt: order.placedAt,
    updatedAt: order.updatedAt,
    customer: order.customer,
    total: order.total,
    shipping: order.shipping,
    method: order.method,
    payment: order.payment,
    paymentLabel: order.paymentLabel,
    proof: order.proof,
    status: order.status,
    tracking: order.tracking || '',
    items: order.items,
    files: Array.isArray(order.files) ? order.files : [],
    email: order.email || null,
    notes: order.adminNotes || '',
    history: order.history || [],
  }
}

async function listOrders(query = {}) {
  const orders = await loadAllOrders()
  const q = String(query.q || '').trim().toLowerCase()
  const filter = String(query.filter || 'all').toLowerCase()
  let next = orders
  if (filter === 'open') next = next.filter((order) => !order.status?.canceled && order.status?.shipped !== 'shipped' && order.status?.shipped !== 'picked-up')
  if (filter === 'proof') next = next.filter((order) => ['hold', 'waiting', 'change', 'design'].includes(order.proof?.status) && !order.status?.canceled)
  if (filter === 'confirmed') next = next.filter((order) => order.status?.confirmed && !order.status?.canceled)
  if (filter === 'canceled') next = next.filter((order) => order.status?.canceled)
  if (filter === 'shipped') next = next.filter((order) => order.status?.shipped === 'shipped' || order.status?.shipped === 'picked-up')
  if (q) {
    next = next.filter((order) => {
      const hay = `${order.id} ${order.customer?.email || ''} ${order.customer?.name || ''} ${order.customer?.phone || ''} ${order.tracking || ''}`.toLowerCase()
      return hay.includes(q)
    })
  }
  return {
    status: 200,
    ok: true,
    mode: storeMode(),
    orders: next.map(adminOrderCard),
    stats: summarize(orders),
  }
}

async function getOrder(orderId) {
  const id = cleanText(orderId, 40)
  if (!id) return { status: 400, ok: false, reason: 'Missing order id.' }
  const order = await storeGet(`order:${id}`)
  if (!order) return { status: 404, ok: false, reason: 'Order not found.' }
  return { status: 200, ok: true, mode: storeMode(), order: adminOrderCard(order) }
}

async function updateOrder(body) {
  const id = cleanText(body?.orderId || body?.id, 40)
  if (!id) return { status: 400, ok: false, reason: 'Missing order id.' }
  const order = await storeGet(`order:${id}`)
  if (!order) return { status: 404, ok: false, reason: 'Order not found.' }
  const action = String(body?.action || 'update').toLowerCase()
  const now = new Date().toISOString()
  const note = cleanText(body?.note || body?.adminNotes || '', 400)

  if (action === 'confirm') {
    order.status = {
      ...(order.status || {}),
      confirmed: true,
      canceled: false,
      printing: order.status?.printing === 'waiting' ? 'waiting' : order.status?.printing,
    }
    order.confirmedAt = now
    order.history = [{ at: now, event: 'confirmed', note: note || 'Facility confirmed the order.' }, ...(order.history || [])].slice(0, 50)
  } else if (action === 'cancel') {
    order.status = { ...(order.status || {}), canceled: true, confirmed: false, printing: 'problem', shipped: 'waiting' }
    order.canceledAt = now
    order.cancelReason = note || 'Canceled by facility.'
    order.history = [{ at: now, event: 'canceled', note: order.cancelReason }, ...(order.history || [])].slice(0, 50)
  } else if (action === 'reopen') {
    order.status = { ...(order.status || {}), canceled: false }
    delete order.canceledAt
    delete order.cancelReason
    order.history = [{ at: now, event: 'reopened', note: note || 'Order reopened.' }, ...(order.history || [])].slice(0, 50)
  } else {
    if (body?.proof) {
      order.proof = {
        ...(order.proof || { version: 1 }),
        status: cleanText(body.proof, 40),
        note: note || order.proof?.note || 'Proof status updated in admin.',
        updatedAt: now,
      }
      order.status = { ...(order.status || {}), proof: order.proof.status }
    }
    if (body?.printing) order.status = { ...(order.status || {}), printing: cleanText(body.printing, 40) }
    if (body?.shipped) order.status = { ...(order.status || {}), shipped: cleanText(body.shipped, 40) }
    if (body?.payment) {
      order.payment = cleanText(body.payment, 40)
      order.status = { ...(order.status || {}), payment: order.payment }
    }
    if (body?.paymentLabel) order.paymentLabel = cleanText(body.paymentLabel, 120)
    if (body?.tracking != null) order.tracking = cleanText(body.tracking, 80)
    if (body?.adminNotes != null) order.adminNotes = cleanText(body.adminNotes, 500)
    if (body?.total != null && Number.isFinite(Number(body.total))) order.total = Math.round(Number(body.total) * 100) / 100
    if (body?.shipping != null && Number.isFinite(Number(body.shipping))) order.shipping = Math.round(Number(body.shipping) * 100) / 100
    if (Array.isArray(body?.items)) {
      order.items = body.items.slice(0, 30).map((item) => ({
        ...item,
        name: cleanText(item?.name, 120),
        price: Number(item?.price) || 0,
        qty: cleanText(item?.qty, 20),
      }))
    }
    order.history = [{ at: now, event: 'admin-update', note: note || 'Admin updated the order.' }, ...(order.history || [])].slice(0, 50)
  }

  order.updatedAt = now
  await storeSet(`order:${id}`, order)

  // Keep all-orders index row fresh.
  const index = await listIds('orders:all')
  const nextIndex = index.map((row) => {
    const rowId = typeof row === 'string' ? row : row?.id
    if (rowId !== id) return row
    return {
      id,
      email: order.customer?.email,
      total: order.total,
      placedAt: order.placedAt,
      proof: order.proof?.status,
      printing: order.status?.printing,
      shipped: order.status?.shipped,
      payment: order.status?.payment,
      canceled: Boolean(order.status?.canceled),
      confirmed: Boolean(order.status?.confirmed),
    }
  })
  await storeSet('orders:all', nextIndex)

  const reason =
    action === 'confirm'
      ? 'Order confirmed.'
      : action === 'cancel'
        ? 'Order canceled.'
        : action === 'reopen'
          ? 'Order reopened.'
          : 'Order updated.'
  return withStoreMeta({
    status: 200,
    ok: true,
    order: adminOrderCard(order),
    reason: durableNotice(reason),
  })
}

async function savePrices(body) {
  const current = (await storeGet('pricebook')) || {}
  const bases = body?.bases && typeof body.bases === 'object' ? body.bases : current.bases || {}
  const shipping = {
    ground: Number(body?.shipping?.ground ?? current.shipping?.ground ?? 8.95),
    faster: Number(body?.shipping?.faster ?? current.shipping?.faster ?? 18.95),
    freeAt: Number(body?.shipping?.freeAt ?? current.shipping?.freeAt ?? 75),
  }
  const book = {
    bases,
    shipping,
    notes: cleanText(body?.notes || current.notes || '', 500),
    updatedAt: new Date().toISOString(),
    updatedBy: 'admin',
  }
  await storeSet('pricebook', book)
  return withStoreMeta({
    status: 200,
    ok: true,
    pricebook: { ...book, catalog: await catalogSnapshot() },
    reason: durableNotice('Price book saved. Storefront picks up overrides on the next product-page load.'),
  })
}

export async function adminResult(req, body = {}, query = {}) {
  const action = String(body.action || query.action || 'overview').toLowerCase()

  if (req.method === 'POST' && action === 'login') {
    return loginAdmin(body, req.headers?.['x-forwarded-for'] || '')
  }
  if (req.method === 'POST' && action === 'logout') {
    await destroyAdminSession(sessionFromReq(req))
    return { status: 200, ok: true, reason: 'Signed out.' }
  }

  const auth = await adminAuthorized(req)
  if (!auth.ok) return unauthorized()

  if (req.method === 'POST' && action === 'change-password') {
    const result = await changeAdminPassword(auth.username, body.currentPassword, body.nextPassword)
    return { status: result.ok ? 200 : 400, ...result, mode: storeMode() }
  }

  if (action === 'orders') return listOrders(req.method === 'GET' ? query : body)
  if (action === 'order') return getOrder((req.method === 'GET' ? query : body).orderId || (req.method === 'GET' ? query : body).id)
  if (action === 'prices') {
    const book = await readPriceBook()
    return { status: 200, ok: true, ...book }
  }
  if (action === 'cms' || action === 'site-cms') {
    const data = await publicCms()
    return { ...data, signedInAs: auth.username }
  }
  if (action === 'products-cms') {
    return withStoreMeta({
      status: 200,
      ok: true,
      products: await listProductCms(),
      media: await listMedia(),
      site: await readSiteCms(),
      categories: await readCategories(),
      work: (await readWork()).items,
    })
  }
  if (action === 'product-cms') {
    const product = await readProductCms((req.method === 'GET' ? query : body).slug)
    if (!product) return { status: 404, ok: false, reason: 'Product not found.' }
    return { status: 200, ok: true, mode: storeMode(), product }
  }
  if (action === 'media-cms') {
    return { status: 200, ok: true, mode: storeMode(), media: await listMedia() }
  }
  if (action === 'health') {
    return {
      status: 200,
      ok: true,
      ...healthResult({ detailed: true }),
      adminUser: Boolean(process.env.ADMIN_USERNAME),
      signedInAs: auth.username,
    }
  }
  if (action === 'overview') {
    const data = await overview()
    return { ...data, signedInAs: auth.username, adminName: auth.name || auth.username }
  }
  if (req.method === 'POST') {
    if (['confirm', 'cancel', 'reopen', 'update'].includes(action)) return updateOrder(body)
    if (action === 'save-prices') return savePrices(body)
    if (action === 'save-site') {
      const site = await saveSiteCms(body, auth.username)
      return withStoreMeta({
        status: 200,
        ok: true,
        site,
        reason: durableNotice('Homepage content saved. Live site updates on next page load.'),
      })
    }
    if (action === 'save-product') {
      const result = await saveProductCms(body, auth.username)
      return withStoreMeta({
        status: result.ok ? 200 : 400,
        ok: result.ok,
        product: result.product,
        reason: result.ok
          ? durableNotice('Product saved. Storefront and prices update on next load.')
          : result.reason,
      })
    }
    if (action === 'upload-media') {
      const result = await uploadCmsMedia(body, auth.username)
      return withStoreMeta({
        status: result.ok ? 200 : 400,
        ok: result.ok,
        mode: result.mode || storeMode(),
        media: result.media,
        product: result.product,
        reason: result.ok ? durableNotice(result.reason) : result.reason,
      })
    }
    if (action === 'create-product') {
      const result = await createProductCms(body, auth.username)
      return withStoreMeta({
        status: result.ok ? 200 : 400,
        ok: result.ok,
        product: result.product,
        reason: result.ok ? durableNotice('Product added. It shows on the shop after the next page load.') : result.reason,
      })
    }
    if (action === 'delete-product') {
      const result = await deleteProductCms(body.slug, auth.username)
      return withStoreMeta({
        status: result.ok ? 200 : 400,
        ok: result.ok,
        product: result.product || null,
        removed: Boolean(result.removed),
        reason: result.ok ? durableNotice(result.reason) : result.reason,
      })
    }
    if (action === 'save-categories') {
      const result = await saveCategories(body, auth.username)
      return withStoreMeta({
        status: result.ok ? 200 : 400,
        ok: result.ok,
        categories: result.categories,
        reason: result.ok ? durableNotice('Categories saved. Shop filters update on the next page load.') : result.reason,
      })
    }
    if (action === 'save-work') {
      const result = await saveWork(body, auth.username)
      return withStoreMeta({
        status: result.ok ? 200 : 400,
        ok: result.ok,
        work: result.items,
        reason: result.ok ? durableNotice('Work examples saved. The cases page updates on the next load.') : result.reason,
      })
    }
    if (action === 'remove-media') {
      const result = await removeMedia(body.id, auth.username)
      return withStoreMeta({
        status: result.ok ? 200 : 400,
        ok: result.ok,
        media: result.media,
        reason: result.ok ? durableNotice(result.reason) : result.reason,
      })
    }
    if (action === 'remove-product-image') {
      const result = await removeProductImage(body.slug, body.imageUrl, auth.username)
      return withStoreMeta({
        status: result.ok ? 200 : 400,
        ok: result.ok,
        product: result.product,
        reason: result.ok ? durableNotice(result.reason) : result.reason,
      })
    }
    if (action === 'set-product-cover') {
      const result = await setProductCover(body.slug, body.imageUrl, auth.username)
      return withStoreMeta({
        status: result.ok ? 200 : 400,
        ok: result.ok,
        product: result.product,
        reason: result.ok ? durableNotice(result.reason) : result.reason,
      })
    }
    return { status: 400, ok: false, reason: 'Unknown admin action.' }
  }

  return { status: 405, ok: false, reason: 'Use GET or POST.' }
}

export default async function handler(req, res) {
  const result = await adminResult(req, req.body || {}, req.query || {})
  res.status(result.status).json(result)
}
