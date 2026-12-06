const SESSION = 'stevdan-admin-session'
const USER = 'stevdan-admin-user'
const money = (value) => `$${Number(value || 0).toFixed(2)}`
const esc = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const root = document.querySelector('#admin-app')
if (!root) {
  // Not on the admin page.
} else {
  let state = {
    tab: 'overview',
    token: sessionStorage.getItem(SESSION) || '',
    username: sessionStorage.getItem(USER) || '',
    overview: null,
    orders: [],
    filter: 'all',
    q: '',
    selected: null,
    prices: null,
    note: '',
  }

  const headers = () => ({
    'content-type': 'application/json',
    ...(state.token ? { 'x-admin-session': state.token } : {}),
  })

  async function api(action, payload = {}, method = 'POST') {
    const response = await fetch('/api/admin', {
      method,
      headers: headers(),
      body: method === 'GET' ? undefined : JSON.stringify({ action, ...payload }),
    })
    const data = await response.json()
    if (!response.ok || data.ok === false) throw new Error(data.reason || 'Admin request failed.')
    return data
  }

  function setNote(message) {
    state.note = message || ''
    const node = document.querySelector('#admin-note')
    if (node) node.textContent = state.note
  }

  function badge(order) {
    if (order.status?.canceled) return 'canceled'
    if (order.status?.confirmed) return 'confirmed'
    if (['hold', 'waiting', 'change', 'design'].includes(order.proof?.status)) return 'proof'
    if (order.status?.shipped === 'shipped' || order.status?.shipped === 'picked-up') return 'shipped'
    return 'open'
  }

  function clearSession() {
    state.token = ''
    state.username = ''
    sessionStorage.removeItem(SESSION)
    sessionStorage.removeItem(USER)
  }

  function renderLogin() {
    root.innerHTML = `<section class="admin-login wrap">
      <h1>Stevdan admin</h1>
      <p class="lede">Sign in with your facility username and password to manage orders, proofs, prices, and shipping.</p>
      <form id="admin-login-form" class="checkout">
        <label><span>Username</span><input name="username" autocomplete="username" required value="${esc(state.username)}"></label>
        <label><span>Password</span><input name="password" type="password" autocomplete="current-password" required minlength="8"></label>
        <button class="button" type="submit">Sign in</button>
      </form>
      <p class="note">First-time setup: add <code>ADMIN_USERNAME</code> and <code>ADMIN_PASSWORD</code> in Vercel, redeploy, then sign in here.</p>
      <p id="admin-note" class="note" role="status"></p>
    </section>`
    document.querySelector('#admin-login-form')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      setNote('Signing in…')
      try {
        const result = await fetch('/api/admin', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            action: 'login',
            username: form.get('username'),
            password: form.get('password'),
          }),
        }).then((response) => response.json())
        if (!result.ok || !result.session?.token) throw new Error(result.reason || 'Sign-in failed.')
        state.token = result.session.token
        state.username = result.session.username || String(form.get('username') || '')
        sessionStorage.setItem(SESSION, state.token)
        sessionStorage.setItem(USER, state.username)
        state.overview = await api('overview')
        setNote('')
        render()
      } catch (error) {
        clearSession()
        setNote(error.message)
      }
    })
  }

  function tabs() {
    return ['overview', 'orders', 'prices', 'shipping', 'health']
      .map(
        (tab) =>
          `<button type="button" class="admin-tab${state.tab === tab ? ' is-active' : ''}" data-tab="${tab}">${tab}</button>`,
      )
      .join('')
  }

  function renderShell(body) {
    root.innerHTML = `<div class="admin-shell">
      <header class="admin-top">
        <div>
          <p class="kicker">Facility console · ${esc(state.username || 'admin')}</p>
          <h1>Admin dashboard</h1>
        </div>
        <div class="actions">
          <button class="button ghost" type="button" id="admin-refresh">Refresh</button>
          <button class="button ghost" type="button" id="admin-logout">Sign out</button>
        </div>
      </header>
      <nav class="admin-tabs" aria-label="Admin sections">${tabs()}</nav>
      <p id="admin-note" class="note" role="status">${esc(state.note)}</p>
      <div class="admin-body">${body}</div>
    </div>`
    root.querySelectorAll('[data-tab]').forEach((button) => {
      button.addEventListener('click', () => {
        state.tab = button.dataset.tab
        state.selected = null
        render()
      })
    })
    document.querySelector('#admin-refresh')?.addEventListener('click', () => loadTab(true))
    document.querySelector('#admin-logout')?.addEventListener('click', async () => {
      try {
        await api('logout')
      } catch {
        // Local sign-out still proceeds.
      }
      clearSession()
      renderLogin()
    })
  }

  function overviewView() {
    const stats = state.overview?.stats || {}
    return `<section class="admin-stats">
      <article><strong>${esc(stats.totalOrders || 0)}</strong><span>Total orders</span></article>
      <article><strong>${esc(stats.openOrders || 0)}</strong><span>Open</span></article>
      <article><strong>${esc(stats.proofQueue || 0)}</strong><span>Proof queue</span></article>
      <article><strong>${esc(stats.confirmed || 0)}</strong><span>Confirmed</span></article>
      <article><strong>${esc(stats.canceled || 0)}</strong><span>Canceled</span></article>
      <article><strong>${money(stats.revenue)}</strong><span>Revenue (non-canceled)</span></article>
    </section>
    <section class="admin-grid">
      <div>
        <h2>Recent orders</h2>
        ${orderTable(state.overview?.recent || [])}
      </div>
      <div>
        <h2>Proof queue</h2>
        ${orderTable(state.overview?.proofQueue || [])}
      </div>
    </section>`
  }

  function orderTable(orders) {
    if (!orders.length) return '<p class="note">No orders in this list yet.</p>'
    return `<div class="admin-table-wrap"><table class="admin-table">
      <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th></th></tr></thead>
      <tbody>
        ${orders
          .map(
            (order) => `<tr>
              <td><code>${esc(order.id)}</code><br><small>${esc(order.placedAt || '')}</small></td>
              <td>${esc(order.customer?.name || '')}<br><small>${esc(order.customer?.email || '')}</small></td>
              <td>${money(order.total)}</td>
              <td><span class="admin-badge admin-badge-${badge(order)}">${esc(badge(order))}</span><br><small>proof ${esc(order.proof?.status || '—')} · print ${esc(order.status?.printing || '—')}</small></td>
              <td><button type="button" class="button ghost" data-open-order="${esc(order.id)}">Manage</button></td>
            </tr>`,
          )
          .join('')}
      </tbody>
    </table></div>`
  }

  function ordersView() {
    if (state.selected) return orderDetail(state.selected)
    return `<section class="admin-toolbar">
      <form id="admin-order-filter" class="admin-filter">
        <label><span>Search</span><input name="q" value="${esc(state.q)}" placeholder="id, email, name, tracking"></label>
        <label><span>Filter</span><select name="filter">
          ${['all', 'open', 'proof', 'confirmed', 'canceled', 'shipped']
            .map((item) => `<option value="${item}"${state.filter === item ? ' selected' : ''}>${item}</option>`)
            .join('')}
        </select></label>
        <button class="button" type="submit">Apply</button>
      </form>
    </section>
    ${orderTable(state.orders)}`
  }

  function orderDetail(order) {
    return `<section class="admin-detail">
      <div class="actions">
        <button class="button ghost" type="button" id="back-orders">Back to list</button>
      </div>
      <h2>${esc(order.id)}</h2>
      <p>${esc(order.customer?.name || '')} · ${esc(order.customer?.email || '')} · ${esc(order.customer?.phone || '')}</p>
      <p>${esc(order.customer?.street || '')}, ${esc(order.customer?.city || '')} ${esc(order.customer?.state || '')} ${esc(order.customer?.zip || '')}</p>
      <p>Total ${money(order.total)} · Ship ${money(order.shipping)} · ${esc(order.method || '')} · ${esc(order.paymentLabel || order.payment || '')}</p>
      <p><span class="admin-badge admin-badge-${badge(order)}">${esc(badge(order))}</span></p>
      <div class="admin-actions">
        <button class="button buy" type="button" data-order-action="confirm">Confirm order</button>
        <button class="button ghost" type="button" data-order-action="cancel">Cancel order</button>
        <button class="button ghost" type="button" data-order-action="reopen">Reopen</button>
      </div>
      <form id="admin-order-edit" class="checkout admin-edit">
        <label><span>Proof</span><select name="proof">
          ${['', 'page-check', 'hold', 'waiting', 'approved', 'change', 'design']
            .map((item) => `<option value="${item}"${order.proof?.status === item ? ' selected' : ''}>${item || 'unchanged'}</option>`)
            .join('')}
        </select></label>
        <label><span>Printing</span><select name="printing">
          ${['', 'waiting', 'printing', 'printed', 'problem']
            .map((item) => `<option value="${item}"${order.status?.printing === item ? ' selected' : ''}>${item || 'unchanged'}</option>`)
            .join('')}
        </select></label>
        <label><span>Shipped</span><select name="shipped">
          ${['', 'waiting', 'shipped', 'picked-up']
            .map((item) => `<option value="${item}"${order.status?.shipped === item ? ' selected' : ''}>${item || 'unchanged'}</option>`)
            .join('')}
        </select></label>
        <label><span>Payment</span><select name="payment">
          ${['', 'cod', 'card', 'card-paid', 'card-test', 'paid']
            .map((item) => `<option value="${item}"${order.payment === item || order.status?.payment === item ? ' selected' : ''}>${item || 'unchanged'}</option>`)
            .join('')}
        </select></label>
        <label><span>Tracking</span><input name="tracking" value="${esc(order.tracking || '')}"></label>
        <label><span>Order total</span><input name="total" type="number" step="0.01" value="${esc(order.total ?? '')}"></label>
        <label><span>Shipping amount</span><input name="shipping" type="number" step="0.01" value="${esc(order.shipping ?? '')}"></label>
        <label><span>Admin notes</span><textarea name="adminNotes" rows="3">${esc(order.notes || order.adminNotes || '')}</textarea></label>
        <label><span>Update note</span><input name="note" placeholder="What changed"></label>
        <button class="button" type="submit">Save order changes</button>
      </form>
      <h3>Line items</h3>
      <ul class="steps">${(order.items || [])
        .map(
          (item) =>
            `<li><strong>${esc(item.name || item.design || 'Item')}</strong><span>${esc(item.size || '')} · ${esc(item.stock || '')} · qty ${esc(item.qty || '')} · ${money(item.price)} · ${esc(item.proof || '')}</span></li>`,
        )
        .join('')}</ul>
      <h3>History</h3>
      <ul class="steps">${(order.history || [])
        .map((item) => `<li><strong>${esc(item.event || 'event')}</strong><span>${esc(item.at || '')} · ${esc(item.note || '')}</span></li>`)
        .join('')}</ul>
    </section>`
  }

  function pricesView() {
    const catalog = state.prices?.catalog || []
    const bases = state.prices?.bases || {}
    return `<section>
      <p class="note">Edit base quantity prices. The live storefront scales the product matrix from these values on next load.</p>
      <form id="admin-prices-form" class="admin-prices">
        ${catalog
          .map((product) => {
            const current = bases[product.slug] || product.base || {}
            return `<article class="admin-price-card">
              <h2>${esc(product.name)}</h2>
              <div class="admin-price-grid">
                ${Object.keys(product.base || {})
                  .map(
                    (qty) => `<label><span>Qty ${esc(qty)}</span>
                      <input name="base:${esc(product.slug)}:${esc(qty)}" type="number" step="0.01" min="0" value="${esc(current[qty] ?? product.base[qty])}">
                    </label>`,
                  )
                  .join('')}
              </div>
            </article>`
          })
          .join('')}
        <label><span>Internal notes</span><textarea name="notes" rows="3">${esc(state.prices?.notes || '')}</textarea></label>
        <button class="button" type="submit">Save prices</button>
      </form>
      <p class="note">Last update: ${esc(state.prices?.updatedAt || 'never')}</p>
    </section>`
  }

  function shippingView() {
    const ship = state.prices?.shipping || { ground: 8.95, faster: 18.95, freeAt: 75 }
    return `<section>
      <form id="admin-shipping-form" class="checkout">
        <label><span>Ground shipping</span><input name="ground" type="number" step="0.01" value="${esc(ship.ground)}"></label>
        <label><span>Faster shipping</span><input name="faster" type="number" step="0.01" value="${esc(ship.faster)}"></label>
        <label><span>Free ground at</span><input name="freeAt" type="number" step="0.01" value="${esc(ship.freeAt)}"></label>
        <button class="button" type="submit">Save shipping rates</button>
      </form>
    </section>`
  }

  function healthView() {
    const checks = state.overview?.health || {}
    return `<ul class="steps">
      <li><strong>Signed in</strong><span>${esc(state.overview?.adminName || state.username || 'admin')}</span></li>
      <li><strong>Store mode</strong><span>${esc(state.overview?.mode || 'unknown')}</span></li>
      <li><strong>KV</strong><span>${checks.kv ? 'connected' : 'missing'}</span></li>
      <li><strong>Blob</strong><span>${checks.blob ? 'connected' : 'missing'}</span></li>
      <li><strong>Email</strong><span>${checks.email ? 'connected' : 'missing'}</span></li>
      <li><strong>Stripe</strong><span>${checks.stripe ? 'connected' : 'optional'}</span></li>
    </ul>
    <h2>Change password</h2>
    <form id="admin-password-form" class="checkout">
      <label><span>Current password</span><input name="currentPassword" type="password" autocomplete="current-password" required minlength="8"></label>
      <label><span>New password</span><input name="nextPassword" type="password" autocomplete="new-password" required minlength="8"></label>
      <button class="button" type="submit">Update password</button>
    </form>
    <p><a class="button ghost" href="/platform.html">Public platform status</a></p>`
  }

  function bindOrderHandlers() {
    root.querySelectorAll('[data-open-order]').forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          setNote('Loading order…')
          const data = await api('order', { orderId: button.dataset.openOrder })
          state.selected = data.order
          state.tab = 'orders'
          setNote('')
          render()
        } catch (error) {
          setNote(error.message)
        }
      })
    })
    document.querySelector('#back-orders')?.addEventListener('click', () => {
      state.selected = null
      render()
    })
    document.querySelector('#admin-order-filter')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      state.q = String(data.get('q') || '')
      state.filter = String(data.get('filter') || 'all')
      await loadOrders()
      render()
    })
    root.querySelectorAll('[data-order-action]').forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          setNote('Updating…')
          const data = await api(button.dataset.orderAction, {
            orderId: state.selected.id,
            note: `${button.dataset.orderAction} from admin dashboard`,
          })
          state.selected = data.order
          setNote(data.reason || 'Updated.')
          state.overview = await api('overview')
          render()
        } catch (error) {
          setNote(error.message)
        }
      })
    })
    document.querySelector('#admin-order-edit')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const data = Object.fromEntries(new FormData(event.currentTarget).entries())
      try {
        setNote('Saving order…')
        const payload = {
          action: 'update',
          orderId: state.selected.id,
          note: data.note,
          adminNotes: data.adminNotes,
          tracking: data.tracking,
          total: data.total,
          shipping: data.shipping,
        }
        if (data.proof) payload.proof = data.proof
        if (data.printing) payload.printing = data.printing
        if (data.shipped) payload.shipped = data.shipped
        if (data.payment) payload.payment = data.payment
        const result = await api('update', payload)
        state.selected = result.order
        setNote(result.reason || 'Saved.')
        render()
      } catch (error) {
        setNote(error.message)
      }
    })
  }

  function bindAccountHandlers() {
    document.querySelector('#admin-password-form')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      try {
        setNote('Updating password…')
        const result = await api('change-password', {
          username: state.username,
          currentPassword: form.get('currentPassword'),
          nextPassword: form.get('nextPassword'),
        })
        setNote(result.reason || 'Password updated.')
        event.currentTarget.reset()
      } catch (error) {
        setNote(error.message)
      }
    })
  }

  function bindPriceHandlers() {
    document.querySelector('#admin-prices-form')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      const bases = {}
      for (const [key, value] of form.entries()) {
        if (!key.startsWith('base:')) continue
        const [, slug, qty] = key.split(':')
        bases[slug] = bases[slug] || {}
        bases[slug][qty] = Number(value)
      }
      try {
        setNote('Saving prices…')
        const result = await api('save-prices', {
          bases,
          shipping: state.prices?.shipping,
          notes: form.get('notes'),
        })
        state.prices = result.pricebook
        setNote(result.reason || 'Prices saved.')
        render()
      } catch (error) {
        setNote(error.message)
      }
    })
    document.querySelector('#admin-shipping-form')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      try {
        setNote('Saving shipping…')
        const result = await api('save-prices', {
          bases: state.prices?.bases || {},
          shipping: {
            ground: Number(form.get('ground')),
            faster: Number(form.get('faster')),
            freeAt: Number(form.get('freeAt')),
          },
          notes: state.prices?.notes || '',
        })
        state.prices = result.pricebook
        setNote(result.reason || 'Shipping saved.')
        render()
      } catch (error) {
        setNote(error.message)
      }
    })
  }

  async function loadOrders() {
    const data = await api('orders', { q: state.q, filter: state.filter })
    state.orders = data.orders || []
  }

  async function loadTab(force = false) {
    try {
      if (force || !state.overview) state.overview = await api('overview')
      if (state.tab === 'orders' && (!state.orders.length || force) && !state.selected) await loadOrders()
      if ((state.tab === 'prices' || state.tab === 'shipping') && (!state.prices || force)) {
        state.prices = await api('prices')
      }
      setNote(force ? 'Refreshed.' : state.note)
      render()
    } catch (error) {
      setNote(error.message)
      if (/sign in|username or password|admin username/i.test(error.message)) {
        clearSession()
        renderLogin()
      }
    }
  }

  function render() {
    if (!state.token) return renderLogin()
    const body =
      state.tab === 'overview'
        ? overviewView()
        : state.tab === 'orders'
          ? ordersView()
          : state.tab === 'prices'
            ? pricesView()
            : state.tab === 'shipping'
              ? shippingView()
              : healthView()
    renderShell(body)
    bindOrderHandlers()
    bindPriceHandlers()
    bindAccountHandlers()
  }

  if (state.token) loadTab()
  else renderLogin()
}
