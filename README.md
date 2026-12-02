# STEVDAN PRINTS

Custom printing store for [stevdanprints.com](https://stevdanprints.com). Stevdan Prints is Stevdan Graphics, Inc. at 459 S Broadway, Hicksville, NY 11801. A customer chooses a product, picks a layout or uploads a file, then picks the job up or ships it.

## Run locally

```bash
npm ci
npm run dev
```

The default Vite port is 5173. `npm run build` writes the static site to `dist/`.

## Order path

1. Open a priced product page (for example `/business-cards.html`).
2. Upload a PDF/PNG/JPG or pick a design, confirm the live price, add to cart.
3. Create an account or sign in on `/account.html`.
4. Checkout with cash on delivery or cash at pickup.
5. Keep the job ticket on `/order.html` and track it on `/order-status.html`.

Orders and accounts are stored in the browser today. Card billing is not connected yet. Welcome email needs the host env configured for `/api/welcome`.

## Shop paths

- Homepage leads with product visuals, goals, and industry starter kits.
- `/shop.html` organizes the catalog by product, goal, and industry.
- `/kits/` holds labeled design-example starter kits (not published client case studies).
- `/cases/` holds facility work examples plus a permission form for real customer case studies.
- Top product pages include finish compares, use cases, and materials bands.
- `/compare/` ranks stock and size decisions (16pt vs 32pt, matte vs gloss, postcards, banners, vinyl, production speed).
- Local intent pages: Hicksville pickup, faster Long Island printing, NYC commercial shipping.
- Checkout supports cash and a no-charge card test mode; proof approve/change stays in the browser until live proofs connect.

## SEO notes

- `npm run generate` rebuilds pages, `public/sitemap.xml`, and `public/robots.txt`.
- Thin far-region New York pages stay live but are `noindex` and omitted from the sitemap. Indexed local pages stay: Hicksville, Nassau, Suffolk, Queens, Brooklyn, Manhattan, plus the Long Island / NYC / NY hubs.
- Local hubs: `/hicksville.html`, `/nassau-county.html`, `/long-island.html`, `/new-york-city.html`, plus Hicksville product pages under `/hicksville/`.
- Product pages link to matching file guides. Industry pages and kits link products and useful guides.
- PrintShop schema includes Hicksville geo and Long Island / NYC service areas. Keep NAP identical on the site, Google Business Profile, and invoices.
- Experience content lives in `src/data/experience.js` (goals, kits, materials).

Vercel uses `vercel.json`: install with `npm ci`, build with `npm run build`, and publish `dist`. Import this GitHub repository in Vercel and add `stevdanprints.com` under Domains.

Page copy is generated from `src/data/catalog.js` by `npm run generate`. Prices in that file are the shop's starting prices.
