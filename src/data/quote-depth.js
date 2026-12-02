/** Depth blocks for priority quote-led digital products. */

export const quoteDepth = {
  brochures: {
    headline: 'How to choose a brochure',
    compare: [
      {
        name: 'Bi-fold',
        text: 'One fold. Four panels. Fits a service overview.',
        image: '/images/digital/gallery/brochures-1.webp',
      },
      {
        name: 'Tri-fold',
        text: 'Two folds. Six panels. Good for menus of services.',
        image: '/images/digital/gallery/brochures-2.webp',
      },
      {
        name: 'Cover stock',
        text: 'Heavier cover when the piece must feel finished in the hand.',
        image: '/images/digital/gallery/brochures-3.webp',
      },
    ],
    uses: [
      ['Service packets', 'Leave-behind after a sales visit.'],
      ['Product lines', 'Show a small catalog without a full book.'],
      ['Open houses', 'Floor plan and offer on one folded piece.'],
    ],
    tips: [
      'Supply a PDF with folds marked or write the fold type in the notes.',
      'Keep type 0.125 in inside every fold edge.',
      'Ask for a PDF proof if panel order must be exact.',
    ],
  },
  menus: {
    headline: 'How to choose a menu card',
    compare: [
      {
        name: 'Single card',
        text: 'One sheet. Fast to reprint when prices change.',
        image: '/images/digital/gallery/menus-1.webp',
      },
      {
        name: 'Folded menu',
        text: 'More courses without tiny type.',
        image: '/images/digital/gallery/menus-2.webp',
      },
      {
        name: 'Laminated feel',
        text: 'Ask for lamination in the notes when tables are wet or busy.',
        image: '/images/digital/gallery/menus-3.webp',
      },
    ],
    uses: [
      ['Table service', 'Daily menu guests hold.'],
      ['Takeout', 'A smaller card that fits a bag.'],
      ['Specials', 'A short run that changes weekly.'],
    ],
    tips: [
      'Use a clear hierarchy: course, dish, price.',
      'Avoid thin type under shop lights.',
      'Upload a PDF with fonts outlined.',
    ],
  },
  letterheads: {
    headline: 'How to set up letterhead',
    compare: [
      {
        name: '8.5 × 11 in',
        text: 'Standard U.S. sheet for quotes and letters.',
        image: '/images/digital/gallery/letterheads-1.webp',
      },
      {
        name: 'Uncoated writing',
        text: 'Easier to sign and stamp.',
        image: '/images/digital/gallery/letterheads-2.webp',
      },
      {
        name: 'Matching envelope',
        text: 'Order envelopes with the letterhead for a suite.',
        image: '/images/digital/gallery/envelopes-1.webp',
      },
    ],
    uses: [
      ['Formal letters', 'Client and vendor correspondence.'],
      ['Quotes', 'A branded first page before the packet.'],
      ['Office kits', 'Match cards and letterhead.'],
    ],
    tips: [
      'Keep logos clear of the printer gripper.',
      'Embed or outline fonts.',
      'Request samples if choosing between writing papers.',
    ],
  },
  envelopes: {
    headline: 'How to choose envelopes',
    compare: [
      {
        name: '#10',
        text: 'Fits a folded letterhead. Everyday business mail.',
        image: '/images/digital/gallery/envelopes-1.webp',
      },
      {
        name: 'A7 / invitation',
        text: 'Larger face for invites and announcement cards.',
        image: '/images/digital/gallery/envelopes-2.webp',
      },
      {
        name: 'Printed flap',
        text: 'Brand on the back when the face stays clean for postage.',
        image: '/images/digital/gallery/envelopes-3.webp',
      },
    ],
    uses: [
      ['Correspondence', 'Match the letterhead suite.'],
      ['Invites', 'Events and openings.'],
      ['Statements', 'Recurring mail with a return address.'],
    ],
    tips: [
      'Leave postage and barcode clear zones empty.',
      'Confirm the size before ordering cards that must fit.',
      'Ask for a PDF proof on the first branded run.',
    ],
  },
  folders: {
    headline: 'How to choose a presentation folder',
    compare: [
      {
        name: 'Two-pocket',
        text: 'Standard leave-behind for proposals.',
        image: '/images/digital/gallery/folders-1.webp',
      },
      {
        name: 'Business-card slit',
        text: 'Holds a card so the kit stays together.',
        image: '/images/digital/gallery/folders-2.webp',
      },
      {
        name: 'Heavy cover',
        text: 'Stiffer board for sales kits that travel.',
        image: '/images/digital/gallery/folders-3.webp',
      },
    ],
    uses: [
      ['Sales kits', 'Proposal plus card and insert.'],
      ['New client packs', 'Welcome materials in one piece.'],
      ['Events', 'Handouts that stay organized.'],
    ],
    tips: [
      'Send a dieline or write pocket needs in the notes.',
      'Keep critical type off score lines.',
      'Match cards and inserts from the same kit.',
    ],
  },
  'door-hanger': {
    headline: 'How to set up a door hanger',
    compare: [
      {
        name: 'Standard hang hole',
        text: 'Cut for a knob or handle. Leave the hole empty in the art.',
        image: '/images/digital/gallery/door-hanger-1.webp',
      },
      {
        name: 'Both sides',
        text: 'Offer on the front, details on the back.',
        image: '/images/digital/gallery/door-hanger-2.webp',
      },
      {
        name: 'Weather-ready stock',
        text: 'Ask for outdoor stock when hangers sit outside.',
        image: '/images/digital/gallery/door-hanger-3.webp',
      },
    ],
    uses: [
      ['Local routes', 'Contractor and service drop routes.'],
      ['Open houses', 'Real estate neighborhood passes.'],
      ['Restaurant blocks', 'Opening-week offers.'],
    ],
    tips: [
      'Keep type below the hang hole.',
      'One phone number, large enough to read from a few feet.',
      'Request a PDF proof before a large route print.',
    ],
  },
}
