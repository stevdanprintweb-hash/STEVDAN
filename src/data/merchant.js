/** Google Merchant / Shopping metadata for every sellable product. */

export const MERCHANT_SHIPPING = {
  country: 'US',
  ground: 8.95,
  faster: 18.95,
  freeAt: 75,
}

/** Prefer root catalog URL when a digital page duplicates the same SKU. */
export const MERCHANT_CANONICAL_OVERRIDES = {
  flyers: { path: '/flyers.html', excludeDigital: true, label: 'flyer' },
  // Digital letterheads duplicates the root stationery (letterhead) SKU.
  letterheads: { path: '/stationery.html', excludeDigital: true, label: 'letterhead' },
}

export const MERCHANT_CATEGORY = {
  'business-cards': {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing',
    productType: 'Commercial Printing > Business Cards',
  },
  postcards: {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing',
    productType: 'Commercial Printing > Postcards',
  },
  'die-cut-postcards': {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing',
    productType: 'Commercial Printing > Die-Cut Postcards',
  },
  flyers: {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing',
    productType: 'Commercial Printing > Flyers',
  },
  posters: {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing > Trade Show Displays',
    productType: 'Commercial Printing > Posters',
  },
  stickers: {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing',
    productType: 'Commercial Printing > Stickers & Labels',
  },
  banners: {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing > Trade Show Displays',
    productType: 'Commercial Printing > Banners',
  },
  stationery: {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing',
    productType: 'Commercial Printing > Letterhead & Stationery',
  },
  'window-graphics': {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing > Outdoor Advertising',
    productType: 'Commercial Printing > Window Graphics',
  },
  packaging: {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing',
    productType: 'Commercial Printing > Custom Packaging',
  },
  letterheads: {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing',
    productType: 'Commercial Printing > Letterheads',
  },
  envelopes: {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing',
    productType: 'Commercial Printing > Envelopes',
  },
  brochures: {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing',
    productType: 'Commercial Printing > Brochures',
  },
  catalogues: {
    googleProductCategory: 'Business & Industrial > Advertising & Marketing',
    productType: 'Commercial Printing > Booklets & Catalogues',
  },
  scarves: {
    googleProductCategory: 'Apparel & Accessories > Clothing Accessories > Scarves & Shawls',
    productType: 'Custom Apparel > Printed Scarves',
  },
}

const stickerType = (name) => ({
  googleProductCategory: 'Business & Industrial > Advertising & Marketing',
  productType: `Commercial Printing > Stickers & Labels > ${name}`,
})

for (const slug of [
  'sticker-diecut',
  'sticker-print-cut',
  'sticker-uv-dtf',
  'sticker-paper',
  'sticker-clear',
  'sticker-white-pvc',
  'sticker-white-ink',
  'sticker-epoxy',
  'sticker-windshield',
  'sticker-stencil',
  'sticker-foil',
  'sticker-metal',
  'sticker-emboss',
  'sticker-helmet',
  'sticker-hologram',
  'sticker-kraft',
  'sticker-roll',
]) {
  MERCHANT_CATEGORY[slug] = stickerType(slug.replace(/^sticker-/, '').replace(/-/g, ' '))
}

export function merchantMeta(slug) {
  return (
    MERCHANT_CATEGORY[slug] || {
      googleProductCategory: 'Business & Industrial > Advertising & Marketing',
      productType: 'Commercial Printing',
    }
  )
}

export function productFamilyPath(slug, category = '') {
  const hay = `${slug} ${category}`.toLowerCase()
  if (['business-cards', 'postcards', 'die-cut-postcards'].includes(slug)) return { href: '/c/cards.html', name: 'Cards' }
  if (['posters', 'banners', 'window-graphics'].includes(slug)) return { href: '/c/signs.html', name: 'Signs' }
  if (slug === 'stickers' || /sticker|label/.test(hay)) return { href: '/c/stickers.html', name: 'Stickers' }
  if (slug === 'stationery' || /letterhead|envelope|stationery/.test(hay)) return { href: '/c/stationery.html', name: 'Stationery' }
  if (['flyers', 'brochures', 'catalogues', 'packaging'].includes(slug) || /brochure|flyer|booklet|catalogue|packaging/.test(hay))
    return { href: '/c/marketing.html', name: 'Marketing' }
  if (slug === 'scarves') return { href: '/shop.html', name: 'Shop' }
  return { href: '/shop.html', name: 'Shop' }
}

export function digitalGuideMap() {
  return {
    letterheads: ['print-ready-pdf', 'cmyk-vs-rgb', 'matte-vs-gloss'],
    envelopes: ['print-ready-pdf', 'cmyk-vs-rgb'],
    flyers: ['print-ready-pdf', 'brochure-folds', 'matte-vs-gloss', 'print-quantity-planning'],
    brochures: ['brochure-folds', 'print-ready-pdf', 'matte-vs-gloss', 'print-quantity-planning'],
    catalogues: ['brochure-folds', 'print-ready-pdf', 'print-quantity-planning'],
    'sticker-diecut': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-print-cut': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-uv-dtf': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-paper': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-clear': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-white-pvc': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-white-ink': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-epoxy': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-windshield': ['window-graphic-install', 'print-ready-pdf'],
    'sticker-stencil': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-foil': ['print-ready-pdf', 'matte-vs-gloss'],
    'sticker-metal': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-emboss': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-helmet': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-hologram': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-kraft': ['print-ready-pdf', 'print-quantity-planning'],
    'sticker-roll': ['print-ready-pdf', 'print-quantity-planning'],
    scarves: ['print-ready-pdf', 'cmyk-vs-rgb'],
  }
}

export function digitalAnswerMap() {
  return {
    letterheads: ['what-paper-for-letterhead', 'what-is-uncoated-writing-paper', 'which-addresses-can-you-ship-to'],
    envelopes: ['which-addresses-can-you-ship-to', 'how-print-shipping-is-calculated'],
    flyers: ['standard-flyer-size', 'flyer-vs-brochure', 'flyer-paper-weight', 'do-flyers-ship-nationwide'],
    brochures: ['flyer-vs-brochure', 'standard-flyer-size', 'do-flyers-ship-nationwide'],
    catalogues: ['flyer-vs-brochure', 'how-many-business-cards-to-order'],
    'sticker-diecut': ['what-is-kiss-cut', 'sticker-sizes', 'sticker-vs-label', 'do-stickers-ship-nationwide'],
    'sticker-print-cut': ['what-is-kiss-cut', 'sticker-sizes', 'do-stickers-ship-nationwide'],
    'sticker-clear': ['clear-vinyl-stickers', 'transparent-sticker-file', 'do-stickers-ship-nationwide'],
    'sticker-white-pvc': ['clear-vinyl-stickers', 'sticker-sizes', 'do-stickers-ship-nationwide'],
    'sticker-paper': ['sticker-vs-label', 'sticker-sizes', 'do-stickers-ship-nationwide'],
    'sticker-roll': ['sticker-vs-label', 'sticker-sizes', 'do-stickers-ship-nationwide'],
    'sticker-windshield': ['what-is-window-film', 'clear-or-white-window-vinyl', 'do-stickers-ship-nationwide'],
  }
}
