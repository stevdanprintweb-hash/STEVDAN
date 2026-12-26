# STEVDAN PRINTS

Custom printing store for [stevdanprints.com](https://stevdanprints.com). Stevdan Prints is Stevdan Prints, Inc. at 459 S Broadway, Hicksville, NY 11801. A customer chooses a product, picks a layout or uploads a file, then picks the job up or ships it.

## Run locally

```bash
npm ci
npm run dev
```

The default Vite port is 5173. `npm run build` writes the static site to `dist/`. Local `/api/*` routes are served by the Vite middleware.

## Cloud backend

Checkout posts orders to `/api/orders`. Accounts, proof actions, file uploads, and the admin dashboard use the same store.

| Env var | Purpose |
|---|---|
| `REDIS_URL` or `KV_REST_API_URL` + `KV_REST_API_TOKEN` | Durable order/account/admin CMS database (Redis Cloud / Upstash). Required for admin saves to stick. |
| `BLOB_READ_WRITE_TOKEN` | Artwork, proof files, and admin product/homepage image uploads (Vercel Blob) |
| `RESEND_API_KEY` | Order confirmation + facility/customer email notifications |
| `RESEND_FROM` | Verified Resend from-address (default `Stevdan Prints <hello@stevdanprints.com>`) |
| `PROOF_INBOX` | Facility inbox for proof + new-order copies |
| `ADMIN_USERNAME` + `ADMIN_PASSWORD` | Admin dashboard login at `/admin.html` (password min 8 chars) |
| `STAFF_API_KEY` | Optional API fallback / simple ops console (`/ops.html`) |
| `STRIPE_SECRET_KEY` | Live card checkout |

Live storefront overlays come from `GET /api/cms` (homepage + product name/blurb/image/enabled) and `GET /api/prices` (qty bases + shipping).

`GET /api/health` reports readiness. `/platform.html` shows the same checks in the UI. Until KV is connected, the API still accepts orders in an ephemeral process store and the browser keeps a backup ticket.

## Order path

1. Open a priced product page (for example `/business-cards.html`).
2. Upload a PDF/PNG/JPG, use the browser design tool, or pick options, then add to cart.
3. Create an account or sign in on `/account.html`.
4. Checkout with cash on delivery or cash at pickup.
5. Keep the job ticket on `/order.html` and track it on `/order-status.html`.

## Pricing

Live qty bases in `src/data/catalog.js` are benchmarked against UPrinting and VistaPrint market rates for standard stocks (business cards, postcards, flyers, banners, stickers, and the rest of the priced catalog). Admin can still override them from `/admin.html`.

## Shop paths

- Homepage leads with product visuals, goals, and industry starter kits.
- `/shop.html` organizes the catalog by product, goal, and industry.
- `/kits/` holds labeled design-example starter kits (not published client case studies).
- `/cases/` holds facility work examples plus a permission form for real customer case studies.
- `/admin.html` is the facility CMS — sign in with `ADMIN_USERNAME` / `ADMIN_PASSWORD` to manage orders, products, sizes, materials, categories, pictures, work examples, homepage copy, prices, and shipping.
- `/platform.html` covers cloud backend status; `/ops.html` is a simple optional staff-key form.
- Local intent pages: Hicksville pickup, faster Long Island printing, NYC commercial shipping.

## SEO notes

- `npm run generate` rebuilds pages, `public/sitemap.xml`, and `public/robots.txt`.
- Thin far-region New York pages stay live but are `noindex` and omitted from the sitemap.
- Page copy is generated from `src/data/catalog.js` by `npm run generate`.

Vercel uses `vercel.json`: install with `npm ci`, build with `npm run build`, and publish `dist`. Root `/api` serverless functions stay available beside the static output.
