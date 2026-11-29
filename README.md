# STEVDAN PRINTS

Custom printing store for [stevdanprints.com](https://stevdanprints.com). Stevdan Prints is Stevdan Graphics, Inc. at 459 S Broadway, Hicksville, NY 11801. A customer chooses a product, picks a layout or uploads a file, then picks the job up or ships it.

```bash
npm ci
npm run dev
```

The dev server listens on port 5173. `npm run build` writes the static site to `dist/`.

Vercel uses `vercel.json`: install with `npm ci`, build with `npm run build`, and publish `dist`. Import this GitHub repository in Vercel and add `stevdanprints.com` under Domains.

Order confirmation mail is sent by `api/order.js` through Resend. In the Vercel project, set `RESEND_API_KEY`. The from address is `Stevdan Graphics <orders@stevdanprints.com>` unless `RESEND_FROM` is set. The shop copy goes to `gstevdan@gmail.com` unless `ORDER_INBOX` is set. A test copy also goes to `stevdanprintweb@gmail.com` unless `WEBSITE_INBOX` is set. Resend will refuse the mail until `stevdanprints.com` is verified on that Resend account. Do not commit the key.

Page copy is generated from `src/data/catalog.js` by `npm run generate`. Prices in that file are the shop's starting prices.
