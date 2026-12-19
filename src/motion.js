/** Sitewide motion and page staging for the storefront. */

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = () => window.matchMedia('(pointer: fine)').matches

function dressPage() {
  const main = document.querySelector('#main')
  if (!main || document.body.classList.contains('tech-shell')) return
  if (document.body.classList.contains('admin-page') || document.body.classList.contains('ops-page')) return
  document.body.classList.add('tech-shell')
  if (main.querySelector('[data-press-stage]')) {
    document.body.classList.add('is-home')
    return
  }
  if (main.querySelector('.login-stage')) {
    document.body.classList.add('is-account')
    return
  }
  if (main.querySelector('.order-success-page, [data-order-success]')) return

  const host = main.querySelector(':scope > article, :scope > section.wrap, :scope > .wrap')
  const crumbs = main.querySelector(':scope > .crumbs')
  const kicker = host?.querySelector(':scope > .kicker')
  const h1 = host?.querySelector(':scope > h1') || main.querySelector('h1')
  if (!h1) return

  const stage = document.createElement('section')
  stage.className = 'page-stage'
  const inner = document.createElement('div')
  inner.className = 'page-stage-inner wrap'
  stage.appendChild(inner)

  if (crumbs) inner.appendChild(crumbs)
  if (kicker) inner.appendChild(kicker)
  inner.appendChild(h1)

  const lede = host?.querySelector(':scope > .lede')
  const storefront = host?.querySelector(':scope > .storefront-hero')
  const trust = host?.querySelector(':scope > .product-trust')
  const actions = host?.querySelector(':scope > .actions')
  if (storefront) inner.appendChild(storefront)
  else if (lede && lede.parentElement === host) inner.appendChild(lede)
  if (actions && actions.parentElement === host) inner.appendChild(actions)
  if (trust) inner.appendChild(trust)

  main.insertBefore(stage, main.firstChild)
  document.body.classList.add('is-staged')
}

function mountCursor() {
  if (reduceMotion() || !finePointer()) return
  const glow = document.createElement('div')
  glow.className = 'cursor-glow'
  glow.setAttribute('aria-hidden', 'true')
  document.body.appendChild(glow)
  let frame = 0
  window.addEventListener(
    'pointermove',
    (event) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        glow.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`
        glow.classList.add('is-on')
      })
    },
    { passive: true },
  )
  document.addEventListener('pointerleave', () => glow.classList.remove('is-on'))
}

function mountParallax() {
  if (reduceMotion() || !finePointer()) return
  const photo = document.querySelector('.photo-main')
  if (photo) {
    const set = photo.closest('.photo-set') || photo.parentElement
    set?.addEventListener(
      'pointermove',
      (event) => {
        const rect = set.getBoundingClientRect()
        const x = (event.clientX - rect.left) / rect.width - 0.5
        const y = (event.clientY - rect.top) / rect.height - 0.5
        photo.style.transform = `scale(1.06) translate3d(${(x * -18).toFixed(2)}px, ${(y * -14).toFixed(2)}px, 0)`
      },
      { passive: true },
    )
    set?.addEventListener('pointerleave', () => {
      photo.style.transform = ''
    })
  }

  document.querySelectorAll('.store-card .shot img, .shop-card img, .edu-card img, .kit-card img').forEach((img) => {
    const card = img.closest('a, article, .store-card, .shop-card, .edu-card, .kit-card')
    if (!card) return
    card.addEventListener(
      'pointermove',
      (event) => {
        const rect = card.getBoundingClientRect()
        const x = (event.clientX - rect.left) / rect.width - 0.5
        const y = (event.clientY - rect.top) / rect.height - 0.5
        img.style.transform = `scale(1.08) translate3d(${(x * -14).toFixed(2)}px, ${(y * -10).toFixed(2)}px, 0)`
      },
      { passive: true },
    )
    card.addEventListener('pointerleave', () => {
      img.style.transform = ''
    })
  })
}

function mountStageLight() {
  if (reduceMotion() || !finePointer()) return
  document.querySelectorAll('.page-stage, [data-press-stage]').forEach((stage) => {
    stage.addEventListener(
      'pointermove',
      (event) => {
        const rect = stage.getBoundingClientRect()
        const x = ((event.clientX - rect.left) / rect.width) * 100
        const y = ((event.clientY - rect.top) / rect.height) * 100
        stage.style.setProperty('--spot-x', `${x.toFixed(2)}%`)
        stage.style.setProperty('--spot-y', `${y.toFixed(2)}%`)
      },
      { passive: true },
    )
  })
}

function mountMagnets() {
  if (reduceMotion() || !finePointer()) return
  document.querySelectorAll('.page-stage .button, #add-to-order, .order-panel .button.buy').forEach((el) => {
    if (!el.hasAttribute('data-magnetic')) el.setAttribute('data-magnetic', '')
  })
}

function mountHomeMotion() {
  const stage = document.querySelector('[data-press-stage]')
  if (!stage || reduceMotion()) return
  stage.classList.add('is-entered')
  const onScroll = () => {
    const rect = stage.getBoundingClientRect()
    const span = Math.max(rect.height, 1)
    const recede = Math.min(1, Math.max(0, -rect.top / span))
    stage.style.setProperty('--recede', recede.toFixed(3))
    stage.style.setProperty('--hero-scroll', recede.toFixed(3))
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
}

function mountPressClock() {
  const clock = document.querySelector('[data-press-clock]')
  if (!clock || reduceMotion()) return
  const tick = () => {
    const now = new Date()
    clock.textContent = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: 'America/New_York',
    })
  }
  tick()
  window.setInterval(tick, 1000)
}

function mountHomeSheen() {
  if (reduceMotion() || !finePointer() || !document.body.classList.contains('is-home')) return
  document.querySelectorAll('.home-path, .home-catalog .shop-card, .home-flow-steps li, .kit-card').forEach((card) => {
    card.addEventListener(
      'pointermove',
      (event) => {
        const rect = card.getBoundingClientRect()
        card.style.setProperty('--sheen-x', `${(((event.clientX - rect.left) / rect.width) * 100).toFixed(1)}%`)
        card.style.setProperty('--sheen-y', `${(((event.clientY - rect.top) / rect.height) * 100).toFixed(1)}%`)
      },
      { passive: true },
    )
  })
}

function mountStageScroll() {
  const stage = document.querySelector('.page-stage')
  if (!stage || reduceMotion()) return
  const onScroll = () => {
    const rect = stage.getBoundingClientRect()
    const span = Math.max(rect.height, 1)
    const shift = Math.min(1, Math.max(0, -rect.top / span))
    stage.style.setProperty('--stage-shift', shift.toFixed(3))
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
}

export function initSiteMotion() {
  if (document.body.classList.contains('admin-page') || document.body.classList.contains('ops-page')) return
  const reduce = reduceMotion()
  document.documentElement.classList.toggle('has-motion', !reduce)
  dressPage()
  document.body.classList.add('page-ready')
  if (reduce) return
  mountCursor()
  mountParallax()
  mountStageLight()
  mountMagnets()
  mountHomeMotion()
  mountPressClock()
  mountHomeSheen()
  mountStageScroll()
}
