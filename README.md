# Safiranaila Batik

Next.js App Router storefront and protected admin dashboard for Safiranaila Batik.

## Run locally

```bash
npm install
npm run dev
```

The customer storefront is available at [http://localhost:3000](http://localhost:3000).
The admin login is at [http://localhost:3000/admin](http://localhost:3000/admin).
Legacy `/vanilla` URLs redirect to the Next.js storefront at `/`, keeping customer and admin experiences in one application.

## Configure admin access

Copy `.env.example` to `.env.local`, then configure server-only admin credentials and a session secret. Generate a password hash in PowerShell with:

```powershell
node -e 'const { randomBytes, scryptSync } = require("node:crypto"); const salt = randomBytes(16); const hash = scryptSync("replace-with-your-password", salt, 64); console.log(["scrypt", salt.toString("base64url"), hash.toString("base64url")].join("$"));'
```

Put the generated hash in `ADMIN_PASSWORD_HASH`, set `ADMIN_USERNAME` (or `ADMIN_EMAIL`), and set `ADMIN_SESSION_SECRET` to a random secret. Never expose these values with a `NEXT_PUBLIC_` prefix. If the FastAPI service supports admin login, configure `ADMIN_BACKEND_AUTH_PATH` to its login endpoint; server-side scrypt credentials are used when that endpoint is unavailable.

Admin sessions use an HttpOnly, SameSite cookie and expire after eight hours. Admin API routes verify the signed session before allowing changes. When the backend is offline, orders and product changes are saved in this browser's local storage; local-only changes do not synchronize across browsers/devices.

## Backend API contract

Set `NEXT_PUBLIC_API_URL` to the FastAPI base URL. The storefront loads products from `GET /api/produk`, registers customers with `POST /api/pelanggan`, then submits checkout using `POST /api/checkout` with `id_pelanggan`, `kondisi_cuaca`, and an `items` array. The backend generates the WhatsApp link through `GET /api/whatsapp/{id_pesanan}`.

The admin dashboard reads `GET /api/pesanan` and its authenticated server route updates statuses through `PATCH /api/pesanan/{id_pesanan}/status` using the backend statuses `Menunggu DP`, `Diproses`, `Selesai`, or `Dibatalkan`. The frontend maps its payment/production statuses to this API contract. Admin-only `GET /api/admin/analytics` proxies `GET /api/analytics/ringkasan`; the supplied OpenAPI file does not describe that endpoint's response fields, so the existing sales chart continues to derive its data from orders.

The supplied API contract only defines `GET /api/produk`; it does not define product create/update endpoints. Product and stock changes in the admin dashboard therefore remain local until the backend exposes write operations. Offline orders and product changes continue to use this browser's local storage.
