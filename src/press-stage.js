/** Interactive 3D print-desk lookbook for the homepage. */

export function initPressStage() {
  const stage = document.querySelector('[data-press-stage]')
  if (!stage) return

  const world = stage.querySelector('[data-press-world]')
  const desk = stage.querySelector('[data-press-desk]')
  const lookbook = document.querySelector('[data-press-lookbook]')
  if (lookbook && lookbook.parentElement !== document.body) document.body.appendChild(lookbook)
  const pieces = [...stage.querySelectorAll('[data-press-piece]')]
  pieces.forEach((piece, index) => piece.style.setProperty('--piece-i', String(index)))
  stage.classList.add('is-gallery')
  let active = 0
  let paused = false
  let feedTimer = 0
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const feedArt = stage.querySelector('[data-press-feed-art]')
  const feedSheet = () => {
    if (reduce) return
    const front = pieces[active]
    if (feedArt && front?.dataset.image) feedArt.src = front.dataset.image
    stage.classList.remove('is-feeding')
    void stage.offsetWidth
    stage.classList.add('is-feeding')
    window.clearTimeout(feedTimer)
    feedTimer = window.setTimeout(() => stage.classList.remove('is-feeding'), 1100)
  }
  const layoutGallery = () => {
    const count = pieces.length || 1
    pieces.forEach((piece, index) => {
      let slot = index - active
      if (slot > count / 2) slot -= count
      if (slot < -count / 2) slot += count
      piece.dataset.slot = String(slot)
      piece.style.zIndex = String(12 - Math.abs(slot))
      piece.setAttribute('aria-current', slot === 0 ? 'true' : 'false')
    })
  }
  layoutGallery()
  feedSheet()
  const mobile = window.matchMedia('(max-width: 979px)')
  const setDeskInView = () => {
    document.documentElement.classList.toggle('press-stage-inview', mobile.matches && stage.getBoundingClientRect().bottom > 80)
  }
  setDeskInView()
  window.addEventListener('scroll', setDeskInView, { passive: true })
  window.addEventListener('resize', setDeskInView)
  if ('IntersectionObserver' in window) {
    const deskWatch = new IntersectionObserver(setDeskInView, { threshold: [0, 0.15, 0.4] })
    deskWatch.observe(stage)
  }
  const shot = lookbook?.querySelector('[data-press-shot]')
  const title = lookbook?.querySelector('[data-press-title]')
  const blurb = lookbook?.querySelector('[data-press-blurb]')
  const price = lookbook?.querySelector('[data-press-price]')
  const cta = lookbook?.querySelector('[data-press-cta]')

  let frame = 0
  let open = false

  const setTilt = (clientX, clientY) => {
    if (reduce || !world || !desk) return
    const rect = stage.getBoundingClientRect()
    const x = (clientX - rect.left) / rect.width - 0.5
    const y = (clientY - rect.top) / rect.height - 0.5
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      stage.classList.add('is-live')
      stage.style.setProperty('--mx', x.toFixed(3))
      stage.style.setProperty('--my', y.toFixed(3))
      desk.style.setProperty('--tilt-x', `${(y * -10).toFixed(2)}deg`)
      desk.style.setProperty('--tilt-y', `${(x * 14).toFixed(2)}deg`)
      world.style.setProperty('--spot-x', `${((x + 0.5) * 100).toFixed(1)}%`)
      world.style.setProperty('--spot-y', `${((y + 0.5) * 100).toFixed(1)}%`)
    })
  }

  const resetTilt = () => {
    if (!desk || !world) return
    stage.style.setProperty('--mx', '0')
    stage.style.setProperty('--my', '0')
    desk.style.setProperty('--tilt-x', '0deg')
    desk.style.setProperty('--tilt-y', '0deg')
    world.style.setProperty('--spot-x', '58%')
    world.style.setProperty('--spot-y', '42%')
  }

  const closeLookbook = () => {
    if (!lookbook) return
    open = false
    stage.classList.remove('is-open')
    document.documentElement.classList.remove('lookbook-open')
    lookbook.hidden = true
    pieces.forEach((piece) => piece.classList.remove('is-active'))
  }

  const openLookbook = (piece) => {
    if (!lookbook || !piece) return
    open = true
    stage.classList.add('is-open')
    document.documentElement.classList.add('lookbook-open')
    lookbook.hidden = false
    pieces.forEach((item) => item.classList.toggle('is-active', item === piece))
    const name = piece.dataset.name || 'Print'
    if (shot) {
      shot.src = piece.dataset.image || ''
      shot.alt = `${name} printed by Stevdan Prints`
    }
    if (title) title.textContent = name
    if (blurb) blurb.textContent = piece.dataset.blurb || ''
    if (price) price.textContent = piece.dataset.price || ''
    if (cta) {
      cta.href = piece.dataset.href || '/shop.html'
      cta.textContent = `Start ${name.toLowerCase()}`
    }
    lookbook.querySelector('[data-press-close]')?.focus()
  }

  stage.addEventListener(
    'pointermove',
    (event) => setTilt(event.clientX, event.clientY),
    { passive: true },
  )
  stage.addEventListener('pointerleave', resetTilt)

  pieces.forEach((piece, index) => {
    piece.addEventListener('pointerenter', () => {
      piece.classList.add('is-hot')
      paused = true
      active = index
      layoutGallery()
      feedSheet()
    })
    piece.addEventListener('pointerleave', (event) => {
      piece.classList.remove('is-hot')
      if (event.relatedTarget && stage.contains(event.relatedTarget)) return
      paused = false
    })
    piece.addEventListener('focus', () => {
      paused = true
      active = index
      layoutGallery()
      feedSheet()
    })
    piece.addEventListener('blur', () => {
      paused = false
    })
    piece.addEventListener('click', () => openLookbook(piece))
  })
  if (!reduce && pieces.length > 1) {
    window.setInterval(() => {
      if (paused || open || document.hidden) return
      active = (active + 1) % pieces.length
      layoutGallery()
      feedSheet()
    }, 2600)
  }

  lookbook?.querySelector('[data-press-close]')?.addEventListener('click', closeLookbook)
  lookbook?.addEventListener('click', (event) => {
    if (event.target === lookbook) closeLookbook()
  })
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && open) closeLookbook()
  })
}
