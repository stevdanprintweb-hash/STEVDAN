/** Case-study pipeline. Only publish permissioned customer work.
 *  Until permission arrives, show labeled facility examples only.
 */

export const facilityExamples = [
  {
    slug: 'cards-and-stationery',
    title: 'Business cards and stationery',
    label: 'Facility example',
    text: 'Card stock, letterhead, and matching envelopes from the digital press.',
    image: '/images/digital/business-cards.webp',
    images: [
      '/images/digital/gallery/business-cards-1.webp',
      '/images/digital/gallery/business-cards-2.webp',
      '/images/digital/gallery/letterheads-1.webp',
      '/images/digital/gallery/envelopes-1.webp',
    ],
    products: [
      ['Business cards', '/business-cards.html'],
      ['Stationery', '/stationery.html'],
      ['Envelopes', '/digital/envelopes.html'],
    ],
  },
  {
    slug: 'menus-and-flyers',
    title: 'Menus and flyer sets',
    label: 'Facility example',
    text: 'Table menus, specials flyers, and tent cards for hospitality.',
    image: '/images/digital/menus.webp',
    images: [
      '/images/digital/gallery/menus-1.webp',
      '/images/digital/gallery/flyers-1.webp',
      '/images/digital/gallery/tent-card-1.webp',
      '/images/digital/gallery/flyers-2.webp',
    ],
    products: [
      ['Menus', '/digital/menus.html'],
      ['Flyers', '/flyers.html'],
      ['Tent cards', '/digital/tent-card.html'],
    ],
  },
  {
    slug: 'labels-and-packaging',
    title: 'Labels and packaging pieces',
    label: 'Facility example',
    text: 'Kiss-cut labels, folders, and branded inserts that travel with a product.',
    image: '/images/digital/sticker-diecut.webp',
    images: [
      '/images/digital/gallery/sticker-diecut-1.webp',
      '/images/digital/gallery/folders-1.webp',
      '/images/digital/gallery/sticker-clear-1.webp',
      '/images/digital/gallery/folders-2.webp',
    ],
    products: [
      ['Stickers', '/stickers.html'],
      ['Packaging', '/packaging.html'],
      ['Folders', '/digital/folders.html'],
    ],
  },
  {
    slug: 'signage-and-large-format',
    title: 'Signage and large format',
    label: 'Facility example',
    text: 'Door hangers, window-facing pieces, and wide graphics from large-format production.',
    image: '/images/digital/door-hanger.webp',
    images: [
      '/images/digital/gallery/door-hanger-1.webp',
      '/images/digital/gallery/door-hanger-2.webp',
      '/images/digital/gallery/brochures-1.webp',
      '/images/digital/gallery/tent-card-2.webp',
    ],
    products: [
      ['Banners', '/banners.html'],
      ['Window graphics', '/window-graphics.html'],
      ['Posters', '/posters.html'],
    ],
  },
]

/** Published permissioned client stories. Empty until a customer signs off. */
export const permissionedCases = []
