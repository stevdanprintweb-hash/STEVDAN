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
    product: null,
    prices: null,
    cms: null,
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
    if (!node) return
    node.textContent = state.note
    node.classList.toggle('is-warn', /warning:|kv is not connected|database \(kv\)/i.test(state.note))
  }

  function storeBanner() {
    const durable = state.overview?.durable === true || state.overview?.mode === 'cloud'
    const kv = state.overview?.health?.kv
    if (durable && kv !== false) return ''
    return `<div class="admin-alert" role="alert">
      <strong>Admin saves are not sticking yet.</strong>
      <p>The live store is still in <code>${esc(state.overview?.mode || 'ephemeral')}</code> mode because Vercel KV is missing. Sign-in now stays stable, but product, homepage, price, and order edits can disappear after a refresh until you add <code>KV_REST_API_URL</code> and <code>KV_REST_API_TOKEN</code> (or Upstash Redis REST) in the Vercel project. Also add <code>BLOB_READ_WRITE_TOKEN</code> for durable picture uploads.</p>
      <p><a href="/platform.html" target="_blank" rel="noopener">Open platform status</a></p>
    </div>`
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

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = () => reject(new Error('Could not read that image.'))
      reader.readAsDataURL(file)
    })
  }

  const NAV = [
    { id: 'overview', label: 'Dashboard', group: 'Work' },
    { id: 'orders', label: 'Orders', group: 'Work' },
    { id: 'products', label: 'Products', group: 'Catalog' },
    { id: 'prices', label: 'Prices', group: 'Catalog' },
    { id: 'media', label: 'Pictures', group: 'Catalog' },
    { id: 'homepage', label: 'Homepage', group: 'Website' },
    { id: 'shipping', label: 'Shipping', group: 'Website' },
    { id: 'health', label: 'Settings', group: 'Website' },
  ]

  const PAGE = {
    overview: { title: 'Dashboard', kicker: 'Today at the facility' },
    orders: { title: 'Orders', kicker: 'Confirm, proof, and ship' },
    products: { title: 'Products', kicker: 'Names, pictures, and prices' },
    homepage: { title: 'Homepage', kicker: 'Hero and catalog copy' },
    media: { title: 'Pictures', kicker: 'Upload once, use anywhere' },
    prices: { title: 'Prices', kicker: 'Quantity price book' },
    shipping: { title: 'Shipping', kicker: 'Ground, faster, free threshold' },
    health: { title: 'Settings', kicker: 'Account and connections' },
  }

  function renderLogin() {
    root.innerHTML = `<section class="admin-login-screen">
      <aside class="admin-login-brand" aria-hidden="true">
        <div class="admin-login-mark">S</div>
        <h1>Run the whole print shop from one calm screen.</h1>
        <p>Orders, products, pictures, prices, and homepage — simple enough for every shift.</p>
      </aside>
      <div class="admin-login-panel">
        <div class="admin-login-card">
          <p class="kicker">Stevdan Prints</p>
          <h1>Welcome back</h1>
          <p class="lede">Sign in to manage the storefront like a normal shop admin.</p>
          <form id="admin-login-form">
            <label><span>Username</span><input name="username" autocomplete="username" required value="${esc(state.username)}"></label>
            <label><span>Password</span><input name="password" type="password" autocomplete="current-password" required minlength="8"></label>
            <button class="button" type="submit">Sign in</button>
          </form>
          <p class="note">Use the username and password saved in Vercel.</p>
          <p id="admin-note" class="admin-toast" role="status"></p>
        </div>
      </div>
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

  function navBadge(id) {
    const stats = state.overview?.stats || {}
    if (id === 'orders' && stats.openOrders) return `<small>${esc(stats.openOrders)}</small>`
    if (id === 'overview' && stats.proofQueue) return `<small>${esc(stats.proofQueue)} proof</small>`
    return ''
  }

  function sidebarNav(mobile = false) {
    if (mobile) {
      return `<nav class="admin-mobile-nav" aria-label="Admin sections">
        ${NAV.map(
          (item) =>
            `<button type="button" class="admin-nav-item${state.tab === item.id ? ' is-active' : ''}" data-tab="${item.id}">${esc(item.label)}${navBadge(item.id)}</button>`,
        ).join('')}
      </nav>`
    }
    const groups = [...new Set(NAV.map((item) => item.group))]
    return `<nav class="admin-nav" aria-label="Admin sections">
      ${groups
        .map((group) => {
          const items = NAV.filter((item) => item.group === group)
          return `<div class="admin-nav-group">
            <p class="admin-nav-label">${esc(group)}</p>
            ${items
              .map(
                (item) =>
                  `<button type="button" class="admin-nav-item${state.tab === item.id ? ' is-active' : ''}" data-tab="${item.id}"><span>${esc(item.label)}</span>${navBadge(item.id)}</button>`,
              )
              .join('')}
          </div>`
        })
        .join('')}
    </nav>`
  }

  function renderShell(body) {
    const page = PAGE[state.tab] || PAGE.overview
    root.innerHTML = `<div class="admin-shell">
      <aside class="admin-sidebar">
        <div class="admin-brand">
          <div class="admin-brand-mark" aria-hidden="true">S</div>
          <div>
            <strong>Stevdan Admin</strong>
            <span>${esc(state.username || 'admin')}</span>
          </div>
        </div>
        ${sidebarNav(false)}
        ${sidebarNav(true)}
        <div class="admin-sidebar-foot">
          <p>Need the public site?</p>
          <a class="button" href="/" target="_blank" rel="noopener">Open storefront</a>
          <button class="button" type="button" id="admin-logout">Sign out</button>
        </div>
      </aside>
      <div class="admin-main">
        <header class="admin-top">
          <div>
            <p class="kicker">${esc(page.kicker)}</p>
            <h1>${esc(page.title)}</h1>
          </div>
          <div class="actions">
            <button class="button ghost" type="button" id="admin-refresh">Refresh</button>
          </div>
        </header>
        <p id="admin-note" class="admin-toast${/warning:|kv is not connected|database \(kv\)/i.test(state.note) ? ' is-warn' : ''}" role="status">${esc(state.note)}</p>
        ${storeBanner()}
        <div class="admin-body">${body}</div>
      </div>
    </div>`
    root.querySelectorAll('[data-tab]').forEach((button) => {
      button.addEventListener('click', () => {
        state.tab = button.dataset.tab
        state.selected = null
        state.product = null
        loadTab()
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
      <article class="admin-stat-all"><span class="admin-stat-label">All orders</span><strong>${esc(stats.totalOrders || 0)}</strong><span class="admin-stat-hint">Lifetime</span></article>
      <article class="admin-stat-open"><span class="admin-stat-label">Open</span><strong>${esc(stats.openOrders || 0)}</strong><span class="admin-stat-hint">Need action</span></article>
      <article class="admin-stat-proof"><span class="admin-stat-label">Proof queue</span><strong>${esc(stats.proofQueue || 0)}</strong><span class="admin-stat-hint">Waiting review</span></article>
      <article class="admin-stat-ok"><span class="admin-stat-label">Confirmed</span><strong>${esc(stats.confirmed || 0)}</strong><span class="admin-stat-hint">Ready for press</span></article>
      <article class="admin-stat-warn"><span class="admin-stat-label">Canceled</span><strong>${esc(stats.canceled || 0)}</strong><span class="admin-stat-hint">Closed</span></article>
      <article class="admin-stat-money"><span class="admin-stat-label">Revenue</span><strong>${money(stats.revenue)}</strong><span class="admin-stat-hint">Non-canceled</span></article>
    </section>
    <section class="admin-grid">
      <div class="admin-panel">
        <div class="admin-panel-head">
          <div>
            <h2>Recent orders</h2>
            <p>Jump straight into the latest tickets.</p>
          </div>
          <button type="button" class="button ghost" data-tab="orders">View all</button>
        </div>
        ${orderTable(state.overview?.recent || [])}
      </div>
      <div class="admin-panel">
        <div class="admin-panel-head">
          <div>
            <h2>Do this next</h2>
            <p>Common store tasks in one tap.</p>
          </div>
        </div>
        <div class="admin-quick-grid">
          <button type="button" class="admin-quick" data-tab="orders"><strong>Manage orders</strong><span>Confirm, cancel, proof, tracking</span></button>
          <button type="button" class="admin-quick" data-tab="products"><strong>Edit a product</strong><span>Name, picture, price, show/hide</span></button>
          <button type="button" class="admin-quick" data-tab="homepage"><strong>Update homepage</strong><span>Hero text and cover image</span></button>
          <button type="button" class="admin-quick" data-tab="media"><strong>Upload pictures</strong><span>Add photos for products or hero</span></button>
        </div>
        <div class="admin-panel-head" style="margin-top:1.2rem">
          <div>
            <h2>Proof queue</h2>
            <p>Jobs waiting on artwork review.</p>
          </div>
        </div>
        ${orderTable(state.overview?.proofQueue || [])}
      </div>
    </section>`
  }

  function orderTable(orders) {
    if (!orders.length) return '<div class="admin-empty">No orders here yet. New checkouts will show up automatically.</div>'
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
              <td><button type="button" class="button ghost" data-open-order="${esc(order.id)}">Open</button></td>
            </tr>`,
          )
          .join('')}
      </tbody>
    </table></div>`
  }

  function ordersView() {
    if (state.selected) return orderDetail(state.selected)
    return `<section class="admin-panel">
      <div class="admin-toolbar">
        <form id="admin-order-filter" class="admin-filter">
          <label><span>Search</span><input name="q" value="${esc(state.q)}" placeholder="Order id, email, name, tracking"></label>
          <label><span>Filter</span><select name="filter">
            ${['all', 'open', 'proof', 'confirmed', 'canceled', 'shipped']
              .map((item) => `<option value="${item}"${state.filter === item ? ' selected' : ''}>${item}</option>`)
              .join('')}
          </select></label>
          <button class="button" type="submit">Find</button>
        </form>
      </div>
      ${orderTable(state.orders)}
    </section>`
  }

  function orderDetail(order) {
    return `<section class="admin-panel admin-detail">
      <div class="actions admin-actions">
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

  function productsView() {
    if (state.product) return productDetail(state.product)
    const products = state.cms?.products || []
    return `<section class="admin-panel">
      <div class="admin-panel-head">
        <div>
          <h2>Catalog</h2>
          <p>Edit any priced product. Changes go live on the next page load.</p>
        </div>
      </div>
      <div class="admin-table-wrap"><table class="admin-table">
        <thead><tr><th>Image</th><th>Product</th><th>Status</th><th>From</th><th></th></tr></thead>
        <tbody>
          ${products
            .map((product) => {
              const firstQty = Object.keys(product.base || {})[0]
              return `<tr>
                <td><img class="admin-thumb" src="${esc(product.imageUrl || '')}" alt=""></td>
                <td><strong>${esc(product.name)}</strong><br><small>${esc(product.slug)}</small><br><span>${esc(product.blurb || '')}</span></td>
                <td>${product.enabled === false ? '<span class="admin-badge admin-badge-canceled">hidden</span>' : '<span class="admin-badge admin-badge-confirmed">live</span>'}</td>
                <td>${firstQty ? money(product.base[firstQty]) : '—'}</td>
                <td><button type="button" class="button ghost" data-open-product="${esc(product.slug)}">Edit</button></td>
              </tr>`
            })
            .join('')}
        </tbody>
      </table></div>
    </section>`
  }

  function productGallery(product) {
    const cover = product.imageUrl || ''
    const urls = [...new Set([cover, ...(product.galleryUrls || [])].filter(Boolean))]
    if (!urls.length) return '<div class="admin-empty">No pictures yet. Upload one below.</div>'
    return `<div class="admin-gallery-grid">
      ${urls
        .map(
          (url) => `<article class="admin-gallery-card${url === cover ? ' is-cover' : ''}">
            <img src="${esc(url)}" alt="">
            <p>${url === cover ? '<strong>Cover</strong>' : '<strong>Gallery</strong>'}</p>
            <div class="admin-actions">
              ${
                url === cover
                  ? ''
                  : `<button type="button" class="button ghost" data-set-cover="${esc(url)}">Make cover</button>`
              }
              <button type="button" class="button ghost" data-remove-image="${esc(url)}">Remove</button>
            </div>
          </article>`,
        )
        .join('')}
    </div>`
  }

  function productDetail(product) {
    const qtyEntries = Object.entries(product.base || {})
    const qtyFields = qtyEntries
      .map(
        ([qty, price]) => `<div class="admin-qty-row">
          <label><span>Quantity</span><input name="qtyKey:${esc(qty)}" value="${esc(qty)}" inputmode="numeric"></label>
          <label><span>Price ($)</span><input name="qtyVal:${esc(qty)}" type="number" step="0.01" min="0" value="${esc(price)}"></label>
          <button type="button" class="button ghost" data-remove-qty="${esc(qty)}">Remove</button>
        </div>`,
      )
      .join('')
    return `<section class="admin-panel admin-detail">
      <div class="actions admin-actions">
        <button class="button ghost" type="button" id="back-products">Back to products</button>
        <a class="button ghost" href="/${esc(product.slug)}.html" target="_blank" rel="noopener">Open product page</a>
      </div>
      <div class="admin-product-hero">
        <img class="admin-product-image" src="${esc(product.imageUrl || '')}" alt="">
        <div>
          <h2>${esc(product.name)}</h2>
          <p class="note">${esc(product.slug)} · last update ${esc(product.updatedAt || 'never')}</p>
        </div>
      </div>

      <div class="admin-panel-head">
        <div>
          <h2>Pictures</h2>
          <p>Add or remove photos. Cover shows first on the product page and shop cards.</p>
        </div>
      </div>
      ${productGallery(product)}
      <form id="admin-product-gallery" class="checkout admin-edit">
        <label><span>Add pictures (JPG, PNG, or WebP)</span>
          <input name="files" type="file" accept="image/jpeg,image/png,image/webp" multiple required>
        </label>
        <label><span>Add as</span>
          <select name="assignMode">
            <option value="gallery">Extra gallery photos</option>
            <option value="cover">New cover photo</option>
          </select>
        </label>
        <button class="button" type="submit">Upload pictures</button>
      </form>

      <form id="admin-product-form" class="checkout admin-edit">
        <div class="admin-panel-head">
          <div>
            <h2>Details &amp; prices</h2>
            <p>Change the name, copy, and every quantity price.</p>
          </div>
        </div>
        <label><span>Show on site</span>
          <select name="enabled">
            <option value="true"${product.enabled !== false ? ' selected' : ''}>Live</option>
            <option value="false"${product.enabled === false ? ' selected' : ''}>Hidden</option>
          </select>
        </label>
        <label><span>Name</span><input name="name" required value="${esc(product.name || '')}"></label>
        <label><span>Page headline (H1)</span><input name="h1" value="${esc(product.h1 || '')}"></label>
        <label><span>Short blurb</span><textarea name="blurb" rows="2">${esc(product.blurb || '')}</textarea></label>
        <label><span>SEO description</span><textarea name="description" rows="3">${esc(product.description || '')}</textarea></label>
        <label><span>Page title</span><input name="title" value="${esc(product.title || '')}"></label>
        <label><span>Body copy (one paragraph per line)</span><textarea name="copyText" rows="6">${esc((product.copy || []).join('\n'))}</textarea></label>
        <input type="hidden" name="imageUrl" value="${esc(product.imageUrl || '')}">
        <div class="admin-panel-head">
          <div>
            <h3>Quantity prices</h3>
            <p>Edit, remove, or add quantity breaks. Saved prices update the live storefront.</p>
          </div>
        </div>
        <div id="admin-qty-list" class="admin-qty-list">${qtyFields}</div>
        <div class="admin-qty-add">
          <label><span>New quantity</span><input id="new-qty-key" inputmode="numeric" placeholder="2500"></label>
          <label><span>Price ($)</span><input id="new-qty-val" type="number" step="0.01" min="0" placeholder="120"></label>
          <button type="button" class="button ghost" id="add-qty-row">Add price</button>
        </div>
        <button class="button" type="submit">Save product</button>
      </form>
    </section>`
  }

  function homepageView() {
    const site = state.cms?.site || {}
    return `<section class="admin-panel">
      <div class="admin-panel-head">
        <div>
          <h2>Homepage content</h2>
          <p>Hero and catalog section update live after save.</p>
        </div>
      </div>
      <form id="admin-site-form" class="checkout admin-edit">
        <label><span>Brand lockup</span><textarea name="heroBrand" rows="2" placeholder="Stevdan&#10;Prints">${esc(site.heroBrand || '')}</textarea></label>
        <label><span>Hero headline</span><input name="heroHeadline" value="${esc(site.heroHeadline || '')}"></label>
        <label><span>Hero supporting line</span><textarea name="heroLede" rows="3">${esc(site.heroLede || '')}</textarea></label>
        <label><span>Hero image URL</span><input name="heroImage" value="${esc(site.heroImage || '')}"></label>
        <label><span>Primary button label</span><input name="heroCtaLabel" value="${esc(site.heroCtaLabel || '')}"></label>
        <label><span>Primary button link</span><input name="heroCtaHref" value="${esc(site.heroCtaHref || '')}"></label>
        <label><span>Secondary button label</span><input name="heroSecondaryLabel" value="${esc(site.heroSecondaryLabel || '')}"></label>
        <label><span>Secondary button link</span><input name="heroSecondaryHref" value="${esc(site.heroSecondaryHref || '')}"></label>
        <label><span>Catalog kicker</span><input name="catalogKicker" value="${esc(site.catalogKicker || '')}"></label>
        <label><span>Catalog heading</span><input name="catalogHeading" value="${esc(site.catalogHeading || '')}"></label>
        <label><span>Catalog lede</span><textarea name="catalogLede" rows="3">${esc(site.catalogLede || '')}</textarea></label>
        <button class="button" type="submit">Save homepage</button>
      </form>
      <h3>Upload new hero image</h3>
      <form id="admin-hero-image" class="checkout">
        <label><span>Upload image</span><input name="file" type="file" accept="image/jpeg,image/png,image/webp" required></label>
        <button class="button ghost" type="submit">Upload and set hero</button>
      </form>
      ${site.heroImage ? `<p><img class="admin-hero-preview" src="${esc(site.heroImage)}" alt="Current hero"></p>` : ''}
    </section>`
  }

  function mediaView() {
    const media = state.cms?.media || []
    const products = state.cms?.products || []
    return `<section class="admin-panel">
      <div class="admin-panel-head">
        <div>
          <h2>Media library</h2>
          <p>Upload once, then assign to a product cover or the homepage hero.</p>
        </div>
      </div>
      <form id="admin-media-upload" class="checkout admin-edit">
        <label><span>Image file</span><input name="file" type="file" accept="image/jpeg,image/png,image/webp" required></label>
        <label><span>Assign to</span>
          <select name="assign">
            <option value="">Library only</option>
            <option value="hero">Homepage hero</option>
            ${products
              .map(
                (product) =>
                  `<option value="cover:${esc(product.slug)}">${esc(product.name)} cover</option>
                   <option value="gallery:${esc(product.slug)}">${esc(product.name)} gallery</option>`,
              )
              .join('')}
          </select>
        </label>
        <button class="button" type="submit">Upload image</button>
      </form>
      <div class="admin-media-grid">
        ${
          media.length
            ? media
                .map(
                  (item) => `<article class="admin-media-card">
                    <img src="${esc(item.url)}" alt="${esc(item.alt || item.fileName || '')}">
                    <p><strong>${esc(item.fileName || item.id)}</strong><br><small>${esc(item.uploadedAt || '')}</small></p>
                    <p class="note" style="word-break:break-all">${esc(item.url)}</p>
                    <div class="admin-actions">
                      <button type="button" class="button ghost" data-copy-url="${esc(item.url)}">Copy URL</button>
                      <button type="button" class="button ghost" data-use-hero="${esc(item.url)}">Use as hero</button>
                    </div>
                  </article>`,
                )
                .join('')
            : '<p class="note">No uploaded media yet.</p>'
        }
      </div>
    </section>`
  }

  function pricesView() {
    const catalog = state.prices?.catalog || []
    const bases = state.prices?.bases || {}
    return `<section class="admin-panel">
      <div class="admin-panel-head">
        <div>
          <h2>Quantity prices</h2>
          <p>Quick price book. Product edit also saves these bases.</p>
        </div>
      </div>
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
    return `<section class="admin-panel">
      <div class="admin-panel-head">
        <div>
          <h2>Shipping rates</h2>
          <p>Shown at checkout on the live storefront.</p>
        </div>
      </div>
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
    return `<section class="admin-grid">
      <div class="admin-panel">
        <div class="admin-panel-head">
          <div>
            <h2>Connections</h2>
            <p>What the store needs to stay online.</p>
          </div>
        </div>
        <ul class="steps">
          <li><strong>Signed in</strong><span>${esc(state.overview?.adminName || state.username || 'admin')}</span></li>
          <li><strong>Store mode</strong><span>${esc(state.overview?.mode || 'unknown')}${state.overview?.durable ? ' · durable' : ' · not durable'}</span></li>
          <li><strong>Database (KV)</strong><span>${checks.kv ? 'connected' : 'missing — required for admin changes to stick'}</span></li>
          <li><strong>Pictures (Blob)</strong><span>${checks.blob ? 'connected' : 'missing — needed for durable product photos'}</span></li>
          <li><strong>Email</strong><span>${checks.email ? 'connected' : 'missing'}</span></li>
          <li><strong>Stripe</strong><span>${checks.stripe ? 'connected' : 'optional'}</span></li>
        </ul>
        ${
          checks.kv
            ? ''
            : `<div class="admin-alert" role="status">
                <strong>Fix admin saves in Vercel</strong>
                <p>Project Settings → Environment Variables → add <code>KV_REST_API_URL</code> + <code>KV_REST_API_TOKEN</code> from a Vercel KV / Upstash Redis store, then redeploy. Without those, every admin edit is temporary.</p>
              </div>`
        }
        <p><a class="button ghost" href="/platform.html">Public platform status</a></p>
      </div>
      <div class="admin-panel">
        <div class="admin-panel-head">
          <div>
            <h2>Change password</h2>
            <p>Keeps the admin login private.</p>
          </div>
        </div>
        <form id="admin-password-form" class="checkout">
          <label><span>Current password</span><input name="currentPassword" type="password" autocomplete="current-password" required minlength="8"></label>
          <label><span>New password</span><input name="nextPassword" type="password" autocomplete="new-password" required minlength="8"></label>
          <button class="button" type="submit">Update password</button>
        </form>
      </div>
    </section>`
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

  function bindCmsHandlers() {
    root.querySelectorAll('[data-open-product]').forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          setNote('Loading product…')
          const data = await api('product-cms', { slug: button.dataset.openProduct })
          state.product = data.product
          state.tab = 'products'
          setNote('')
          render()
        } catch (error) {
          setNote(error.message)
        }
      })
    })
    document.querySelector('#back-products')?.addEventListener('click', () => {
      state.product = null
      render()
    })
    document.querySelector('#admin-product-form')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      const base = {}
      for (const [key, value] of form.entries()) {
        if (!key.startsWith('qtyKey:')) continue
        const oldKey = key.slice('qtyKey:'.length)
        const qty = String(value || '').trim()
        const price = Number(form.get(`qtyVal:${oldKey}`))
        if (!qty || !Number.isFinite(price) || price < 0) continue
        base[qty] = price
      }
      try {
        setNote('Saving product…')
        const result = await api('save-product', {
          slug: state.product.slug,
          enabled: form.get('enabled') === 'true',
          name: form.get('name'),
          h1: form.get('h1'),
          blurb: form.get('blurb'),
          description: form.get('description'),
          title: form.get('title'),
          copyText: form.get('copyText'),
          imageUrl: form.get('imageUrl') || state.product.imageUrl,
          galleryUrls: state.product.galleryUrls || [],
          base,
        })
        state.product = result.product
        state.cms = await api('products-cms')
        setNote(result.reason || 'Product saved.')
        render()
      } catch (error) {
        setNote(error.message)
      }
    })
    document.querySelector('#add-qty-row')?.addEventListener('click', () => {
      const qty = String(document.querySelector('#new-qty-key')?.value || '').trim()
      const price = Number(document.querySelector('#new-qty-val')?.value)
      if (!qty || !Number.isFinite(price) || price < 0) {
        setNote('Enter a quantity and price to add.')
        return
      }
      state.product = {
        ...state.product,
        base: { ...(state.product.base || {}), [qty]: price },
      }
      setNote(`Added qty ${qty}. Click Save product to keep it.`)
      render()
    })
    root.querySelectorAll('[data-remove-qty]').forEach((button) => {
      button.addEventListener('click', () => {
        const next = { ...(state.product.base || {}) }
        delete next[button.dataset.removeQty]
        state.product = { ...state.product, base: next }
        setNote('Quantity removed. Click Save product to keep the change.')
        render()
      })
    })
    document.querySelector('#admin-product-gallery')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const form = event.currentTarget
      const files = [...(form.files?.files || [])]
      if (!files.length) return
      const assignMode = form.assignMode?.value || 'gallery'
      try {
        setNote(`Uploading ${files.length} picture${files.length > 1 ? 's' : ''}…`)
        let last = null
        for (const file of files.slice(0, 8)) {
          const dataUrl = await fileToDataUrl(file)
          last = await api('upload-media', {
            fileName: file.name,
            dataUrl,
            assignSlug: state.product.slug,
            assignMode,
          })
          if (last.product) state.product = last.product
        }
        state.product = (await api('product-cms', { slug: state.product.slug })).product
        state.cms = await api('products-cms')
        setNote(last?.reason || 'Pictures uploaded.')
        render()
      } catch (error) {
        setNote(error.message)
      }
    })
    root.querySelectorAll('[data-remove-image]').forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          setNote('Removing picture…')
          const result = await api('remove-product-image', {
            slug: state.product.slug,
            imageUrl: button.dataset.removeImage,
          })
          state.product = result.product
          state.cms = await api('products-cms')
          setNote(result.reason || 'Picture removed.')
          render()
        } catch (error) {
          setNote(error.message)
        }
      })
    })
    root.querySelectorAll('[data-set-cover]').forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          setNote('Updating cover…')
          const result = await api('set-product-cover', {
            slug: state.product.slug,
            imageUrl: button.dataset.setCover,
          })
          state.product = result.product
          state.cms = await api('products-cms')
          setNote(result.reason || 'Cover updated.')
          render()
        } catch (error) {
          setNote(error.message)
        }
      })
    })
    document.querySelector('#admin-site-form')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const data = Object.fromEntries(new FormData(event.currentTarget).entries())
      try {
        setNote('Saving homepage…')
        const result = await api('save-site', data)
        state.cms = { ...(state.cms || {}), site: result.site, products: state.cms?.products || [], media: state.cms?.media || [] }
        setNote(result.reason || 'Homepage saved.')
        render()
      } catch (error) {
        setNote(error.message)
      }
    })
    document.querySelector('#admin-hero-image')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const file = event.currentTarget.file?.files?.[0]
      if (!file) return
      try {
        setNote('Uploading hero…')
        const dataUrl = await fileToDataUrl(file)
        const result = await api('upload-media', { fileName: file.name, dataUrl, assignSite: 'hero' })
        state.cms = await api('products-cms')
        setNote(result.reason || 'Hero image updated.')
        render()
      } catch (error) {
        setNote(error.message)
      }
    })
    document.querySelector('#admin-media-upload')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      const file = form.get('file')
      if (!(file instanceof File) || !file.size) return
        const assign = String(form.get('assign') || '')
      try {
        setNote('Uploading…')
        const dataUrl = await fileToDataUrl(file)
        const payload = { fileName: file.name, dataUrl }
        if (assign === 'hero') payload.assignSite = 'hero'
        if (assign.startsWith('cover:')) {
          payload.assignSlug = assign.slice('cover:'.length)
          payload.assignMode = 'cover'
        }
        if (assign.startsWith('gallery:')) {
          payload.assignSlug = assign.slice('gallery:'.length)
          payload.assignMode = 'gallery'
        }
        if (assign.startsWith('product:')) {
          payload.assignSlug = assign.slice('product:'.length)
          payload.assignMode = 'cover'
        }
        const result = await api('upload-media', payload)
        state.cms = await api('products-cms')
        setNote(result.reason || 'Uploaded.')
        render()
      } catch (error) {
        setNote(error.message)
      }
    })
    root.querySelectorAll('[data-copy-url]').forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(button.dataset.copyUrl)
          setNote('Image URL copied.')
        } catch {
          setNote(button.dataset.copyUrl)
        }
      })
    })
    root.querySelectorAll('[data-use-hero]').forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          setNote('Updating hero…')
          await api('save-site', { heroImage: button.dataset.useHero })
          state.cms = await api('products-cms')
          setNote('Hero image updated.')
          render()
        } catch (error) {
          setNote(error.message)
        }
      })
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
      if (['products', 'homepage', 'media'].includes(state.tab) && (!state.cms || force)) {
        state.cms = await api('products-cms')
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
          : state.tab === 'products'
            ? productsView()
            : state.tab === 'homepage'
              ? homepageView()
              : state.tab === 'media'
                ? mediaView()
                : state.tab === 'prices'
                  ? pricesView()
                  : state.tab === 'shipping'
                    ? shippingView()
                    : healthView()
    renderShell(body)
    bindOrderHandlers()
    bindCmsHandlers()
    bindPriceHandlers()
    bindAccountHandlers()
  }

  if (state.token) loadTab()
  else renderLogin()
}
