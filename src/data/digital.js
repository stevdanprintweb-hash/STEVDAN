// Competitor-aligned live prices for every digital catalog item.
// Benchmarks: UPrinting / VistaPrint / Supply Run sticker tables + letterhead/brochure comps.
// Stickers: ~$0.35–$0.64 at 100 for 2–3 in die-cut vinyl. Letterheads near Vista ~$70/100.
// Brochures near UPrinting ~$78/100. Premium finishes (foil, epoxy, metal) sit above vinyl.

const stickerSizes = [
  { id: '2x2', label: '2 × 2 in', factor: 1, note: 'Square cut. Extend artwork 0.0625 in past the cut.' },
  { id: '3x3', label: '3 × 3 in', factor: 1.45, note: 'Square cut. Extend artwork 0.0625 in past the cut.' },
]

const vinylStocks = [
  { id: 'white-vinyl', label: 'White vinyl', factor: 1 },
  { id: 'clear-vinyl', label: 'Clear vinyl', factor: 1.22 },
]

const paperStocks = [
  { id: 'gloss-paper', label: 'Gloss paper', factor: 1 },
  { id: 'matte-paper', label: 'Matte paper', factor: 1.05 },
]

const vinylBase = { 50: 28, 100: 36, 250: 72, 500: 115 }
const paperBase = { 50: 18, 100: 28, 250: 52, 500: 85 }
const premiumBase = { 50: 48, 100: 68, 250: 130, 500: 210 }
const specialtyBase = { 50: 58, 100: 85, 250: 165, 500: 265 }

function sticker(file, name, text, { base = vinylBase, stocks = vinylStocks, color = '#0c7c86' } = {}) {
  return {
    file,
    name,
    text,
    color,
    sizes: stickerSizes,
    stocks,
    base,
    specs: [
      ['Sizes', '2 × 2 in or 3 × 3 in'],
      ['Cut', 'Kiss-cut or die-cut on backing'],
      ['Bleed', '0.0625 in past the cut'],
      ['File types', 'PDF, PNG, or JPG'],
    ],
    faqs: [
      ['Can I upload a custom shape?', 'Yes. Upload a PDF with a path named Cut, or describe the shape in the order notes.'],
      ['Do these stickers ship nationwide?', 'Yes. Ground shipping is $8.95 and free at a $75 print total.'],
      ['What file works best?', 'A PDF or a PNG with a transparent background for clear vinyl.'],
    ],
  }
}

export const digitalCatalog = [
  {
    category: 'Business stationery',
    note: 'Everyday company print. Digital suits a short run. Offset suits a large reorder where every piece should match.',
    items: [
      {
        file: 'letterheads.webp',
        name: 'Letterheads',
        text: 'Company sheets for letters, quotes, and official correspondence.',
        color: '#5c4a3a',
        sizes: [
          {
            id: '8.5x11',
            label: '8.5 × 11 in',
            factor: 1,
            note: 'Standard letter. Bleed only if color touches the edge.',
          },
        ],
        stocks: [
          { id: '70lb', label: '70 lb writing', factor: 1 },
          { id: '24lb', label: '24 lb writing', factor: 0.9 },
        ],
        // Near VistaPrint letterhead ~$70/100 and UPrinting commercial tiers.
        base: { 100: 42, 250: 72, 500: 118, 1000: 168 },
        specs: [
          ['Size', '8.5 × 11 in'],
          ['Stock', '70 lb or 24 lb writing'],
          ['Ink', 'Full color'],
          ['File types', 'PDF, PNG, or JPG'],
        ],
        faqs: [
          ['Can I match envelopes?', 'Yes. Order envelopes from the Envelopes page, or note a matching set in the order.'],
          ['Do I need bleed?', 'Only if ink or color runs to the edge. Otherwise keep a clean margin.'],
          ['Do you ship letterhead?', 'Yes, nationwide in the United States.'],
        ],
      },
      {
        file: 'envelopes.webp',
        name: 'Envelopes',
        text: 'Matching envelopes for the letterhead, in the size the mailing needs.',
        color: '#6b5344',
        sizes: [
          { id: '4.125x9.5', label: '#10 (4.125 × 9.5 in)', factor: 1, note: 'Standard business envelope.' },
          { id: '5.25x7.25', label: 'A7 (5.25 × 7.25 in)', factor: 1.15, note: 'Invitation / announcement size.' },
        ],
        stocks: [
          { id: '24lb-wove', label: '24 lb wove', factor: 1 },
          { id: '70lb', label: '70 lb text', factor: 1.12 },
        ],
        // Competitive with national envelope print entry rates.
        base: { 100: 48, 250: 82, 500: 128, 1000: 185 },
        specs: [
          ['Sizes', '#10 or A7'],
          ['Print', 'Face print, full color'],
          ['Stock', '24 lb wove or 70 lb text'],
          ['File types', 'PDF, PNG, or JPG'],
        ],
        faqs: [
          ['Can envelopes match letterhead?', 'Yes. Use the same artwork colors and brand marks on both pages.'],
          ['Is the flap printed?', 'Face print is the default. Note flap print in the order if you need it.'],
          ['Do you ship envelopes?', 'Yes, to U.S. addresses.'],
        ],
      },
    ],
  },
  {
    category: 'Brochures and flyers',
    note: 'Campaign pieces, product sheets, and menus. Short runs can be digital. Large fixed runs can be offset.',
    items: [
      {
        file: 'flyers.webp',
        name: 'Flyers',
        text: 'A single sheet for an offer, an event, or a handout.',
        color: '#b45309',
        sizes: [
          { id: '8.5x11', label: '8.5 × 11 in', factor: 1, note: 'Standard letter flyer.' },
          { id: '5.5x8.5', label: '5.5 × 8.5 in', factor: 0.72, note: 'Half-letter handout.' },
        ],
        stocks: [
          { id: '100lb-gloss', label: '100 lb gloss text', factor: 1 },
          { id: '100lb-matte', label: '100 lb matte text', factor: 1.05 },
          { id: '14pt', label: '14 pt card', factor: 1.35 },
        ],
        // Aligned with catalog flyers / UPrinting short-run flyer tiers.
        base: { 50: 38, 100: 55, 250: 98, 500: 135, 1000: 165 },
        specs: [
          ['Sizes', '8.5 × 11 in or 5.5 × 8.5 in'],
          ['Stock', '100 lb text or 14 pt card'],
          ['Bleed', '0.125 in on each edge'],
          ['File types', 'PDF, PNG, or JPG'],
        ],
        faqs: [
          ['Are flyers single-sided?', 'Front only is the default. Choose front and back in the builder for two-sided.'],
          ['Can I order a half-page flyer?', 'Yes. Pick 5.5 × 8.5 in in the size list.'],
          ['Do you ship flyers?', 'Yes, nationwide.'],
        ],
      },
      {
        file: 'brochures.webp',
        name: 'Brochures',
        text: 'A folded piece for a service, a product line, or a company overview.',
        color: '#9a3412',
        sizes: [
          { id: '8.5x11-tri', label: '8.5 × 11 in tri-fold', factor: 1, note: 'Flat 8.5 × 11, folded to three panels.' },
          { id: '11x17-half', label: '11 × 17 in half-fold', factor: 1.55, note: 'Flat 11 × 17, folded once.' },
        ],
        stocks: [
          { id: '100lb-gloss', label: '100 lb gloss text', factor: 1 },
          { id: '100lb-matte', label: '100 lb matte text', factor: 1.06 },
          { id: '14pt-gloss', label: '14 pt gloss cover', factor: 1.4 },
        ],
        // Near UPrinting/Vista tri-fold ~$78–$84 at 100.
        base: { 100: 78, 250: 155, 500: 198, 1000: 235 },
        specs: [
          ['Folds', 'Tri-fold or half-fold'],
          ['Flat sizes', '8.5 × 11 in or 11 × 17 in'],
          ['Bleed', '0.125 in on each flat edge'],
          ['File types', 'PDF, PNG, or JPG'],
        ],
        faqs: [
          ['Is folding included?', 'Yes. Tri-fold and half-fold are included in the print price.'],
          ['Can I upload a spread layout?', 'Yes. Build art flat at the full size before fold.'],
          ['Do you ship brochures?', 'Yes, to U.S. addresses.'],
        ],
      },
      {
        file: 'catalogues.webp',
        name: 'Booklets and catalogues',
        text: 'A multi-page book of products, a lookbook, or a company catalogue.',
        color: '#7c2d12',
        sizes: [
          { id: '8.5x11-8pg', label: '8.5 × 11 in · 8 pages', factor: 1, note: 'Saddle-stitched 8-page booklet.' },
          { id: '8.5x11-16pg', label: '8.5 × 11 in · 16 pages', factor: 1.7, note: 'Saddle-stitched 16-page booklet.' },
          { id: '5.5x8.5-8pg', label: '5.5 × 8.5 in · 8 pages', factor: 0.78, note: 'Compact 8-page booklet.' },
        ],
        stocks: [
          { id: '100lb-text', label: '100 lb text interior', factor: 1 },
          { id: '80lb-cover', label: '80 lb cover + text', factor: 1.18 },
        ],
        // Short-run booklet pricing competitive with national digital booklet tiers.
        base: { 25: 95, 50: 145, 100: 225, 250: 420 },
        specs: [
          ['Binding', 'Saddle stitch'],
          ['Page counts', '8 or 16 pages'],
          ['Bleed', '0.125 in on each page edge'],
          ['File types', 'Multi-page PDF preferred'],
        ],
        faqs: [
          ['What page counts are priced?', '8 and 16 pages. Other page counts can be noted for a facility confirm.'],
          ['Do covers use thicker stock?', 'Choose the cover + text stock option for a heavier cover.'],
          ['Do you ship booklets?', 'Yes, nationwide.'],
        ],
      },
    ],
  },
  {
    category: 'Stickers and labels',
    note: 'Shape, size, finish, and adhesive can be set for the surface the sticker has to live on.',
    items: [
      sticker('sticker-diecut.webp', 'Die-cut stickers', 'Cut to the outline of the artwork, often in vinyl.', {
        base: { 50: 30, 100: 38, 250: 78, 500: 125 },
      }),
      sticker('sticker-print-cut.webp', 'Print and cut stickers', 'Printed and then cut to the shape in the file.', {
        base: { 50: 32, 100: 40, 250: 82, 500: 132 },
      }),
      sticker('sticker-uv-dtf.webp', 'UV DTF stickers', 'A transfer sticker for hard surfaces that a normal vinyl film does not suit.', {
        base: { 50: 42, 100: 58, 250: 110, 500: 175 },
        stocks: [
          { id: 'uv-dtf', label: 'UV DTF transfer', factor: 1 },
          { id: 'uv-dtf-laminate', label: 'UV DTF + laminate', factor: 1.18 },
        ],
        color: '#155e75',
      }),
      sticker('sticker-paper.webp', 'Paper stickers', 'Gloss or matte paper labels for packaging and indoor use.', {
        base: paperBase,
        stocks: paperStocks,
        color: '#3f6212',
      }),
      sticker('sticker-clear.webp', 'Transparent PVC stickers', 'A clear film so the surface shows around the print.', {
        base: { 50: 32, 100: 42, 250: 82, 500: 132 },
        stocks: [{ id: 'clear-pvc', label: 'Clear PVC', factor: 1 }],
      }),
      sticker('sticker-white-pvc.webp', 'White PVC stickers', 'An opaque white vinyl for a solid label.', {
        base: vinylBase,
        stocks: [
          { id: 'white-pvc-gloss', label: 'White PVC gloss', factor: 1 },
          { id: 'white-pvc-matte', label: 'White PVC matte', factor: 1.05 },
        ],
      }),
      sticker('sticker-white-ink.webp', 'White ink stickers', 'White ink under or over the color, for dark or clear films.', {
        base: { 50: 45, 100: 62, 250: 120, 500: 190 },
        stocks: [
          { id: 'clear-white-ink', label: 'Clear + white ink', factor: 1 },
          { id: 'dark-white-ink', label: 'Dark film + white ink', factor: 1.08 },
        ],
        color: '#0e7490',
      }),
      sticker('sticker-epoxy.webp', 'Epoxy stickers', 'A raised, domed resin over the print.', {
        base: specialtyBase,
        stocks: [{ id: 'epoxy-dome', label: 'Epoxy dome', factor: 1 }],
        color: '#1e3a5f',
      }),
      sticker('sticker-windshield.webp', 'Windshield stickers', 'A sticker made to sit on glass.', {
        base: { 50: 38, 100: 52, 250: 98, 500: 155 },
        stocks: [
          { id: 'static-cling', label: 'Static cling', factor: 1 },
          { id: 'perforated', label: 'Perforated window', factor: 1.2 },
        ],
        color: '#334155',
      }),
      sticker('sticker-stencil.webp', 'Stencil stickers', 'A sticker used as a paint or mark stencil.', {
        base: { 50: 35, 100: 48, 250: 90, 500: 145 },
        stocks: [{ id: 'stencil-vinyl', label: 'Stencil vinyl', factor: 1 }],
      }),
      sticker('sticker-foil.webp', 'Foil stickers', 'A metallic foil finish on the label.', {
        base: premiumBase,
        stocks: [
          { id: 'gold-foil', label: 'Gold foil', factor: 1 },
          { id: 'silver-foil', label: 'Silver foil', factor: 1 },
        ],
        color: '#92400e',
      }),
      sticker('sticker-metal.webp', 'Metal stickers', 'A thin metal label for a harder, longer-lasting mark.', {
        base: { 50: 65, 100: 95, 250: 185, 500: 295 },
        stocks: [
          { id: 'brushed-metal', label: 'Brushed metal', factor: 1 },
          { id: 'silver-metal', label: 'Silver metal', factor: 1.05 },
        ],
        color: '#44403c',
      }),
      sticker('sticker-emboss.webp', 'Embossing seal stickers', 'A sticker that reads like a pressed seal.', {
        base: specialtyBase,
        stocks: [{ id: 'emboss-seal', label: 'Embossed seal', factor: 1 }],
        color: '#7f1d1d',
      }),
      sticker('sticker-helmet.webp', 'Helmet stickers', 'A sticker sized and stuck for a helmet or hard hat.', {
        base: { 50: 40, 100: 55, 250: 105, 500: 165 },
        stocks: [
          { id: 'outdoor-vinyl', label: 'Outdoor vinyl', factor: 1 },
          { id: 'laminated-vinyl', label: 'Laminated vinyl', factor: 1.15 },
        ],
      }),
      sticker('sticker-hologram.webp', 'Hologram stickers', 'A shifting foil used as a security or brand mark.', {
        base: { 50: 52, 100: 75, 250: 145, 500: 230 },
        stocks: [{ id: 'holo-foil', label: 'Hologram foil', factor: 1 }],
        color: '#5b21b6',
      }),
      sticker('sticker-kraft.webp', 'Kraft paper stickers', 'A brown paper label for a natural pack.', {
        base: { 50: 22, 100: 32, 250: 58, 500: 95 },
        stocks: [{ id: 'kraft-paper', label: 'Kraft paper', factor: 1 }],
        color: '#78350f',
      }),
      {
        file: 'sticker-roll.webp',
        name: 'Roll label stickers',
        text: 'Labels wound on a roll for packing and product lines.',
        color: '#0f766e',
        sizes: [
          { id: '2x1', label: '2 × 1 in', factor: 1, note: 'Common product label. Wound on a roll.' },
          { id: '3x2', label: '3 × 2 in', factor: 1.55, note: 'Larger product or shipping label on a roll.' },
        ],
        stocks: [
          { id: 'white-bopp', label: 'White BOPP', factor: 1 },
          { id: 'clear-bopp', label: 'Clear BOPP', factor: 1.2 },
          { id: 'kraft-roll', label: 'Kraft paper', factor: 0.95 },
        ],
        // Roll labels often start higher qty; near Vista/UPrinting roll entry.
        base: { 250: 85, 500: 135, 1000: 210, 2500: 385 },
        specs: [
          ['Format', 'Wound on a roll'],
          ['Sizes', '2 × 1 in or 3 × 2 in'],
          ['Materials', 'White BOPP, clear BOPP, or kraft'],
          ['File types', 'PDF, PNG, or JPG'],
        ],
        faqs: [
          ['What is the minimum roll quantity?', 'Priced from 250 labels. Smaller counts can be noted for a confirm.'],
          ['Are these machine-applied?', 'Yes. Rolls suit hand peel or label applicators.'],
          ['Do you ship roll labels?', 'Yes, nationwide.'],
        ],
      },
    ],
  },
]

/** Scarves — competitive with USA dye-sub promo scarves (~$13–$20 each at small qty). */
export const scarfProduct = {
  slug: 'scarves',
  name: 'Scarves',
  h1: 'Custom head, neck, and twill scarves',
  title: 'Custom Scarves Printed in Hicksville | Stevdan',
  description:
    'Order custom scarves online with live pricing. Head, neck, and twill sizes. Free ground shipping at $75. Upload art or pick up in Hicksville, NY.',
  blurb: 'Head, neck, and twill scarves printed with your artwork.',
  color: '#9d174d',
  sizes: [
    { id: '90x90', label: 'Head · 90 × 90 cm', factor: 1, note: 'Square head scarf.' },
    { id: '70x70', label: 'Neck · 70 × 70 cm', factor: 0.72, note: 'Square neck scarf.' },
    { id: '110x8', label: 'Twill · 110 × 8 cm', factor: 0.48, note: 'Narrow twill scarf / accessory tie.' },
  ],
  stocks: [
    { id: 'stretch-crepe', label: 'Stretch crepe', factor: 1 },
    { id: 'silk-sensation', label: 'Silk sensation', factor: 1.15 },
    { id: 'poly-cotton', label: 'Poly cotton', factor: 0.92 },
  ],
  base: { 5: 95, 10: 175, 25: 380, 50: 680 },
  specs: [
    ['Types', 'Head, neck, and twill'],
    ['Fabrics', 'Stretch crepe, silk sensation, poly cotton'],
    ['Print', 'Digital / sublimation'],
    ['Shipping', 'Nationwide in the United States'],
  ],
  copy: [
    'Stevdan Prints prints scarves for fashion labels, boutiques, events, and companies. Choose a head scarf, neck scarf, or twill scarf, then pick fabric and quantity.',
    'Upload your logo, pattern, or artwork. The facility confirms placement before printing.',
  ],
  faqs: [
    ['What scarf types are priced?', 'Head (90 × 90 cm), neck (70 × 70 cm), and twill (110 × 8 cm). Custom sizes can be noted.'],
    ['What fabrics can I choose?', 'Stretch crepe, silk sensation, or poly cotton.'],
    ['Do you ship scarves?', 'Yes. Ground shipping is nationwide in the United States.'],
  ],
}

export function digitalSlug(file) {
  return String(file || '').replace(/\.webp$/, '')
}

/** Flat list of every digital item with live pricing fields. */
export function digitalProducts() {
  return digitalCatalog.flatMap((group) =>
    group.items.map((item) => {
      const slug = digitalSlug(item.file)
      return {
        slug,
        name: item.name,
        h1: `${item.name} printed in Hicksville`,
        title: (() => {
          const full = `${item.name} Printing in Hicksville | Stevdan Prints`
          if (full.length <= 60) return full
          const mid = `${item.name} in Hicksville | Stevdan Prints`
          if (mid.length <= 60) return mid
          const short = `${item.name} | Stevdan Prints`
          return short.length <= 60 ? short : `${short.slice(0, 57).replace(/\s+\S*$/, '').trim()}…`
        })(),
        description: (() => {
          const primary = `Order ${item.name.toLowerCase()} online with live pricing. Free ground shipping at $75. Upload your file and ship nationwide from Hicksville, NY.`
          if (primary.length >= 120 && primary.length <= 160) return primary
          const fallback = `Order custom ${item.name.toLowerCase()} online with live pricing. Free ship at $75. Upload your file — nationwide from Hicksville, NY.`
          return fallback.length > 160 ? fallback.slice(0, 157) + '...' : fallback
        })(),
        blurb: item.text,
        color: item.color || '#1d4e89',
        category: group.category,
        file: item.file,
        path: `/digital/${slug}.html`,
        sizes: item.sizes,
        stocks: item.stocks,
        base: item.base,
        specs: item.specs || [],
        copy: [
          item.text,
          'The price updates as you choose size, material, and quantity. Shipping is added in the order. Ground shipping is free at $75.',
        ],
        faqs: item.faqs || [
          ['Can I upload my own artwork?', 'Yes. Upload a PDF, PNG, or JPG up to 40 MB.'],
          ['Do you ship nationwide?', 'Yes. Ground shipping is $8.95 and free at a $75 print total.'],
        ],
      }
    }),
  )
}

/** All SKUs that should appear in the admin pricebook / CMS (catalog + digital + scarves). */
export function allSellableProducts(catalogProducts = []) {
  return [...catalogProducts, ...digitalProducts(), scarfProduct]
}
