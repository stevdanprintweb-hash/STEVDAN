import { products } from './data/catalog.js'
import { digitalCatalog } from './data/digital.js'

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const finePointer = () => window.matchMedia('(pointer: fine)').matches

function liveProductCount() {
  const live = products.filter((item) => item.base).length
  const digital = digitalCatalog.flatMap((group) => group.items || []).length
  return live + digital
}

function cardStartPrice() {
  const cards = products.find((item) => item.slug === 'business-cards')
  const qty = cards ? Object.keys(cards.base || {})[0] : null
  const price = qty ? Number(cards.base[qty]) : 21
  return Number.isFinite(price) ? Math.round(price) : 21
}

function mountTip() {
  if (reduceMotion() || !finePointer()) return
  const tip = document.createElement('div')
  tip.className = 'archive-tip'
  tip.setAttribute('aria-hidden', 'true')
  document.body.appendChild(tip)
  let frame = 0
  const setTip = (event, text) => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      tip.textContent = text
      tip.style.transform = `translate3d(${event.clientX + 14}px, ${event.clientY + 16}px, 0)`
      tip.classList.add('is-on')
    })
  }
  document.addEventListener(
    'pointermove',
    (event) => {
      const host = event.target.closest?.(
        '.catalog-row, .pick-row, [data-press-piece], .press-stage-world, .catalog-preview, .photo-set',
      )
      if (!host || document.documentElement.classList.contains('lookbook-open')) {
        tip.classList.remove('is-on')
        return
      }
      let text = 'Click to open the order'
      if (host.matches('.pick-row')) text = host.querySelector('.pick-note') ? 'Click to read the note' : 'Click to select'
      else if (host.matches('[data-press-piece], .press-stage-world, .catalog-preview, .photo-set')) text = 'Drag to rotate'
      setTip(event, text)
    },
    { passive: true },
  )
  document.addEventListener('pointerleave', () => tip.classList.remove('is-on'))
}

function mountBlurReveal() {
  if (reduceMotion()) return
  const nodes = [
    ...document.querySelectorAll(
      'h1, h2, .brand-lockup, .product-index-head, .page-stage h1, .catalog-row strong, .pick-row strong, .pick-kicker, .catalog-preview strong',
    ),
  ]
  nodes.forEach((node) => node.classList.add('reveal-blur'))
  if (!('IntersectionObserver' in window)) {
    nodes.forEach((node) => node.classList.add('is-sharp'))
    return
  }
  const watch = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-sharp')
        watch.unobserve(entry.target)
      })
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
  )
  nodes.forEach((node) => {
    const rect = node.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.95 && rect.bottom > 0) node.classList.add('is-sharp')
    else watch.observe(node)
  })
}

function mountCountUp() {
  if (!document.body.classList.contains('is-home')) return
  const stage = document.querySelector('[data-press-stage]')
  if (!stage || document.querySelector('.archive-stats')) return
  const stats = document.createElement('section')
  stats.className = 'archive-stats wrap'
  stats.innerHTML = `<div><span>Starting card price</span><strong data-count="${cardStartPrice()}" data-prefix="$">$0</strong></div>
    <div><span>Live products</span><strong data-count="${liveProductCount()}">0</strong></div>
    <div><span>Standard ship days</span><strong data-count="3">0</strong></div>
    <div><span>Free ship at</span><strong data-count="75" data-prefix="$">$0</strong></div>`
  const catalog = document.querySelector('.product-index')
  if (catalog) catalog.insertAdjacentElement('beforebegin', stats)
  else stage.insertAdjacentElement('afterend', stats)
  const paint = (el, value) => {
    const prefix = el.dataset.prefix || ''
    el.textContent = `${prefix}${Math.round(value)}`
  }
  const run = (el) => {
    const target = Number(el.dataset.count || 0)
    if (reduceMotion()) {
      paint(el, target)
      return
    }
    const start = performance.now()
    const tick = (now) => {
      const t = Math.min(1, (now - start) / 1100)
      const eased = 1 - (1 - t) ** 3
      paint(el, target * eased)
      if (t < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }
  const nodes = [...stats.querySelectorAll('[data-count]')]
  if (!('IntersectionObserver' in window) || reduceMotion()) {
    nodes.forEach(run)
    return
  }
  const watch = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        run(entry.target)
        watch.unobserve(entry.target)
      })
    },
    { threshold: 0.2 },
  )
  nodes.forEach((node) => {
    const rect = node.getBoundingClientRect()
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) run(node)
    else watch.observe(node)
  })
}

function mountDragRotate(target, host = target, options = {}) {
  if (!target || reduceMotion()) return
  const idle = options.idle !== false
  let dragging = false
  let lastX = 0
  let lastY = 0
  let rotX = 10
  let rotY = -16
  let idleOn = idle
  const apply = () => {
    target.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`
  }
  apply()
  if (idle) {
    const spin = (now) => {
      if (!idleOn || dragging) {
        requestAnimationFrame(spin)
        return
      }
      rotY = -16 + Math.sin(now / 1800) * 10
      rotX = 8 + Math.cos(now / 2400) * 4
      apply()
      requestAnimationFrame(spin)
    }
    requestAnimationFrame(spin)
  }
  host.addEventListener('pointerdown', (event) => {
    if (event.target.closest('a, button, .photo-thumbs')) return
    dragging = true
    idleOn = false
    lastX = event.clientX
    lastY = event.clientY
    host.setPointerCapture?.(event.pointerId)
  })
  host.addEventListener('pointermove', (event) => {
    if (dragging) {
      rotY += (event.clientX - lastX) * 0.42
      rotX -= (event.clientY - lastY) * 0.28
      rotX = Math.max(-34, Math.min(34, rotX))
      lastX = event.clientX
      lastY = event.clientY
      apply()
      return
    }
    if (!finePointer()) return
    idleOn = false
    const rect = host.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width - 0.5
    const y = (event.clientY - rect.top) / rect.height - 0.5
    rotY = x * 28
    rotX = -y * 18
    apply()
  })
  const stop = () => {
    dragging = false
  }
  host.addEventListener('pointerup', stop)
  host.addEventListener('pointercancel', stop)
  host.addEventListener('pointerleave', () => {
    dragging = false
    idleOn = idle
    if (idle) return
    rotX = 10
    rotY = -16
    apply()
  })
}

function mountHeroMotion() {
  const photo = document.querySelector('.photo-main')
  if (photo) {
    photo.closest('.photo-set')?.classList.add('is-rotatable')
    mountDragRotate(photo, photo.closest('.photo-set') || photo)
  }
  const preview = document.querySelector('.catalog-preview img')
  if (preview) {
    preview.closest('.catalog-preview')?.classList.add('is-rotatable')
    mountDragRotate(preview, preview.closest('.catalog-preview') || preview, { idle: false })
  }

  const stage = document.querySelector('[data-press-stage]')
  const world = stage?.querySelector('[data-press-world]')
  const desk = stage?.querySelector('[data-press-desk]')
  if (stage && world && !reduceMotion()) {
    let dragging = false
    let moved = false
    let lastX = 0
    let dragY = 0
    stage.addEventListener('pointerdown', (event) => {
      if (event.target.closest('a.home-path, .press-lookbook')) return
      dragging = true
      moved = false
      lastX = event.clientX
      stage.classList.add('is-dragging')
    })
    window.addEventListener('pointermove', (event) => {
      if (!dragging) return
      const dx = event.clientX - lastX
      if (Math.abs(dx) > 3) moved = true
      dragY += dx * 0.22
      lastX = event.clientX
      world.style.setProperty('--drag-y', `${dragY.toFixed(2)}deg`)
      desk?.style.setProperty('--drag-y', `${dragY.toFixed(2)}deg`)
    })
    window.addEventListener('pointerup', () => {
      dragging = false
      stage.classList.remove('is-dragging')
    })
    stage.addEventListener(
      'click',
      (event) => {
        if (!moved) return
        event.preventDefault()
        event.stopPropagation()
        moved = false
      },
      true,
    )
    const onScroll = () => {
      const rect = stage.getBoundingClientRect()
      const span = Math.max(rect.height, 1)
      const recede = Math.min(1, Math.max(0, -rect.top / span))
      stage.style.setProperty('--hero-recede', recede.toFixed(3))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
  }

  const pageStage = document.querySelector('.page-stage')
  if (pageStage && !reduceMotion()) {
    const onScroll = () => {
      const rect = pageStage.getBoundingClientRect()
      const span = Math.max(rect.height, 1)
      const recede = Math.min(1, Math.max(0, -rect.top / span))
      pageStage.style.setProperty('--hero-recede', recede.toFixed(3))
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
  }

  const cueHost = stage || pageStage
  if (cueHost && !document.querySelector('.archive-scroll-cue')) {
    const cue = document.createElement('p')
    cue.className = 'archive-scroll-cue'
    cue.textContent = document.body.classList.contains('is-home') ? 'Scroll for products ↓' : 'Scroll for more ↓'
    cueHost.appendChild(cue)
  }
}

function mountProductWave() {
  if (!document.body.classList.contains('is-home') || document.querySelector('.product-wave')) return
  const after = document.querySelector('.archive-stats') || document.querySelector('[data-press-stage]')
  if (!after) return
  const images = [
    ['/images/digital/business-cards.webp', 'Business cards', '/business-cards.html'],
    ['/images/digital/postcards.webp', 'Postcards', '/postcards.html'],
    ['/images/digital/flyers.webp', 'Flyers', '/flyers.html'],
    ['/images/digital/sticker-diecut.webp', 'Stickers', '/stickers.html'],
    ['/images/digital/banners.webp', 'Banners', '/banners.html'],
    ['/images/digital/brochures.webp', 'Brochures', '/digital/brochures.html'],
    ['/images/digital/letterheads.webp', 'Stationery', '/stationery.html'],
  ]
  const wave = document.createElement('section')
  wave.className = 'product-wave'
  wave.setAttribute('aria-label', 'Print samples in motion')
  wave.innerHTML = `<div class="product-wave-pin">
      <p class="pick-kicker">(Samples)</p>
      <div class="product-wave-track">${images
        .map(
          ([src, name, href], index) => `<a class="product-wave-card" href="${href}" style="--i:${index}">
            <img src="${src}" alt="${name}">
            <span>${name}</span>
          </a>`,
        )
        .join('')}</div>
    </div>`
  after.insertAdjacentElement('afterend', wave)
  if (reduceMotion()) return
  const pin = wave.querySelector('.product-wave-pin')
  const track = wave.querySelector('.product-wave-track')
  const cards = [...wave.querySelectorAll('.product-wave-card')]
  const onScroll = () => {
    const rect = wave.getBoundingClientRect()
    const view = window.innerHeight || 1
    const travel = Math.max(wave.offsetHeight - view, 1)
    const progress = Math.min(1, Math.max(0, -rect.top / travel))
    const shift = progress * Math.max(track.scrollWidth - window.innerWidth + 80, 0)
    track.style.transform = `translate3d(${(-shift).toFixed(1)}px, 0, 0)`
    pin.style.setProperty('--wave', progress.toFixed(3))
    cards.forEach((card) => {
      const box = card.getBoundingClientRect()
      const mid = box.left + box.width / 2
      const dist = (mid - window.innerWidth / 2) / window.innerWidth
      card.style.setProperty('--away', Math.min(1, Math.abs(dist) * 1.6).toFixed(3))
      card.style.setProperty('--turn', `${(dist * 28).toFixed(2)}deg`)
    })
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll)
  onScroll()
}

function mountFooterMark() {
  const foot = document.querySelector('.foot')
  if (!foot || foot.querySelector('.archive-foot-mark')) return
  const mark = document.createElement('p')
  mark.className = 'archive-foot-mark'
  mark.textContent = 'STEVDAN'
  foot.appendChild(mark)
  if (reduceMotion() || !('IntersectionObserver' in window)) {
    mark.classList.add('is-in')
    return
  }
  const watch = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) mark.classList.add('is-in')
      })
    },
    { threshold: 0.15 },
  )
  watch.observe(mark)
}

export function initArchiveMotion() {
  if (document.body.classList.contains('admin-page') || document.body.classList.contains('ops-page')) return
  document.body.classList.add('has-archive-motion')
  mountTip()
  mountBlurReveal()
  mountCountUp()
  mountHeroMotion()
  mountProductWave()
  mountFooterMark()
}
