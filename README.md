# NOXXO — store (Node.js, zero dependencies)

A complete, running e-commerce site for NOXXO: bilingual Arabic/English (RTL/LTR),
EGP pricing, product catalog, cart, cash-on-delivery checkout with governorate
shipping, order tracking, and an admin dashboard for products, orders, stock,
shipping fees, discount codes, subscribers and settings.

## Quick start

```bash
cd noxxo
node server.js          # http://localhost:3000
PORT=8080 node server.js
```

Requirements: Node.js 18.17 or newer. No `npm install` — there are no dependencies.

First visit to `/admin` asks you to create the dashboard password. Nothing else is
needed to start selling.

Environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `NOXXO_DATA_DIR` | `./data` | Where `db.json` and backups live (put this on a persistent disk) |
| `ADMIN_PASSWORD` | — | If set, overrides the password stored in the dashboard |

## Managing products

`/admin/products` → **منتج جديد / New product**

- Arabic and English name and description (the store shows Arabic by default).
- Price and optional compare-at price, in EGP.
- Category, badge (new / best seller), active toggle.
- Sizes with stock per size — this is the inventory the checkout enforces.
- Colours with name + hex.
- Images: upload JPG/PNG/WebP (1200×1600 works best). The first image is the main one.

Delete a product with the Delete button, or just untick "active" to hide it while
keeping its history.

The 8 products that ship with the site are placeholders (marked "PLACEHOLDER" in the
image). Replace them before launch: edit each one, upload real photos, set real prices
and stock, or delete it.

## Managing orders

`/admin/orders` lists every order. Open one to see items, customer, address, totals
and the full status history.

Statuses: pending → confirmed → packed → shipped → delivered, plus cancelled and
returned. Changing the status adds a line to the customer's tracking timeline.
Cancelling (or returning) an order returns its items to stock automatically.
Each order has a printable sheet (`طباعة`) for the courier.

No email or SMS is sent automatically — connect a notification service before relying
on it. Orders appear in the dashboard only.

## Shipping

`/admin/shipping` holds all 27 governorates with a fee and a delivery window. The
values that ship with the site are starting values, not negotiated rates — set your
real ones. You can also switch a governorate off, and set a free-shipping threshold.

## Payments

- **Cash on delivery** works out of the box (`/admin/settings`).
- **Online payment (Paymob)** is wired but off: it needs a merchant account in
  NOXXO's name, then API key, integration ID, iframe ID and HMAC secret in
  `/admin/settings`. Until then the checkout shows it as unavailable instead of
  failing. The Paymob code path has not been run against a live account.

## Data, backups

Everything lives in `data/db.json`. Every save rotates a copy into
`data/backups/` (last 30). To back up, copy the `data` folder. To reset the store,
stop the server and delete `data/db.json` — it reseeds with the placeholder catalog.

## Tests

```bash
node scripts/smoke.mjs
```

Starts a throwaway server on a temp database and runs 70 end-to-end checks
(storefront, cart, checkout, stock, tracking, admin, CSRF, i18n, assets).

## Deploying

Any host that runs Node: a VPS with `systemd`/PM2, Render, Railway, Fly.io.

1. Upload the folder (no build step).
2. Run `node server.js` with `PORT` set by the host.
3. Mount a persistent disk and set `NOXXO_DATA_DIR` to it — otherwise orders are lost
   on redeploy.
4. Put it behind HTTPS (the host or Caddy/nginx) and point the domain at it.

## Before publishing — checklist

1. Replace the 8 placeholder products: real photos, names, descriptions, prices, stock.
2. Set real shipping fees per governorate and the delivery windows.
3. Set the WhatsApp number, email and Instagram handle in Settings.
4. Turn off the demo banner in Settings.
5. Set a strong dashboard password (and keep it private).
6. Confirm the size-guide measurements match your supplier's actual garments.
7. Merchant account + Paymob keys if you want online payment.
8. Courier account (Bosta, Mylerz, Aramex, …) — orders are currently handed over manually.
9. Notification channel for new orders (email/SMS/WhatsApp).
10. Domain, HTTPS, and a business email.
11. Legal: commercial registration / tax card for online selling in Egypt, and a
    return address.
12. Analytics and a Facebook/Instagram pixel if you will run ads.

## Structure

```
server.js            HTTP server, routing, order creation, admin auth
lib/data.js          seed data (categories, placeholder products, governorates)
lib/store.js         JSON store with atomic writes and backups
lib/i18n.js          all Arabic/English copy
lib/pages.js         storefront pages
lib/admin.js         dashboard pages
lib/layout.js        shell, header, footer, product card
lib/cart.js          cart cookie + pricing
lib/shipping.js      governorate fees
lib/payments.js      COD + Paymob adapter
public/css, public/js, public/img, public/fonts
scripts/smoke.mjs    end-to-end tests
```

Copy lives in `lib/i18n.js` as `[arabic, english]` pairs — edit text there without
touching the layout.

## Order notifications

Nothing is sent until you fill this in (`/admin/settings` → إشعارات الأوردرات):

- **Email**: SMTP host, port, user, password, and the address that should receive
  order alerts. Any mailbox provider works (Hostinger, Google Workspace, Zoho…).
  Port 465 = SSL (tick the box), port 587 = STARTTLS (leave it unticked).
- **Webhook**: paste a URL and every new order is POSTed to it as JSON
  (`event: "order.created"` plus the order). Works with Slack/Discord/Zapier/Make
  incoming webhooks; an optional secret is sent as `X-NOXXO-Secret`.

The **ابعت تجربة / Send test** button sends a sample order to whichever channels
are configured and shows the result, so credentials can be checked without placing
a real order. Every attempt is logged at the bottom of the settings page. A broken
channel never blocks checkout: the order is saved first, then notifications are
attempted with an 8-second timeout.

## Test suite

```bash
node scripts/smoke.mjs        # 70 checks: routes, cart, checkout, stock, admin, i18n
node scripts/audit.mjs        # 62 checks in real Chrome: mobile 390x844, clicks, AJAX cart,
                              #   size/colour selection, live shipping, COD order, nav, gallery
node scripts/test-notify.mjs  # 13 checks: SMTP + webhook delivery against local test servers
```

`audit.mjs` writes screenshots to `/downloads/shots/audit/`.

## Conversion + business operations (latest)

Storefront: product highlights and fabric/fit/care specs, COD chips, trust strips, coupon field with live
validation, quantity offer (2+ pieces = 10% off, editable in Settings → Offers), sticky mobile buy bar,
sticky mobile checkout bar with the live total, WhatsApp support button and product/order WhatsApp links,
related products, canonical/OG/Twitter meta, Product + BreadcrumbList + Organization JSON-LD, sitemap with
lastmod, Meta pixel (loads only when an id is set), and a Meta product catalog feed at `/feed/facebook.csv`.
First-touch UTM parameters are stored on every order so ad spend can be traced to sales.

Dashboard: `/admin/reports` (total sales, order count, average order value, best sellers, revenue by day and
month, cancelled/returned counts and value, status counters), order list with phone, address, shipping fee and
payment method, order detail with colour, bundle/coupon lines, ad attribution and a one-click WhatsApp order
confirmation, product photo reordering, and seven order statuses (new, confirmed, preparing, shipped,
delivered, cancelled, returned).

Nothing fake: compare prices are empty across the seed catalogue, reviews stay an empty state until real ones
exist, and the pixel/WhatsApp/notification channels render only when real credentials are present.

## Tests

- `node scripts/smoke.mjs` — 75 checks: pages, cart, checkout, orders, stock, admin, i18n, assets.
- `node scripts/audit.mjs` — 62 checks in real headless Chrome, desktop 1440 and mobile 390×844 DPR3.
- `node scripts/conv.mjs` — 49 checks: conversion pass, coupons, bundles, SEO, feed, attribution, secrets.
- `node scripts/biz.mjs` — 32 checks: order dashboard, statuses, analytics, WhatsApp confirmation,
  overselling protection under two simultaneous orders, uploads on the persistent disk, credential hygiene.

## Deployment

- `docs/deploy-render-ar.md` — Arabic step-by-step for Render, with the honest cost of the paid tier.
- `docs/deployment-checklist.md` — Arabic checklist for hosting, domain, HTTPS, backups, payments, shipping, legal.
- `docs/photography-spec.md` — bilingual shooting brief for the product photographer.
- `render.yaml` — Render blueprint: Starter instance, 1 GB persistent disk at `/var/data`.

Environment variables for any host:
`NOXXO_DATA_DIR` (orders + database), `NOXXO_UPLOAD_DIR` (product photos), `ADMIN_PASSWORD`, `PORT`.
