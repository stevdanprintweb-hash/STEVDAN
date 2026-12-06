export const SITE = 'https://stevdanprints.com'
export const SITE_NAME = 'Stevdan Graphics'
export const EMAIL = 'gstevdan@gmail.com'

export const SHOP = {
  legalName: 'Stevdan Graphics, Inc.',
  street: '459 S Broadway',
  city: 'Hicksville',
  region: 'NY',
  postal: '11801',
  phoneDisplay: '(646) 796-8947',
  phoneTel: '+16467968947',
  instagram: 'https://www.instagram.com/stevdanprints',
  instagramHandle: '@stevdanprints',
  maps: 'https://www.google.com/maps/search/?api=1&query=Stevdan+Graphics%2C+Inc.+459+S+Broadway+Hicksville+NY+11801',
  googleRating: '4.9',
  googleReviewCount: 7,
}

export const products = [
  {
    slug: 'business-cards',
    name: 'Business cards',
    h1: 'Business card printing, shipped nationwide',
    title: 'Business Card Printing | Stevdan Graphics',
    description:
      'Order custom business card printing online. Choose matte, gloss, thick, or spot UV cards, upload your file, and ship or pick up in Hicksville.',
    blurb: '3.5 × 2 in cards with a design on the page or your own file.',
    color: '#1d4e89',
    sizes: [
      { id: '3.5x2', label: '3.5 × 2 in', factor: 1, note: 'Finished size. File with bleed is 3.75 × 2.25 in.' },
    ],
    stocks: [
      { id: '16pt-matte', label: '16 pt matte', factor: 1 },
      { id: '16pt-gloss', label: '16 pt gloss', factor: 1.08 },
      { id: '32pt', label: '32 pt thick', factor: 1.7 },
      { id: 'spot-uv', label: 'Spot UV', factor: 1.55 },
    ],
    // Benchmarked near UPrinting/VistaPrint standard 14–16 pt 2-sided cards.
    base: { 100: 21, 250: 34, 500: 42, 1000: 54 },
    specs: [
      ['Finished size', '3.5 × 2 in'],
      ['File with bleed', '3.75 × 2.25 in'],
      ['Safe zone', 'Keep type 0.125 in inside the trim'],
      ['File types', 'PDF, PNG, or JPG'],
    ],
    copy: [
      'Business card printing at STEVDAN starts with a finished size of 3.5 × 2 inches. Choose one of three press layouts and type your details, or upload a print-ready file.',
      'This page is built for small businesses, contractors, salons, agents, restaurants, and office teams that need custom business cards without waiting on a quote. The price updates as you choose stock, sides, corners, and quantity.',
      'The price on this page is the print price for the quantity and stock you select. Shipping is added in the order, and ground shipping is free at $75. If you are local, you can also pick the cards up in Hicksville.',
    ],
    faqs: [
      ['Can I upload my own business card design?', 'Yes. Upload a PDF, PNG, or JPG. A card file with bleed is 3.75 × 2.25 in. You can also start from a layout on this page.'],
      ['What stock can I print on?', '16 pt matte, 16 pt gloss, 32 pt thick, or spot UV. Spot UV adds a glossy highlight to selected areas while the rest of the card stays soft.'],
      ['Do you ship business cards?', 'Yes. Enter a U.S. ship-to address at checkout. Ground shipping is $8.95, or free when the print total is $75 or more.'],
    ],
  },
  {
    slug: 'postcards',
    name: 'Postcards',
    h1: 'Postcard printing, shipped nationwide',
    title: 'Postcard Printing | Stevdan Graphics',
    description:
      'Order custom postcard printing online in 4 × 6 or 5 × 7 sizes. Upload your file or start with a layout, then ship nationwide or pick up locally.',
    blurb: '4 × 6 and 5 × 7 postcards, including a size that can qualify for USPS card postage.',
    color: '#c4310c',
    sizes: [
      { id: '4x6', label: '4 × 6 in', factor: 1, note: '4 in high × 6 in long fits USPS First-Class Mail card maximums. Thickness still has to be 0.007–0.016 in.' },
      { id: '5x7', label: '5 × 7 in', factor: 1.35, note: 'Larger than the USPS card-price maximum, so it mails at letter or flat postage.' },
    ],
    stocks: [
      { id: '14pt-matte', label: '14 pt matte', factor: 1 },
      { id: '16pt-gloss', label: '16 pt gloss', factor: 1.12 },
    ],
    // Mid market between VistaPrint promo and UPrinting commercial 4×6.
    base: { 100: 29, 250: 48, 500: 68, 1000: 92 },
    specs: [
      ['Sizes', '4 × 6 in or 5 × 7 in'],
      ['Bleed', 'Add 0.125 in on each edge'],
      ['USPS card price', '4 × 6 can qualify. 5 × 7 does not.'],
      ['File types', 'PDF, PNG, or JPG'],
    ],
    copy: [
      'Postcard printing is sold in two finished sizes. A 4 × 6 card matches the USPS First-Class Mail card maximum of 4.25 in high by 6 in long. A 5 × 7 card is a large mailer and does not qualify for postcard postage.',
      'Use postcards for real-estate drops, grand openings, restaurant offers, event reminders, and handout cards that need more room than a business card. Front and back printing lets the offer live on one side while the details live on the other.',
      'Thickness matters. Card-price mail must be from 0.007 to 0.016 inch thick. If you need that postage, say so in the order notes and we will confirm the stock before printing.',
    ],
    faqs: [
      ['Which postcard size qualifies for postcard postage?', 'USPS card-price mail must be rectangular, at least 3.5 in high by 5 in long, and no more than 4.25 in high by 6 in long, between 0.007 and 0.016 in thick. Our 4 × 6 size fits the height and length limits. 5 × 7 does not.'],
      ['Can I upload the postcard artwork?', 'Yes. Upload a PDF, PNG, or JPG with 0.125 in bleed, or start from a layout on this page.'],
      ['Do you ship postcards?', 'Yes, to U.S. addresses. Ground shipping is $8.95 and free at a $75 print total.'],
    ],
  },
  {
    slug: 'die-cut-postcards',
    name: 'Die-cut postcards',
    h1: 'Die-cut postcard printing, shipped nationwide',
    title: 'Die-Cut Postcard Printing | Stevdan Graphics',
    description:
      'Order die-cut postcard printing with a custom shape. Upload a file with a cut path or start from a layout, then ship nationwide or pick up locally.',
    blurb: 'A custom outline. Put the cut on its own path named Cut.',
    color: '#9d2458',
    sizes: [
      { id: '4x6-die', label: 'Fits in 4 × 6 in', factor: 1, note: 'The cut stays inside a 4 × 6 in box, with 0.125 in bleed past the cut.' },
      { id: '5x7-die', label: 'Fits in 5 × 7 in', factor: 1.4, note: 'The cut stays inside a 5 × 7 in box.' },
    ],
    stocks: [
      { id: '16pt-matte', label: '16 pt matte', factor: 1 },
      { id: '16pt-gloss', label: '16 pt gloss', factor: 1.1 },
    ],
    // Premium vs rectangle postcards; aligned with UPrinting die-cut tiers.
    base: { 100: 55, 250: 85, 500: 128 },
    specs: [
      ['Cut path', 'Vector path named Cut'],
      ['Bleed', '0.125 in past the cut'],
      ['Safe zone', '0.125 in inside the cut'],
      ['File types', 'PDF with the cut path, or PNG/JPG for a standard outline'],
    ],
    copy: [
      'Die-cut postcard printing uses your outline instead of a plain rectangle. Draw the cut as a vector path and name that layer Cut. Extend artwork 0.125 in past the cut so the edge does not show paper.',
      'A PNG or JPG can start the job, and we will follow a simple outline. A PDF with a real cut path is the file to send for a custom shape.',
    ],
    faqs: [
      ['How should I set up a die line?', 'Put one closed vector path on a layer named Cut. Keep type 0.125 in inside that path, and extend color 0.125 in outside it.'],
      ['Can I start without a die line?', 'Yes. Choose a layout on this page, or upload a PNG or JPG and describe the outline in the order notes.'],
      ['Are die-cut cards the same postage as a 4 × 6 postcard?', 'Not always. Shape and thickness can change the mail class. Check with USPS if the card has to mail at the postcard price.'],
    ],
  },
  {
    slug: 'flyers',
    name: 'Flyers',
    h1: 'Flyer printing, shipped nationwide',
    title: 'Flyer Printing | Stevdan Graphics',
    description:
      'Order custom flyer printing online in half-letter or letter size. Upload your file or start from a layout, then ship nationwide or pick up locally.',
    blurb: 'Half-letter and letter flyers for an event, a menu, or a sale.',
    color: '#0f6e56',
    sizes: [
      { id: 'half', label: '5.5 × 8.5 in', factor: 0.82, note: 'Half letter.' },
      { id: 'letter', label: '8.5 × 11 in', factor: 1, note: 'Letter. File with bleed is 8.75 × 11.25 in.' },
    ],
    stocks: [
      { id: '100lb-matte', label: '100 lb text matte', factor: 1 },
      { id: '100lb-gloss', label: '100 lb text gloss', factor: 1.06 },
    ],
    // Letter 8.5×11 near VistaPrint/UPrinting 100 lb text market.
    base: { 50: 38, 100: 55, 250: 98, 500: 135, 1000: 165 },
    specs: [
      ['Sizes', '5.5 × 8.5 in or 8.5 × 11 in'],
      ['Bleed', '0.125 in'],
      ['Stock', '100 lb text, matte or gloss'],
      ['File types', 'PDF, PNG, or JPG'],
    ],
    copy: [
      'Flyer printing covers a half-letter handout and a full letter sheet. Pick a layout or upload the file, then set the quantity. The price updates before you add the job.',
      'These flyers work for restaurant specials, contractor leave-behinds, local campaigns, listing sheets, event handouts, and retail counter pieces. When you need more panels than a flat sheet can hold, use the brochure path linked from this page.',
      'Use 0.125 in bleed and keep headlines inside a 0.25 in margin. Thin text on a photo is hard to read in print, so check contrast before you upload.',
    ],
    faqs: [
      ['What flyer sizes can I order?', '5.5 × 8.5 in and 8.5 × 11 in.'],
      ['Can I upload a flyer design?', 'Yes. PDF is best. PNG and JPG work when the image is at least 300 pixels per inch at the finished size.'],
      ['Do you ship flyers?', 'Yes, to U.S. addresses. Ground shipping is $8.95, or free at a $75 print total.'],
    ],
  },
  {
    slug: 'posters',
    name: 'Posters',
    h1: 'Poster printing, shipped nationwide',
    title: 'Poster Printing | Stevdan Graphics',
    description:
      'Order custom poster printing in 18 × 24 or 24 × 36 sizes. Upload a large file or start from a layout, then ship nationwide or pick up locally.',
    blurb: '18 × 24 and 24 × 36 in posters, priced by size and quantity.',
    color: '#8a6408',
    sizes: [
      { id: '18x24', label: '18 × 24 in', factor: 1, note: 'File with bleed is 18.25 × 24.25 in.' },
      { id: '24x36', label: '24 × 36 in', factor: 1.55, note: 'File with bleed is 24.25 × 36.25 in.' },
    ],
    stocks: [
      { id: 'satin', label: 'Satin poster', factor: 1 },
      { id: 'gloss', label: 'Gloss poster', factor: 1.05 },
    ],
    // Large-format poster ladder near UPrinting custom poster short runs.
    base: { 1: 26, 5: 90, 10: 160, 25: 360 },
    specs: [
      ['Sizes', '18 × 24 in or 24 × 36 in'],
      ['Resolution', '150–300 ppi at finished size'],
      ['Bleed', '0.125 in'],
      ['File types', 'PDF, PNG, or JPG'],
    ],
    copy: [
      'Poster printing is sold at 18 × 24 in and 24 × 36 in. A poster file can be 150 pixels per inch at full size. 300 is better when the viewer will stand close.',
      'Upload the file or start from a layout. Large JPG files are fine if the pixel size matches the poster.',
    ],
    faqs: [
      ['What poster sizes do you print?', '18 × 24 in and 24 × 36 in.'],
      ['How large should the file be?', 'At least 150 pixels per inch at the finished size. For an 18 × 24 poster, that is 2700 × 3600 pixels.'],
      ['Do you ship posters?', 'Yes. Posters ship in a tube or flat pack to U.S. addresses.'],
    ],
  },
  {
    slug: 'stickers',
    name: 'Stickers',
    h1: 'Sticker printing, shipped nationwide',
    title: 'Sticker Printing | Stevdan Graphics',
    description:
      'Order custom sticker printing online on white or clear vinyl. Upload artwork for kiss-cut stickers, then ship nationwide or pick up in Hicksville.',
    blurb: 'Kiss-cut stickers at 2 × 2 or 3 × 3 in.',
    color: '#0c7c86',
    sizes: [
      { id: '2x2', label: '2 × 2 in', factor: 1, note: 'Square kiss-cut.' },
      { id: '3x3', label: '3 × 3 in', factor: 1.45, note: 'Square kiss-cut.' },
    ],
    stocks: [
      { id: 'white-vinyl', label: 'White vinyl', factor: 1 },
      { id: 'clear', label: 'Clear vinyl', factor: 1.25 },
    ],
    // Kiss-cut vinyl singles near UPrinting ~$0.35 at 100.
    base: { 50: 22, 100: 34, 250: 65, 500: 105 },
    specs: [
      ['Sizes', '2 × 2 in or 3 × 3 in'],
      ['Cut', 'Kiss-cut on a backing sheet'],
      ['Bleed', '0.0625 in past the cut'],
      ['File types', 'PDF, PNG, or JPG'],
    ],
    copy: [
      'Sticker printing here is a kiss-cut square on white or clear vinyl. The cut is the square you select. Extend the artwork slightly past that square so the edge stays filled.',
      'Use these stickers for product labels, packaging seals, giveaways, promo handouts, jars, bags, and short-run brand applications that need a clean peel-and-apply finish.',
      'For a shape that is not a square, use the order notes and upload a PDF with a path named Cut. The price shown is for the square sizes.',
    ],
    faqs: [
      ['What sticker sizes can I order from the price list?', '2 × 2 in and 3 × 3 in kiss-cut squares.'],
      ['Can I upload a logo?', 'Yes. A PDF or a PNG with a transparent background works. Clear vinyl shows whatever is behind the sticker, so do not leave a white box in the file unless you want one.'],
      ['Do you ship stickers?', 'Yes, to U.S. addresses.'],
    ],
  },
  {
    slug: 'banners',
    name: 'Banners',
    h1: 'Banner printing, shipped nationwide',
    title: 'Vinyl Banner Printing | Stevdan Graphics',
    description:
      'Order vinyl banner printing in 2 × 4 or 3 × 6 sizes with hems and grommets. Upload your file, then ship nationwide or pick up in Hicksville.',
    blurb: '2 × 4 ft and 3 × 6 ft vinyl banners with hems and grommets.',
    color: '#3f4d22',
    sizes: [
      { id: '2x4', label: '2 × 4 ft', factor: 1, note: 'Hem and grommets included.' },
      { id: '3x6', label: '3 × 6 ft', factor: 1.8, note: 'Hem and grommets included.' },
    ],
    stocks: [
      { id: '13oz', label: '13 oz vinyl', factor: 1 },
    ],
    // 13 oz vinyl with hem/grommets near UPrinting 2×4 / 3×6.
    base: { 1: 22, 2: 42, 5: 98 },
    specs: [
      ['Sizes', '2 × 4 ft or 3 × 6 ft'],
      ['Material', '13 oz vinyl'],
      ['Finish', 'Hem and grommets'],
      ['Resolution', '100–150 ppi at full size'],
    ],
    copy: [
      'Banner printing is 13 oz vinyl with a hem and grommets. A 2 × 4 ft banner is the smaller size. 3 × 6 ft is the larger one. Keep type 1 in inside the edge so the hem does not cut through letters.',
      'This page fits contractor site banners, storefront promotions, church and school events, grand openings, and trade or festival signage that has to read from a distance and ship anywhere in the U.S.',
      'Upload a PDF or a wide JPG. 100 pixels per inch at full size is enough for a banner people see from a few feet away.',
    ],
    faqs: [
      ['What banner sizes do you print?', '2 × 4 ft and 3 × 6 ft.'],
      ['Are grommets included?', 'Yes. Hems and grommets are part of both sizes.'],
      ['How should the file be set up?', 'Build it at the finished size, keep type 1 in inside the edge, and upload a PDF or JPG.'],
    ],
  },
  {
    slug: 'stationery',
    name: 'Stationery',
    h1: 'Stationery printing, shipped nationwide',
    title: 'Letterhead Printing | Stevdan Graphics',
    description:
      'Order custom letterhead printing online on business writing paper. Upload your file or start from a layout, then ship nationwide or pick up locally.',
    blurb: 'Letterhead on 8.5 × 11 in, with a layout or your file.',
    color: '#5c4a3a',
    sizes: [
      { id: 'letter', label: '8.5 × 11 in letterhead', factor: 1, note: 'Flat letterhead. No bleed required if color does not touch the edge.' },
    ],
    stocks: [
      { id: '70lb', label: '70 lb writing', factor: 1 },
      { id: '24lb', label: '24 lb writing', factor: 0.9 },
    ],
    // Letterhead writing stock near national online stationery rates.
    base: { 100: 38, 250: 68, 500: 112 },
    specs: [
      ['Size', '8.5 × 11 in'],
      ['Stock', '70 lb or 24 lb writing'],
      ['Ink', 'Your layout or an uploaded file'],
      ['File types', 'PDF, PNG, or JPG'],
    ],
    copy: [
      'Stationery printing on this page is letterhead. Use a layout for a name and address block, or upload a letterhead file. If the design does not run off the edge, you do not need bleed.',
      'Matching envelopes can be described in the order notes. The price shown is for the letterhead only.',
    ],
    faqs: [
      ['Is this letterhead or a full stationery set?', 'The price is for letterhead. Write envelope counts in the order notes and we will confirm that part before printing.'],
      ['Can I upload letterhead art?', 'Yes. PDF is the best file. PNG and JPG also work.'],
      ['Do you ship stationery?', 'Yes, to U.S. addresses. You can also pick the job up at 459 S Broadway, Hicksville, NY 11801.'],
    ],
  },
  {
    slug: 'window-graphics',
    name: 'Window graphics',
    h1: 'Window graphics, shipped nationwide',
    title: 'Window Graphic Printing | Stevdan Graphics',
    description:
      'Order custom window graphic printing for storefront glass. Upload artwork for clear film or white vinyl, then ship nationwide or pick up locally.',
    blurb: 'Storefront and window graphics, printed for the glass.',
    color: '#243b8f',
    sizes: [
      { id: '24x36', label: '24 × 36 in panel', factor: 1, note: 'One panel. Say the window size in the notes if it is different.' },
      { id: '48x36', label: '48 × 36 in panel', factor: 1.8, note: 'A wider storefront panel.' },
    ],
    stocks: [
      { id: 'clear', label: 'Clear window film', factor: 1 },
      { id: 'white', label: 'White vinyl', factor: 0.92 },
    ],
    // Single-panel window film near national large-format panel quotes.
    base: { 1: 42, 2: 76, 4: 135 },
    specs: [
      ['Shipping', 'Nationwide in the United States'],
      ['Use', 'Storefront and window graphics'],
      ['File', 'PDF or PNG, with the finished panel size'],
      ['Install notes', 'Write the window size in the order notes'],
    ],
    copy: [
      'Window graphics ship nationwide: custom film and vinyl for storefront glass, plus signage and posters.',
      'Use them for store hours, temporary promotions, privacy bands, salon branding, office logos, and seasonal offers that need to install directly on the glass instead of behind it.',
      'Upload the artwork or start from a layout. Ground shipping is $8.95, and free when the print total is $75 or more.',
    ],
    faqs: [
      ['Do you print window graphics?', 'Yes. Clear film and white vinyl for storefront glass, plus matching banners and posters when the job needs more than one piece.'],
      ['Can I pick them up?', 'Yes. Pickup at our Hicksville facility: Stevdan Graphics, Inc., 459 S Broadway, Hicksville, NY 11801. Call (646) 796-8947.'],
      ['What file should I upload?', 'A PDF or PNG at the panel size. Put the real window width and height in the notes.'],
    ],
  },
  {
    slug: 'packaging',
    name: 'Packaging',
    h1: 'Custom packaging, shipped nationwide',
    title: 'Custom Packaging Printing | Stevdan Graphics',
    description:
      'Order custom packaging printing for mailers, sleeves, and branded boxes. Upload a dieline or measurements, then ship nationwide or pick up locally.',
    blurb: 'Custom packaging and corporate marketing pieces.',
    color: '#6b3f1f',
    sizes: [
      { id: 'mailer', label: 'Mailer box', factor: 1, note: 'Write the length, width, and depth in the notes.' },
      { id: 'sleeve', label: 'Sleeve', factor: 0.8, note: 'A slip sleeve. Include the flat dieline if you have one.' },
    ],
    stocks: [
      { id: 'c1s', label: 'Coated board', factor: 1 },
      { id: 'kraft', label: 'Kraft board', factor: 1.05 },
    ],
    // Short-run mailers/sleeves near UPrinting custom packaging entry tiers.
    base: { 50: 88, 100: 145, 250: 265 },
    specs: [
      ['Shipping', 'Nationwide in the United States'],
      ['Products', 'Custom packaging and corporate print'],
      ['File', 'PDF with a dieline, or a layout on this page'],
      ['Quantity', 'Priced for 50, 100, or 250'],
    ],
    copy: [
      'Custom packaging sits next to cards, brochures, and labels so a brand can match the box, the sticker, and the insert.',
      'Use this page for mailer boxes, sleeves, branded inserts, launch kits, retail sets, and repeat runs that need the packaging and the supporting print pieces to look like one system.',
      'Upload a dieline if you have one. If you do not, choose a mailer or a sleeve and put the measurements in the notes. The facility confirms the structure before printing.',
    ],
    faqs: [
      ['Do you print packaging?', 'Yes. Mailers, sleeves, and branded inserts print in Hicksville. Send a dieline or write the size in the notes.'],
      ['Where is pickup?', 'Pickup at our Hicksville facility: Stevdan Graphics, Inc., 459 S Broadway, Hicksville, NY 11801. Phone (646) 796-8947.'],
      ['Can I upload my own dieline?', 'Yes. PDF is the right file. Name the cut path Cut.'],
    ],
  },
]

export const guides = [
  {
    slug: 'print-ready-pdf',
    title: 'How to Make a Print-Ready PDF',
    h1: 'How to make a print-ready PDF',
    description:
      'Make a print-ready PDF with bleed, embedded fonts, 300 ppi images, and CMYK color before you upload it to Stevdan Graphics.',
    lede: 'A print-ready PDF is the file a press can print without guessing. These are the checks that stop the usual reprints.',
    steps: [
      ['Set the page to the trim size plus bleed', 'Add 0.125 in on every edge. A 3.5 × 2 in card becomes 3.75 × 2.25 in.'],
      ['Keep type inside the safe zone', 'Stay 0.125 in inside the trim. On a banner, stay 1 in inside the hem.'],
      ['Embed or outline fonts', 'Outlined type cannot be replaced by a different font on the press.'],
      ['Use 300 ppi images at finished size', 'Posters can be 150 ppi. Banners can be 100 ppi. A screen-sized logo will look soft.'],
      ['Export PDF in CMYK when you can', 'RGB files still print, and the color will shift. See the CMYK guide.'],
    ],
  },
  {
    slug: 'business-card-bleed',
    title: 'Business Card Size and Bleed',
    h1: 'Business card size and bleed',
    description:
      'U.S. business cards finish at 3.5 × 2 in. See the bleed file size, the safe zone, and which file to upload before you order.',
    lede: 'The standard U.S. business card finishes at 3.5 × 2 inches. The file you upload is larger than that, because the cut needs a margin.',
    steps: [
      ['Finished size', '3.5 × 2 in. That is the card after it is cut.'],
      ['Bleed size', '3.75 × 2.25 in. That extra 0.125 in on each side is cut off.'],
      ['Safe zone', 'Keep names and phone numbers 0.125 in inside the 3.5 × 2 in trim.'],
      ['Resolution', '300 pixels per inch at 3.75 × 2.25 in is 1125 × 675 pixels.'],
    ],
  },
  {
    slug: 'postcard-sizes',
    title: 'Postcard Sizes for USPS Card Postage',
    h1: 'Postcard sizes for USPS card postage',
    description:
      'See which postcard sizes qualify for USPS First-Class Mail card postage, and which larger sizes mail as a letter instead.',
    lede: 'A card only gets postcard postage when it fits the USPS size and thickness rules. Bigger is still printable. It just mails at a different price.',
    steps: [
      ['Minimum', '3.5 in high, 5 in long, and 0.007 in thick. It has to be rectangular.'],
      ['Maximum for card postage', '4.25 in high, 6 in long, and 0.016 in thick. Length is the side parallel to the address.'],
      ['4 × 6 in', 'This fits the height and length maximum. Thickness still has to stay at or under 0.016 in.'],
      ['5 × 7 in', 'This is too tall and too long for card postage. USPS charges letter or flat postage.'],
      ['Source', 'USPS Domestic Mail Manual, cards claimed at card prices. Rules can change, so confirm with USPS before a mailing.'],
    ],
  },
  {
    slug: 'cmyk-vs-rgb',
    title: 'CMYK vs RGB for Print Files',
    h1: 'CMYK vs RGB for print files',
    description:
      'Print files should be CMYK. RGB is for screens, and bright screen colors shift when that RGB logo is printed on paper stock.',
    lede: 'Screens mix red, green, and blue light. A press lays down cyan, magenta, yellow, and black ink. The same logo can look brighter on a screen than on paper.',
    steps: [
      ['RGB', 'Use RGB for websites and phones. Bright blues and greens can be outside what ink can make.'],
      ['CMYK', 'Use CMYK for print PDFs. The file is closer to the ink mix before it reaches the press.'],
      ['What we do with an RGB upload', 'We can print it. Expect bright screen colors to look a little deeper and duller on paper.'],
      ['Black type', 'Build small black type as black only, not as a mix of cyan, magenta, yellow, and black. A four-color black can look blurry.'],
    ],
  },
  {
    slug: 'banner-sizes',
    title: 'Banner Size Guide',
    h1: 'Banner size guide',
    description:
      'Choose a 2 by 4 foot or 3 by 6 foot vinyl banner, set the file at 100 ppi, and keep type 1 inch inside the hem and grommets.',
    lede: 'The priced banners are 2 by 4 feet and 3 by 6 feet. A custom size can be written in the notes and is confirmed before printing.',
    steps: [
      ['2 by 4 feet', 'A table banner or a small storefront. At 100 pixels per inch the file is 2400 by 4800 pixels.'],
      ['3 by 6 feet', 'The larger size on the price list. At 100 pixels per inch the file is 3600 by 7200 pixels.'],
      ['Hem and grommets', 'Keep type about 1 inch inside the edge. The hem and grommets take that border.'],
      ['Material', 'The priced banners are 13 oz vinyl with a hem and grommets.'],
      ['Order', 'Open the banner page, pick a size, and upload the file or start from an example.'],
    ],
  },
  {
    slug: 'window-graphic-install',
    title: 'Window Graphic Installation',
    h1: 'How to install a window graphic',
    description:
      'Measure the glass, clean it, and apply clear film or white vinyl from the center out. Installation is done at the storefront.',
    lede: 'The film ships to you. Putting it on the glass is a separate step at the storefront. Measure the pane, not the whole building.',
    steps: [
      ['Measure the glass', 'Width and height of the pane. The priced panels are 24 by 36 inches and 48 by 36 inches.'],
      ['Clear film or white vinyl', 'Clear film leaves the window visible around the print. White vinyl reads like a solid sign on the glass.'],
      ['Clean the glass', 'Wash the pane and let it dry. Dust under the film shows up as a bubble.'],
      ['Apply it', 'Start at the center and smooth toward the edges. A squeegee pushes out the water or the air.'],
      ['File', 'A PNG with a real transparent background, or a PDF. A JPG will print its background as white.'],
    ],
  },
  {
    slug: 'matte-vs-gloss',
    title: 'Matte vs Gloss Paper',
    h1: 'Matte vs gloss paper',
    description:
      'Matte paper hides glare. Gloss paper makes photos look brighter. The size of the piece does not change, only the surface.',
    lede: 'Matte and gloss are surfaces, not different sizes. Pick matte when people handle the piece. Pick gloss when the photograph matters more.',
    steps: [
      ['Matte', 'Little shine. Fingerprints and glare show less. Photos look softer than they do on gloss.'],
      ['Gloss', 'Shiny. Photographs and solid colors look brighter. Lights reflect off the sheet.'],
      ['Cards', 'Both are available on 16 pt cardstock. 32 pt is the thick card. Spot UV adds shine on part of a card.'],
      ['Flyers and posters', 'Flyers use 100 lb text in gloss or matte. Posters use satin or gloss. Satin is the quieter poster surface.'],
      ['The file', 'The same PDF prints on either surface. You do not rebuild the file when you change the stock.'],
    ],
  },
  {
    slug: 'brochure-folds',
    title: 'Brochure Folds and Panel Layout',
    h1: 'Brochure folds and panel layout',
    description:
      'Choose half-fold, tri-fold, or Z-fold for a brochure, set panel sizes correctly, and keep type out of the fold and trim before you upload.',
    lede: 'A brochure is a flat sheet that folds into panels. The fold you pick changes how the panels stack, and that changes the file layout.',
    steps: [
      ['Half-fold', 'One fold down the middle. Four panels total: front, inside left, inside right, and back. Good for a menu card or a short offer.'],
      ['Tri-fold', 'Two parallel folds. Six panels. The right panel usually tucks in first, so that panel is a hair narrower than the others.'],
      ['Z-fold', 'Two parallel folds that accordion. All panels can share the same width. Easy to open on a counter.'],
      ['Safe zones', 'Keep type at least 0.125 in from the trim and about 0.125 in away from each fold line so words are not crushed.'],
      ['Order path', 'Start on the brochure or flyer product page. Put the fold name in the notes so the press knows how to finish it.'],
    ],
  },
  {
    slug: 'print-quantity-planning',
    title: 'How Many Prints to Order',
    h1: 'How many prints to order',
    description:
      'Plan print quantity by use case, reorder speed, and unit price. See when 100, 250, 500, or 1,000 pieces makes sense for a business.',
    lede: 'Quantity is a business decision, not a design decision. Order enough for the campaign, then reorder the same job when the stack runs low.',
    steps: [
      ['Cards', '100 is a first run for a new name. 250 or 500 fits a team that hands cards out weekly. 1,000 is for a trade show or a large staff.'],
      ['Flyers and menus', 'Count the seats, the handouts, or the weeks the offer lasts. A restaurant often reprints menus when prices change.'],
      ['Mailers', 'Match the list size. A 500-piece postcard run is wasted if the mailing list is 120 addresses.'],
      ['Unit price', 'Larger quantities drop the price per piece on this site. That only helps if you will actually use the extras.'],
      ['Reorder', 'Save the design on the product page, then order again later. Upload the file again; the browser does not store the PDF.'],
    ],
  },
  {
    slug: 'eddm-direct-mail',
    title: 'EDDM and Direct Mail Print Sizes',
    h1: 'EDDM and direct mail print sizes',
    description:
      'See which postcard and flyer sizes work for USPS Every Door Direct Mail and First-Class mailings before you print a neighborhood drop.',
    lede: 'Direct mail fails when the piece is the wrong size for the postage class. Print the piece that matches the mailing plan, then hand it to USPS or your mailer.',
    steps: [
      ['EDDM basics', 'Every Door Direct Mail goes to every address on a carrier route. You do not need a named list. USPS has its own size and weight rules for EDDM flats.'],
      ['Common EDDM sizes', 'Many shops use oversized cards such as 6.25 × 9 in or 8.5 × 11 in flats. Confirm the current USPS EDDM size chart before you lock art.'],
      ['First-Class postcards', 'A 4 × 6 in card can qualify for postcard postage when thickness stays in range. A 5 × 7 usually mails as a letter.'],
      ['What Stevdan prints', 'Order postcards or flyers on this site. Write EDDM or First-Class in the notes if postage class matters to the layout.'],
      ['Mailing is separate', 'We print and ship the stack to you or your mail house. Postage, addressing, and USPS drop are not included in the print price.'],
    ],
  },
]

export const productGuideMap = {
  'business-cards': ['business-card-bleed', 'print-ready-pdf', 'matte-vs-gloss', 'print-quantity-planning'],
  postcards: ['postcard-sizes', 'eddm-direct-mail', 'print-ready-pdf', 'print-quantity-planning'],
  'die-cut-postcards': ['postcard-sizes', 'print-ready-pdf', 'matte-vs-gloss'],
  flyers: ['print-ready-pdf', 'brochure-folds', 'matte-vs-gloss', 'print-quantity-planning'],
  posters: ['print-ready-pdf', 'matte-vs-gloss', 'print-quantity-planning'],
  stickers: ['print-ready-pdf', 'print-quantity-planning'],
  banners: ['banner-sizes', 'print-ready-pdf', 'print-quantity-planning'],
  stationery: ['print-ready-pdf', 'cmyk-vs-rgb', 'matte-vs-gloss'],
  'window-graphics': ['window-graphic-install', 'print-ready-pdf', 'banner-sizes'],
  packaging: ['print-ready-pdf', 'print-quantity-planning', 'matte-vs-gloss'],
}

export const shopNav = [
  ['/c/cards.html', 'Cards'],
  ['/c/stationery.html', 'Stationery'],
  ['/c/marketing.html', 'Marketing'],
  ['/c/signs.html', 'Signs'],
  ['/c/stickers.html', 'Stickers'],
]
