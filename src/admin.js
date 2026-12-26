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
      <p>The live store is still in <code>${esc(state.overview?.mode || 'ephemeral')}</code> mode because no cloud database is connected. Sign-in now stays stable, but product, homepage, price, and order edits can disappear after a refresh until you add <code>REDIS_URL</code> (Redis Cloud) or <code>KV_REST_API_URL</code> + <code>KV_REST_API_TOKEN</code> in the Vercel project. Also add <code>BLOB_READ_WRITE_TOKEN</code> for durable picture uploads.</p>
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

  function loadBitmap(file) {
    if (window.createImageBitmap) return createImageBitmap(file)
    return new Promise((resolve, reject) => {
      const image = new Image()
      const url = URL.createObjectURL(file)
      image.onload = () => {
        URL.revokeObjectURL(url)
        resolve(image)
      }
      image.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Could not read that image.'))
      }
      image.src = url
    })
  }

  function canvasBlob(canvas, quality) {
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
  }

  async function prepareImage(file) {
    if (!(file instanceof File) || !file.size) throw new Error('Choose a picture to upload.')
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) throw new Error('Use a JPG, PNG, or WebP picture.')
    if (file.size > 40 * 1024 * 1024) throw new Error('That picture is over 40 MB. Export a smaller file and try again.')
    const bitmap = await loadBitmap(file)
    const width = bitmap.width || bitmap.naturalWidth
    const height = bitmap.height || bitmap.naturalHeight
    const longEdge = Math.max(width, height)
    const targetBytes = 2.6 * 1024 * 1024
    if (file.size <= targetBytes && longEdge <= 6000) {
      bitmap.close?.()
      return { dataUrl: await fileToDataUrl(file), width, height, fileName: file.name }
    }
    let edge = Math.min(longEdge, 5000)
    let quality = 0.9
    let blob = null
    let outW = width
    let outH = height
    for (let step = 0; step < 8; step += 1) {
      const scale = edge / longEdge
      outW = Math.max(1, Math.round(width * scale))
      outH = Math.max(1, Math.round(height * scale))
      const canvas = document.createElement('canvas')
      canvas.width = outW
      canvas.height = outH
      canvas.getContext('2d').drawImage(bitmap, 0, 0, outW, outH)
      blob = await canvasBlob(canvas, quality)
      if (blob && blob.size <= targetBytes) break
      if (quality > 0.72) quality -= 0.06
      else edge = Math.round(edge * 0.85)
    }
    bitmap.close?.()
    if (!blob || blob.size > 3.4 * 1024 * 1024) throw new Error('Could not prepare that picture for upload.')
    const prepared = new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
    return { dataUrl: await fileToDataUrl(prepared), width: outW, height: outH, fileName: prepared.name }
  }

  const ICONS = {
    overview:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    orders:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7h8M8 12h8M8 17h5"/><rect x="4" y="3" width="16" height="18" rx="3"/></svg>',
    products:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"/><path d="M12 12 4 7.5M12 12l8-4.5M12 12v9"/></svg>',
    prices:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.5c.6-1 1.5-1.5 2.5-1.5s2 .7 2 1.8c0 2.2-4 1.6-4 3.9 0 1.1.9 1.8 2 1.8s1.9-.5 2.5-1.5"/></svg>',
    media:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="11" r="2"/><path d="m21 15-4.5-4.5L8 19"/></svg>',
    work:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m7 15 3-3 2.5 2.5L16 11l4 4"/></svg>',
    homepage:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 11 8-7 8 7"/><path d="M6 10.5V19h12v-8.5"/></svg>',
    shipping:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v10H3z"/><path d="M14 10h4l3 3v4h-7"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="17.5" cy="18.5" r="1.5"/></svg>',
    health:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 3v2.2M12 18.8V21M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M3 12h2.2M18.8 12H21M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>',
    search:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16.5 16.5 4 4"/></svg>',
    sun: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>',
    logout:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 7V5a2 2 0 0 1 2-2h7v18h-7a2 2 0 0 1-2-2v-2"/><path d="M15 12H3m0 0 3-3m-3 3 3 3"/></svg>',
    refresh:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4.5 4.5L19 7"/></svg>',
  }

  const NAV = [
    { id: 'overview', label: 'Dashboard', group: 'Work' },
    { id: 'orders', label: 'Orders', group: 'Work' },
    { id: 'products', label: 'Products', group: 'Catalog' },
    { id: 'prices', label: 'Prices', group: 'Catalog' },
    { id: 'media', label: 'Pictures', group: 'Catalog' },
    { id: 'work', label: 'Work', group: 'Catalog' },
    { id: 'homepage', label: 'Homepage', group: 'Website' },
    { id: 'shipping', label: 'Shipping', group: 'Website' },
    { id: 'health', label: 'Settings', group: 'Website' },
  ]

  const PAGE = {
    overview: { title: 'Dashboard', kicker: 'Today at the facility' },
    orders: { title: 'Orders', kicker: 'Confirm, proof, and ship' },
    products: { title: 'Products', kicker: 'Add, edit, and remove catalog items' },
    work: { title: 'Work', kicker: 'Upload and edit shop examples' },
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
        <h1>Print work feels <em>better</em> from one calm board.</h1>
        <p>Orders, products, pictures, prices, and homepage — glass-clear for every shift.</p>
      </aside>
      <div class="admin-login-panel">
        <div class="admin-login-card glass-card">
          <p class="kicker">Stevdan Prints</p>
          <h1>Welcome back</h1>
          <p class="lede">Sign in to manage the storefront like a normal shop admin.</p>
          <form id="admin-login-form">
            <label><span>Username</span><input name="username" autocomplete="username" required value="${esc(state.username)}"></label>
            <label><span>Password</span><input name="password" type="password" autocomplete="current-password" required minlength="8"></label>
            <button class="button admin-btn-primary" type="submit">Sign in</button>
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
    if (id === 'orders' && stats.openOrders) return `<span class="admin-nav-dot" title="${esc(stats.openOrders)} open">${esc(stats.openOrders)}</span>`
    if (id === 'overview' && stats.proofQueue) return `<span class="admin-nav-dot" title="${esc(stats.proofQueue)} proof">${esc(stats.proofQueue)}</span>`
    return ''
  }

  function sidebarNav() {
    return `<nav class="admin-nav" aria-label="Admin sections">
      <div class="admin-nav-top">
        <button type="button" class="admin-nav-item admin-nav-logo" data-tab="overview" title="Stevdan Admin" aria-label="Stevdan Admin">
          <span class="admin-nav-mark">//</span>
        </button>
        ${NAV.map(
          (item) =>
            `<button type="button" class="admin-nav-item${state.tab === item.id ? ' is-active' : ''}" data-tab="${item.id}" title="${esc(item.label)}" aria-label="${esc(item.label)}" aria-current="${state.tab === item.id ? 'page' : 'false'}">
              <span class="admin-nav-icon">${ICONS[item.id] || ICONS.overview}</span>
              ${navBadge(item.id)}
              <span class="admin-nav-tip">${esc(item.label)}</span>
            </button>`,
        ).join('')}
      </div>
      <div class="admin-nav-bottom">
        <a class="admin-nav-item" href="/" target="_blank" rel="noopener" title="Open storefront" aria-label="Open storefront">
          <span class="admin-nav-icon">${ICONS.search}</span>
          <span class="admin-nav-tip">Storefront</span>
        </a>
        <button type="button" class="admin-nav-item" id="admin-refresh" title="Refresh" aria-label="Refresh">
          <span class="admin-nav-icon">${ICONS.refresh}</span>
          <span class="admin-nav-tip">Refresh</span>
        </button>
        <button type="button" class="admin-nav-item" id="admin-logout" title="Sign out" aria-label="Sign out">
          <span class="admin-nav-icon">${ICONS.logout}</span>
          <span class="admin-nav-tip">Sign out</span>
        </button>
      </div>
    </nav>`
  }

  function weekStrip() {
    const now = new Date()
    const start = new Date(now)
    start.setDate(now.getDate() - now.getDay())
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const month = now.toLocaleString('en-US', { month: 'long', year: 'numeric' })
    const cells = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(start)
      day.setDate(start.getDate() + i)
      const selected = day.toDateString() === now.toDateString()
      return `<button type="button" class="admin-cal-day${selected ? ' is-active' : ''}" tabindex="-1">
        <span>${days[i]}</span>
        <strong>${day.getDate()}</strong>
      </button>`
    }).join('')
    return `<div class="admin-cal glass-card">
      <div class="admin-cal-head">
        <h3>${esc(month)}</h3>
        <div class="admin-cal-arrows" aria-hidden="true"><span>‹</span><span>›</span></div>
      </div>
      <div class="admin-cal-week">${cells}</div>
    </div>`
  }

  function activityFeed(orders) {
    const items = (orders || []).slice(0, 4)
    if (!items.length) {
      return `<div class="admin-empty soft">No recent activity yet. Place a guest checkout (pickup + cash) and it will show here.</div>`
    }
    return `<ul class="admin-feed">
      ${items
        .map((order) => {
          const name = order.customer?.name || 'Customer'
          const status = badge(order)
          return `<li>
            <div class="admin-feed-avatar" aria-hidden="true">${esc(String(name).slice(0, 1).toUpperCase())}</div>
            <div class="admin-feed-copy">
              <strong>${esc(name)}</strong>
              <span>Order <code>${esc(order.id)}</code> · ${esc(status)}</span>
            </div>
            <button type="button" class="admin-mini-btn" data-open-order="${esc(order.id)}">Open</button>
          </li>`
        })
        .join('')}
    </ul>`
  }

  function recentJobCards(orders) {
    const items = (orders || []).slice(0, 3)
    if (!items.length) {
      return `<div class="admin-empty soft">No recent jobs yet. <a href="/business-cards.html" target="_blank" rel="noopener">Start a test order</a>.</div>`
    }
    const tones = ['mint', 'peach', 'sage']
    return `<div class="admin-job-rail">
      ${items
        .map((order, index) => {
          const title = order.items?.[0]?.name || order.customer?.name || 'Print job'
          return `<article class="admin-job-card tone-${tones[index % tones.length]}">
            <span class="admin-job-tag">${esc(badge(order))}</span>
            <div class="admin-job-art" aria-hidden="true"></div>
            <h4>${esc(title)}</h4>
            <p>${money(order.total)} · ${esc(order.placedAt || '').slice(0, 10)}</p>
            <button type="button" class="admin-mini-btn dark" data-open-order="${esc(order.id)}">Open</button>
          </article>`
        })
        .join('')}
    </div>`
  }

  function renderShell(body) {
    const page = PAGE[state.tab] || PAGE.overview
    const hideChrome = state.tab === 'overview'
    root.innerHTML = `<div class="admin-shell">
      <div class="admin-canvas">
        <aside class="admin-sidebar">
          ${sidebarNav()}
        </aside>
        <div class="admin-main">
          ${
            hideChrome
              ? ''
              : `<header class="admin-top">
                  <div>
                    <p class="kicker">${esc(page.kicker)}</p>
                    <h1>${esc(page.title)}</h1>
                  </div>
                  <div class="actions">
                    <span class="admin-user-chip">${esc(state.username || 'admin')}</span>
                    <button class="button ghost" type="button" data-refresh-inline id="admin-refresh-inline">${ICONS.refresh}<span>Refresh</span></button>
                  </div>
                </header>`
          }
          <p id="admin-note" class="admin-toast${/warning:|kv is not connected|database \(kv\)/i.test(state.note) ? ' is-warn' : ''}" role="status">${esc(state.note)}</p>
          ${storeBanner()}
          <div class="admin-body${hideChrome ? ' is-dashboard' : ''}">${body}</div>
        </div>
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
    const refresh = () => loadTab(true)
    document.querySelector('#admin-refresh')?.addEventListener('click', refresh)
    document.querySelector('#admin-refresh-inline')?.addEventListener('click', refresh)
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
    const total = Math.max(1, Number(stats.totalOrders || 0))
    const openPct = Math.round((Number(stats.openOrders || 0) / total) * 100)
    const proofPct = Math.round((Number(stats.proofQueue || 0) / total) * 100)
    const donePct = Math.max(0, 100 - openPct - proofPct)
    const confirmed = Number(stats.confirmed || 0)
    const open = Number(stats.openOrders || 0)
    const proof = Number(stats.proofQueue || 0)
    const recent = state.overview?.recent || []
    const proofQueue = state.overview?.proofQueue || []

    return `<section class="admin-dash">
      <div class="admin-dash-main">
        <article class="admin-hero-banner glass-card" data-reveal>
          <div class="admin-hero-copy">
            <h1>Print runs <em>better</em> together.</h1>
            <p>Confirm proofs, keep presses fed, and ship Hicksville jobs without leaving this board. Guest checkouts land here instantly.</p>
            <div class="admin-hero-actions">
              <button type="button" class="admin-btn-coral" data-tab="orders">${ICONS.plus}<span>Open orders</span></button>
              <a class="admin-mini-btn light" href="/business-cards.html" target="_blank" rel="noopener">Try a test checkout</a>
              <div class="admin-online">
                <span class="admin-avatar-stack" aria-hidden="true">
                  <i>S</i><i>P</i><i>H</i>
                </span>
                <span>${esc(state.username || 'admin')} on shift</span>
              </div>
            </div>
          </div>
          <div class="admin-hero-glow" aria-hidden="true"></div>
        </article>

        <div class="admin-mid-row">
          <article class="glass-card admin-members" data-reveal>
            <div class="admin-card-head">
              <h3>Floor focus</h3>
              <span class="admin-count-pill">${esc(open + proof)} live</span>
            </div>
            <ul class="admin-member-list">
              <li><span class="dot open"></span><div><strong>Open tickets</strong><small>Need confirm / ship</small></div><b>${esc(open)}</b></li>
              <li><span class="dot proof"></span><div><strong>Proof queue</strong><small>Waiting artwork review</small></div><b>${esc(proof)}</b></li>
              <li><span class="dot ok"></span><div><strong>Confirmed</strong><small>Ready for press</small></div><b>${esc(confirmed)}</b></li>
            </ul>
          </article>

          <article class="glass-card admin-data-card" data-reveal>
            <div class="admin-card-head">
              <h3>Throughput</h3>
              <span>All orders</span>
            </div>
            <p class="admin-big-metric">${esc(stats.totalOrders || 0)}<small> jobs</small></p>
            <div class="admin-seg-bar" role="img" aria-label="Order mix">
              <span style="width:${donePct}%" class="seg-a"></span>
              <span style="width:${Math.max(openPct, open ? 8 : 0)}%" class="seg-b"></span>
              <span style="width:${Math.max(proofPct, proof ? 8 : 0)}%" class="seg-c"></span>
            </div>
            <div class="admin-seg-legend">
              <span>Closed ${donePct}%</span>
              <span>Open ${openPct}%</span>
              <span>Proof ${proofPct}%</span>
            </div>
          </article>

          <article class="glass-card admin-impact-card" data-reveal>
            <div class="admin-card-head">
              <h3>Impact</h3>
            </div>
            <div class="admin-impact-visual">
              <div class="admin-impact-bars" aria-hidden="true">
                <i style="--h:42%"></i><i style="--h:58%"></i><i style="--h:35%"></i>
                <i class="is-hot" style="--h:78%"><span>+${esc(Math.min(99, confirmed || 12))}%</span></i>
                <i style="--h:48%"></i>
              </div>
              <p class="admin-big-metric money">${money(stats.revenue)}</p>
              <small>Non-canceled revenue</small>
            </div>
          </article>
        </div>

        <div class="admin-low-row">
          <article class="glass-card admin-stats-board" data-reveal>
            <div class="admin-card-head">
              <h3>Statistics</h3>
              <div class="admin-seg-toggle" role="group" aria-label="Range">
                <button type="button" class="is-active">Weekly</button>
                <button type="button">Monthly</button>
              </div>
            </div>
            <p class="admin-split-metric"><span>${esc(String(stats.totalOrders || 0).padStart(2, '0'))}</span><span>${esc(String(open).padStart(2, '0'))}</span></p>
            <p class="admin-split-label">Lifetime · open now</p>
            <div class="admin-progress-dots" aria-hidden="true"></div>
            <div class="admin-stat-tiles">
              <div>
                <strong>${esc(confirmed)}</strong>
                <span>Confirmed for press</span>
              </div>
              <div>
                <strong>${esc(proof)}</strong>
                <span>In proof review</span>
              </div>
            </div>
          </article>

          <article class="admin-toast-card" data-reveal>
            <p class="eyebrow">Next up</p>
            <h3>${proofQueue[0] ? 'Proof waiting' : 'Breakthrough shift'}</h3>
            <p>${proofQueue[0] ? `Review ${esc(proofQueue[0].id)} for ${esc(proofQueue[0].customer?.name || 'customer')}.` : 'Queue is clear — keep the storefront fresh.'}</p>
            <button type="button" class="admin-mini-btn light" data-tab="${proofQueue[0] ? 'orders' : 'homepage'}">${proofQueue[0] ? 'Review proof' : 'Edit homepage'}</button>
          </article>

          <article class="glass-card admin-upgrade-card" data-reveal>
            <span class="admin-pro-badge">Ops</span>
            <h3>Unleash the floor</h3>
            <ul>
              <li>${ICONS.check}<span>Manage orders & proofs</span></li>
              <li>${ICONS.check}<span>Edit products & prices</span></li>
              <li>${ICONS.check}<span>Swap homepage hero</span></li>
            </ul>
            <button type="button" class="admin-btn-mint" data-tab="products">Jump to catalog</button>
          </article>
        </div>

        <article class="glass-card admin-table-panel" data-reveal>
          <div class="admin-panel-head">
            <div>
              <h2>Recent orders</h2>
              <p>Jump straight into the latest tickets.</p>
            </div>
            <button type="button" class="button ghost" data-tab="orders">View all</button>
          </div>
          ${orderTable(recent)}
        </article>
      </div>

      <aside class="admin-dash-aside">
        ${weekStrip()}
        <section class="glass-card admin-aside-block" data-reveal>
          <div class="admin-card-head">
            <h3>Last jobs</h3>
            <button type="button" class="admin-text-link" data-tab="orders">See all</button>
          </div>
          ${recentJobCards(recent)}
        </section>
        <section class="glass-card admin-aside-block" data-reveal>
          <div class="admin-card-head">
            <h3>Activity</h3>
            <div class="admin-tabs-mini">
              <button type="button" class="is-active">Overview</button>
              <button type="button" data-tab="orders">Orders</button>
              <button type="button" data-tab="media">Media</button>
            </div>
          </div>
          ${activityFeed(recent)}
        </section>
      </aside>
    </section>`
  }

  function isPreviewSrc(value) {
    return typeof value === 'string' && (value.startsWith('data:image') || /^https?:\/\//i.test(value))
  }

  function itemArtworkSrc(item, order) {
    if (isPreviewSrc(item?.previewUrl)) return item.previewUrl
    if (isPreviewSrc(item?.preview)) return item.preview
    const files = Array.isArray(order?.files) ? order.files : []
    const match = files.find((file) => isPreviewSrc(file?.url) && /^image\//i.test(file?.contentType || 'image/jpeg'))
    return match?.url || ''
  }

  function artworkMarkup(order) {
    const files = (Array.isArray(order.files) ? order.files : []).filter((file) => isPreviewSrc(file?.url))
    const itemShots = (order.items || [])
      .map((item) => ({ item, src: itemArtworkSrc(item, { files: [] }) }))
      .filter((row) => row.src)
    const shots = [
      ...files.map((file) => ({
        src: file.url,
        label: file.fileName || 'Uploaded artwork',
        meta: `${file.mode || 'file'}${file.bytes ? ` · ${Math.round(file.bytes / 1024)} KB` : ''}`,
      })),
      ...itemShots.map(({ item, src }) => ({
        src,
        label: item.name || item.design || 'Line item artwork',
        meta: item.previewUrl ? 'item preview URL' : 'inline preview',
      })),
    ]
    const seen = new Set()
    const unique = shots.filter((shot) => {
      if (seen.has(shot.src)) return false
      seen.add(shot.src)
      return true
    })
    if (!unique.length) {
      const omitted = (order.items || []).some((item) => item.previewOmitted)
      return `<div class="admin-empty">${
        omitted
          ? 'Artwork preview was stripped from the order payload and no file URL is attached yet. Re-upload from the customer ticket or connect Blob storage.'
          : 'No artwork preview on this order yet.'
      }</div>`
    }
    return `<div class="admin-artwork-grid">${unique
      .map(
        (shot) => `<figure class="admin-artwork-card">
          <img src="${esc(shot.src)}" alt="${esc(shot.label)}">
          <figcaption><strong>${esc(shot.label)}</strong><span>${esc(shot.meta)}</span></figcaption>
        </figure>`,
      )
      .join('')}</div>`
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
      <h3>Artwork</h3>
      ${artworkMarkup(order)}
      <h3>Line items</h3>
      <ul class="steps">${(order.items || [])
        .map((item) => {
          const art = itemArtworkSrc(item, order)
          return `<li class="admin-order-item">
            ${art ? `<img class="admin-art-thumb" src="${esc(art)}" alt="Artwork for ${esc(item.name || item.design || 'item')}">` : ''}
            <div>
              <strong>${esc(item.name || item.design || 'Item')}</strong>
              <span>${esc(item.size || '')} · ${esc(item.stock || '')} · qty ${esc(item.qty || '')} · ${money(item.price)} · ${esc(item.proof || '')}</span>
              ${item.previewOmitted && !art ? '<span class="note">Preview was too large for the order record and no file URL is attached yet.</span>' : ''}
            </div>
          </li>`
        })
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
    const categories = state.cms?.categories || []
    return `<section class="admin-panel">
      <div class="admin-panel-head">
        <div>
          <h2>Catalog</h2>
          <p>Add a product, edit sizes and rates, or remove an item. Changes go live on the next page load.</p>
        </div>
      </div>
      <form id="admin-add-product" class="checkout admin-edit">
        <h3>Add product</h3>
        <label><span>Name</span><input name="name" required placeholder="Yard signs"></label>
        <label><span>Web address</span><input name="slug" placeholder="yard-signs"></label>
        <label><span>Category</span>
          <select name="family">${categories.map((item) => `<option value="${esc(item.id)}">${esc(item.label)}</option>`).join('')}</select>
        </label>
        <label><span>Starting quantity</span><input name="qty" value="100" inputmode="numeric"></label>
        <label><span>Starting price ($)</span><input name="price" type="number" step="0.01" min="0" required placeholder="45"></label>
        <label><span>Short blurb</span><input name="blurb" placeholder="What this product is"></label>
        <button class="button" type="submit">Add product</button>
      </form>
      <form id="admin-categories" class="checkout admin-edit">
        <h3>Categories</h3>
        <p class="note">Rename, add, or remove shop categories. Products keep their category id until you change it.</p>
        <div class="admin-qty-list">
          ${categories
            .map(
              (item, index) => `<div class="admin-qty-row">
                <label><span>Name</span><input name="catLabel:${index}" value="${esc(item.label)}"></label>
                <label><span>Id</span><input name="catId:${index}" value="${esc(item.id)}"></label>
                <button type="button" class="button ghost" data-remove-category="${index}">Remove</button>
              </div>`,
            )
            .join('')}
        </div>
        <div class="admin-qty-add">
          <label><span>New category</span><input id="new-category-label" placeholder="Apparel"></label>
          <button type="button" class="button ghost" id="add-category">Add category</button>
        </div>
        <button class="button" type="submit">Save categories</button>
      </form>
      <div class="admin-table-wrap"><table class="admin-table">
        <thead><tr><th>Image</th><th>Product</th><th>Category</th><th>Status</th><th>From</th><th></th></tr></thead>
        <tbody>
          ${products
            .map((product) => {
              const firstQty = Object.keys(product.base || {})[0]
              const category = categories.find((item) => item.id === product.family)
              return `<tr>
                <td><img class="admin-thumb" src="${esc(product.imageUrl || '')}" alt=""></td>
                <td><strong>${esc(product.name)}</strong><br><small>${esc(product.slug)}</small><br><span>${esc(product.blurb || '')}</span></td>
                <td>${esc(category?.label || product.family || '—')}</td>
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
    const categories = state.cms?.categories || []
    const sizeRows = (product.sizes || [])
      .map(
        (size) => `<div class="admin-option-row" data-size-row>
          <input type="hidden" data-size-id value="${esc(size.id || '')}">
          <label><span>Size</span><input data-size-label value="${esc(size.label || '')}"></label>
          <label><span>Price factor</span><input data-size-factor type="number" step="0.01" min="0.01" value="${esc(size.factor ?? 1)}"></label>
          <label><span>Note</span><input data-size-note value="${esc(size.note || '')}"></label>
          <button type="button" class="button ghost" data-remove-size="${(product.sizes || []).indexOf(size)}">Remove</button>
        </div>`,
      )
      .join('')
    const stockRows = (product.stocks || [])
      .map(
        (stock) => `<div class="admin-option-row" data-stock-row>
          <input type="hidden" data-stock-id value="${esc(stock.id || '')}">
          <label><span>Material</span><input data-stock-label value="${esc(stock.label || '')}"></label>
          <label><span>Price factor</span><input data-stock-factor type="number" step="0.01" min="0.01" value="${esc(stock.factor ?? 1)}"></label>
          <button type="button" class="button ghost" data-remove-stock="${(product.stocks || []).indexOf(stock)}">Remove</button>
        </div>`,
      )
      .join('')
    return `<section class="admin-panel admin-detail">
      <div class="actions admin-actions">
        <button class="button ghost" type="button" id="back-products">Back to products</button>
        <a class="button ghost" href="${esc(product.path || `/${product.slug}.html`)}" target="_blank" rel="noopener">Open product page</a>
        <button class="button ghost" type="button" id="delete-product">${product.custom ? 'Remove product' : 'Hide from shop'}</button>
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
          <p>Upload high-resolution JPG, PNG, or WebP photos up to 40 MB. Large pictures are kept sharp and prepared for the store. Cover shows first.</p>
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
        <label><span>Category</span>
          <select name="family">${categories
            .map(
              (item) =>
                `<option value="${esc(item.id)}"${item.id === product.family ? ' selected' : ''}>${esc(item.label)}</option>`,
            )
            .join('')}</select>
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
            <h3>Sizes</h3>
            <p>Add, edit, or remove sizes. The price factor multiplies the quantity price. 1 keeps the base rate.</p>
          </div>
        </div>
        <div id="admin-size-list" class="admin-qty-list">${sizeRows}</div>
        <div class="admin-qty-add">
          <label><span>New size</span><input id="new-size-label" placeholder="5 × 7 in"></label>
          <label><span>Factor</span><input id="new-size-factor" type="number" step="0.01" min="0.01" value="1"></label>
          <button type="button" class="button ghost" id="add-size-row">Add size</button>
        </div>
        <div class="admin-panel-head">
          <div>
            <h3>Materials and options</h3>
            <p>Add, edit, or remove paper and material choices. The factor changes the print price.</p>
          </div>
        </div>
        <div id="admin-stock-list" class="admin-qty-list">${stockRows}</div>
        <div class="admin-qty-add">
          <label><span>New material</span><input id="new-stock-label" placeholder="18 pt silk"></label>
          <label><span>Factor</span><input id="new-stock-factor" type="number" step="0.01" min="0.01" value="1"></label>
          <button type="button" class="button ghost" id="add-stock-row">Add material</button>
        </div>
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

  function workView() {
    const items = state.cms?.work || []
    return `<section class="admin-panel">
      <div class="admin-panel-head">
        <div>
          <h2>Work examples</h2>
          <p>Upload shop photos and edit the work shown on the cases page. These stay labeled as facility examples.</p>
        </div>
      </div>
      <form id="admin-work-add" class="checkout admin-edit">
        <label><span>Title</span><input name="title" required placeholder="Menu set"></label>
        <label><span>Short description</span><input name="text" placeholder="What the photos show"></label>
        <label><span>Photo</span><input name="file" type="file" accept="image/jpeg,image/png,image/webp" required></label>
        <button class="button" type="submit">Add work example</button>
      </form>
      <div class="admin-gallery-grid">
        ${
          items.length
            ? items
                .map(
                  (item, index) => `<article class="admin-gallery-card">
                    <img src="${esc(item.image || '')}" alt="">
                    <label><span>Title</span><input data-work-title="${index}" value="${esc(item.title || '')}"></label>
                    <label><span>Description</span><input data-work-text="${index}" value="${esc(item.text || '')}"></label>
                    <div class="admin-actions">
                      <button type="button" class="button ghost" data-save-work="${index}">Save</button>
                      <button type="button" class="button ghost" data-remove-work="${index}">Remove</button>
                    </div>
                  </article>`,
                )
                .join('')
            : '<div class="admin-empty">No work examples yet.</div>'
        }
      </div>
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
        <label><span>Image file (high-resolution JPG, PNG, or WebP, up to 40 MB)</span><input name="file" type="file" accept="image/jpeg,image/png,image/webp" required></label>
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
                      <button type="button" class="button ghost" data-remove-media="${esc(item.id)}">Remove</button>
                    </div>
                    ${item.width && item.height ? `<p class="note">${esc(item.width)} × ${esc(item.height)} px</p>` : ''}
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
    const rows = [
      ['Signed in', state.overview?.adminName || state.username || 'admin'],
      ['Store mode', `${state.overview?.mode || 'unknown'}${state.overview?.durable ? ' · durable' : ' · not durable'}`],
      ['Database (KV)', checks.kv ? 'connected' : 'missing — required for admin changes to stick'],
      ['Pictures (Blob)', checks.blob ? 'connected' : 'missing — needed for durable product photos'],
      ['Email', checks.email ? 'connected' : 'missing'],
      ['Stripe', checks.stripe ? 'connected' : 'optional'],
    ]
    return `<section class="admin-grid">
      <div class="admin-panel">
        <div class="admin-panel-head">
          <div>
            <h2>Connections</h2>
            <p>What the store needs to stay online.</p>
          </div>
        </div>
        <ul class="admin-conn-list">
          ${rows
            .map(
              ([label, value], index) =>
                `<li><span class="admin-conn-index">${String(index + 1).padStart(2, '0')}</span><div><strong>${esc(label)}</strong><span>${esc(value)}</span></div></li>`,
            )
            .join('')}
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

  function readSizeRows() {
    return [...document.querySelectorAll('[data-size-row]')].map((row) => ({
      id: row.querySelector('[data-size-id]')?.value || '',
      label: row.querySelector('[data-size-label]')?.value || '',
      factor: Number(row.querySelector('[data-size-factor]')?.value || 1),
      note: row.querySelector('[data-size-note]')?.value || '',
    }))
  }

  function readStockRows() {
    return [...document.querySelectorAll('[data-stock-row]')].map((row) => ({
      id: row.querySelector('[data-stock-id]')?.value || '',
      label: row.querySelector('[data-stock-label]')?.value || '',
      factor: Number(row.querySelector('[data-stock-factor]')?.value || 1),
    }))
  }

  function captureProductForm() {
    const form = document.querySelector('#admin-product-form')
    if (!form || !state.product) return
    const data = new FormData(form)
    const base = {}
    for (const [key, value] of data.entries()) {
      if (!key.startsWith('qtyKey:')) continue
      const oldKey = key.slice('qtyKey:'.length)
      const qty = String(value || '').trim()
      const price = Number(data.get(`qtyVal:${oldKey}`))
      if (!qty || !Number.isFinite(price) || price < 0) continue
      base[qty] = price
    }
    state.product = {
      ...state.product,
      enabled: data.get('enabled') !== 'false',
      name: data.get('name') || state.product.name,
      h1: data.get('h1') || state.product.h1,
      blurb: data.get('blurb') || state.product.blurb,
      description: data.get('description') || state.product.description,
      title: data.get('title') || state.product.title,
      copy: String(data.get('copyText') || '')
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean),
      family: data.get('family') || state.product.family,
      sizes: readSizeRows(),
      stocks: readStockRows(),
      base: Object.keys(base).length ? base : state.product.base,
    }
  }

  function bindCmsHandlers() {
    document.querySelector('#admin-add-product')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      try {
        setNote('Adding product…')
        const result = await api('create-product', {
          name: form.get('name'),
          slug: form.get('slug'),
          family: form.get('family'),
          qty: form.get('qty'),
          price: Number(form.get('price')),
          blurb: form.get('blurb'),
        })
        state.cms = await api('products-cms')
        state.product = result.product
        setNote(result.reason || 'Product added.')
        render()
      } catch (error) {
        setNote(error.message)
      }
    })
    document.querySelector('#add-category')?.addEventListener('click', () => {
      const label = String(document.querySelector('#new-category-label')?.value || '').trim()
      if (!label) {
        setNote('Enter a category name.')
        return
      }
      const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
      state.cms = {
        ...(state.cms || {}),
        categories: [...(state.cms?.categories || []), { id, label }],
      }
      setNote('Category added. Click Save categories to keep it.')
      render()
    })
    root.querySelectorAll('[data-remove-category]').forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.removeCategory)
        const categories = [...(state.cms?.categories || [])]
        categories.splice(index, 1)
        state.cms = { ...(state.cms || {}), categories }
        setNote('Category removed. Click Save categories to keep the change.')
        render()
      })
    })
    document.querySelector('#admin-categories')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      const categories = []
      for (const [key, value] of form.entries()) {
        if (!key.startsWith('catId:')) continue
        const index = key.slice('catId:'.length)
        categories.push({ id: String(value || ''), label: String(form.get(`catLabel:${index}`) || '') })
      }
      try {
        setNote('Saving categories…')
        const result = await api('save-categories', { categories })
        state.cms = await api('products-cms')
        setNote(result.reason || 'Categories saved.')
        render()
      } catch (error) {
        setNote(error.message)
      }
    })
    document.querySelector('#delete-product')?.addEventListener('click', async () => {
      if (!state.product) return
      try {
        setNote(state.product.custom ? 'Removing product…' : 'Hiding product…')
        const result = await api('delete-product', { slug: state.product.slug })
        state.cms = await api('products-cms')
        state.product = result.removed ? null : result.product
        setNote(result.reason || 'Product updated.')
        render()
      } catch (error) {
        setNote(error.message)
      }
    })
    document.querySelector('#add-size-row')?.addEventListener('click', () => {
      const label = String(document.querySelector('#new-size-label')?.value || '').trim()
      const factor = Number(document.querySelector('#new-size-factor')?.value || 1)
      if (!label) {
        setNote('Enter a size name.')
        return
      }
      state.product = {
        ...state.product,
        sizes: [...readSizeRows(), { id: '', label, factor, note: '' }],
        stocks: readStockRows(),
      }
      setNote('Size added. Click Save product to keep it.')
      render()
    })
    document.querySelector('#add-stock-row')?.addEventListener('click', () => {
      const label = String(document.querySelector('#new-stock-label')?.value || '').trim()
      const factor = Number(document.querySelector('#new-stock-factor')?.value || 1)
      if (!label) {
        setNote('Enter a material name.')
        return
      }
      state.product = {
        ...state.product,
        sizes: readSizeRows(),
        stocks: [...readStockRows(), { id: '', label, factor }],
      }
      setNote('Material added. Click Save product to keep it.')
      render()
    })
    root.querySelectorAll('[data-remove-size]').forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.removeSize)
        const next = readSizeRows().filter((_, rowIndex) => rowIndex !== index)
        if (next.length < 1) {
          setNote('Keep at least one size.')
          return
        }
        state.product = { ...state.product, sizes: next, stocks: readStockRows() }
        setNote('Size removed. Click Save product to keep the change.')
        render()
      })
    })
    root.querySelectorAll('[data-remove-stock]').forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.dataset.removeStock)
        const next = readStockRows().filter((_, rowIndex) => rowIndex !== index)
        if (next.length < 1) {
          setNote('Keep at least one material.')
          return
        }
        state.product = { ...state.product, sizes: readSizeRows(), stocks: next }
        setNote('Material removed. Click Save product to keep the change.')
        render()
      })
    })
    document.querySelector('#admin-work-add')?.addEventListener('submit', async (event) => {
      event.preventDefault()
      const form = event.currentTarget
      const file = form.file?.files?.[0]
      if (!file) return
      try {
        setNote('Uploading work photo…')
        const prepared = await prepareImage(file)
        const uploaded = await api('upload-media', {
          fileName: prepared.fileName,
          dataUrl: prepared.dataUrl,
          width: prepared.width,
          height: prepared.height,
        })
        const items = [
          ...(state.cms?.work || []),
          {
            id: '',
            title: form.title.value,
            text: form.text.value,
            label: 'Facility example',
            image: uploaded.media?.url || '',
            images: uploaded.media?.url ? [uploaded.media.url] : [],
          },
        ]
        const result = await api('save-work', { items })
        state.cms = await api('products-cms')
        state.cms.work = result.work || state.cms.work
        setNote(result.reason || 'Work example added.')
        render()
      } catch (error) {
        setNote(error.message)
      }
    })
    root.querySelectorAll('[data-save-work]').forEach((button) => {
      button.addEventListener('click', async () => {
        const index = Number(button.dataset.saveWork)
        const items = [...(state.cms?.work || [])]
        if (!items[index]) return
        items[index] = {
          ...items[index],
          title: document.querySelector(`[data-work-title="${index}"]`)?.value || items[index].title,
          text: document.querySelector(`[data-work-text="${index}"]`)?.value || items[index].text,
        }
        try {
          setNote('Saving work example…')
          const result = await api('save-work', { items })
          state.cms = await api('products-cms')
          setNote(result.reason || 'Work example saved.')
          render()
        } catch (error) {
          setNote(error.message)
        }
      })
    })
    root.querySelectorAll('[data-remove-work]').forEach((button) => {
      button.addEventListener('click', async () => {
        const index = Number(button.dataset.removeWork)
        const items = [...(state.cms?.work || [])]
        items.splice(index, 1)
        try {
          setNote('Removing work example…')
          const result = await api('save-work', { items })
          state.cms = await api('products-cms')
          setNote(result.reason || 'Work example removed.')
          render()
        } catch (error) {
          setNote(error.message)
        }
      })
    })
    root.querySelectorAll('[data-remove-media]').forEach((button) => {
      button.addEventListener('click', async () => {
        try {
          setNote('Removing picture…')
          const result = await api('remove-media', { id: button.dataset.removeMedia })
          state.cms = await api('products-cms')
          setNote(result.reason || 'Picture removed.')
          render()
        } catch (error) {
          setNote(error.message)
        }
      })
    })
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
          family: form.get('family'),
          sizes: readSizeRows(),
          stocks: readStockRows(),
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
        captureProductForm()
        for (const file of files.slice(0, 8)) {
          const prepared = await prepareImage(file)
          last = await api('upload-media', {
            fileName: prepared.fileName,
            dataUrl: prepared.dataUrl,
            width: prepared.width,
            height: prepared.height,
            assignSlug: state.product.slug,
            assignMode,
          })
          if (last.product) state.product = { ...state.product, ...last.product, sizes: state.product.sizes, stocks: state.product.stocks, base: state.product.base }
        }
        const fresh = (await api('product-cms', { slug: state.product.slug })).product
        state.product = { ...fresh, sizes: state.product.sizes, stocks: state.product.stocks, base: state.product.base, name: state.product.name, family: state.product.family }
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
          captureProductForm()
          const kept = state.product
          const result = await api('remove-product-image', {
            slug: state.product.slug,
            imageUrl: button.dataset.removeImage,
          })
          state.product = { ...result.product, sizes: kept.sizes, stocks: kept.stocks, base: kept.base, name: kept.name, family: kept.family }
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
          captureProductForm()
          const kept = state.product
          const result = await api('set-product-cover', {
            slug: state.product.slug,
            imageUrl: button.dataset.setCover,
          })
          state.product = { ...result.product, sizes: kept.sizes, stocks: kept.stocks, base: kept.base, name: kept.name, family: kept.family }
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
        const prepared = await prepareImage(file)
        const result = await api('upload-media', {
          fileName: prepared.fileName,
          dataUrl: prepared.dataUrl,
          width: prepared.width,
          height: prepared.height,
          assignSite: 'hero',
        })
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
        const prepared = await prepareImage(file)
        const payload = {
          fileName: prepared.fileName,
          dataUrl: prepared.dataUrl,
          width: prepared.width,
          height: prepared.height,
        }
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
      if (['products', 'homepage', 'media', 'work'].includes(state.tab) && (!state.cms || force)) {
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
                : state.tab === 'work'
                  ? workView()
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
