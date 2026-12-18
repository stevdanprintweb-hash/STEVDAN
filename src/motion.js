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
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
}

function fillDesignBrief() {
  const form = document.querySelector('#design-form textarea[name="note"]')
  if (!form || form.value) return
  const brief = new URLSearchParams(window.location.search).get('brief')?.trim()
  if (!brief) return
  form.value = brief.slice(0, 400)
}

function briefHref(need) {
  if (!need) return '/design.html'
  const brief = `Artwork request: ${need}. Please have the Stevdan Prints desk create the artwork from my notes.`
  return `/design.html?brief=${encodeURIComponent(brief)}`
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

function mountZainab() {
  const desk = document.querySelector('[data-zainab]')
  if (!desk) return
  const figure = desk.querySelector('[data-zainab-figure]')
  const line = desk.querySelector('[data-zainab-line]')
  const status = desk.querySelector('[data-zainab-status]')
  const panelLine = document.querySelector('[data-zainab-panel-line]')
  const lines = [
    'Send the idea. The desk turns it into print-ready art.',
    'Need a logo placed, type set, or a file cleaned up? Start here.',
    'A person at the shop builds the artwork, then you get a proof.',
  ]
  const states = ['Artwork desk · Live', 'Reading the brief', 'Layout in progress', 'Ready for proof']
  const replies = {
    'Business cards': 'Business cards. Share the name, title, and quantity. The desk sets the type and sends a proof.',
    'Flyer or poster': 'A flyer or poster. Tell the desk the offer, date, and size. A person builds the layout.',
    'Banner or sign': 'A banner or sign. Give the size and the words that must be readable from a distance.',
    'Logo and layout': 'Logo and layout. Send what you have. The shop places it, cleans the file, and proofs it.',
  }
  let chosen = ''
  const speak = (text) => {
    if (line) line.textContent = text
    if (panelLine) panelLine.textContent = text
    desk.classList.remove('is-speaking')
    void desk.offsetWidth
    desk.classList.add('is-speaking')
  }
  const setNeed = (need) => {
    chosen = need
    desk.querySelectorAll('[data-zainab-need]').forEach((button) => {
      button.setAttribute('aria-pressed', button.getAttribute('data-zainab-need') === need ? 'true' : 'false')
    })
    document.querySelectorAll('[data-zainab-go]').forEach((link) => {
      link.setAttribute('href', briefHref(need))
    })
    if (status) status.textContent = need ? `${need} · Brief open` : 'Artwork desk · Live'
    speak(replies[need] || lines[0])
  }
  desk.querySelectorAll('[data-zainab-need]').forEach((button) => {
    button.addEventListener('click', () => setNeed(button.getAttribute('data-zainab-need') || ''))
  })

  if (!reduceMotion()) {
    let step = 0
    window.setInterval(() => {
      if (chosen) return
      step = (step + 1) % lines.length
      speak(lines[step])
      if (status) status.textContent = states[step % states.length]
    }, 3200)
  }

  const dock = document.querySelector('[data-zainab-dock]')
  const open = dock?.querySelector('[data-zainab-open]')
  const panel = dock?.querySelector('[data-zainab-panel]')
  if (dock && open && panel) {
    const closePanel = () => {
      panel.hidden = true
      open.setAttribute('aria-expanded', 'false')
    }
    open.addEventListener('click', () => {
      const next = panel.hidden
      panel.hidden = !next
      open.setAttribute('aria-expanded', next ? 'true' : 'false')
    })
    panel.querySelector('a[href="#zainab-desk"]')?.addEventListener('click', closePanel)
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closePanel()
    })
    const watch = new IntersectionObserver(
      ([entry]) => {
        dock.classList.toggle('is-away', entry.isIntersecting && entry.intersectionRatio > 0.35)
      },
      { threshold: [0.35] },
    )
    watch.observe(desk)
    const fabWatch = new IntersectionObserver(
      ([entry]) => {
        document.documentElement.classList.toggle('zainab-inview', entry.isIntersecting)
      },
      { threshold: 0.2 },
    )
    fabWatch.observe(desk)
    const stage = document.querySelector('[data-press-stage]')
    if (stage) {
      const heroWatch = new IntersectionObserver(
        ([entry]) => {
          dock.classList.toggle('is-hero', entry.isIntersecting && entry.intersectionRatio > 0.4)
        },
        { threshold: [0.4] },
      )
      heroWatch.observe(stage)
    }
  }

  if (reduceMotion() || !finePointer() || !figure) return
  desk.addEventListener(
    'pointermove',
    (event) => {
      const rect = figure.getBoundingClientRect()
      const x = (event.clientX - rect.left) / rect.width - 0.5
      const y = (event.clientY - rect.top) / rect.height - 0.5
      figure.style.setProperty('--tilt-x', `${(y * -8).toFixed(2)}deg`)
      figure.style.setProperty('--tilt-y', `${(x * 10).toFixed(2)}deg`)
      desk.style.setProperty('--look-x', `${(x * 18).toFixed(2)}px`)
      desk.style.setProperty('--look-y', `${(y * 12).toFixed(2)}px`)
    },
    { passive: true },
  )
  desk.addEventListener('pointerleave', () => {
    figure.style.setProperty('--tilt-x', '0deg')
    figure.style.setProperty('--tilt-y', '0deg')
    desk.style.setProperty('--look-x', '0px')
    desk.style.setProperty('--look-y', '0px')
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
  fillDesignBrief()
  if (reduce) {
    mountZainab()
    return
  }
  mountCursor()
  mountParallax()
  mountStageLight()
  mountMagnets()
  mountHomeMotion()
  mountPressClock()
  mountZainab()
  mountStageScroll()
}
