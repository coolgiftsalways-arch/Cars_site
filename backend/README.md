# AutoGadgete backend

Node.js + Express 5 + MongoDB (Mongoose). Payments work the same way as the GADGETÉ store:
**Razorpay Payment Links** for online/UPI payment, **Cash on Delivery** with an optional
online advance (e.g. ₹99 to confirm, rest in cash).

## Setup

```bash
cd backend
cp .env.example .env      # fill in MONGO_URI, JWT_SECRET, ADMIN_EMAIL/PASSWORD, Razorpay keys
npm install
npm run seed              # optional: starter categories + products
npm run dev               # http://localhost:5000
```

Run the frontend (`cd frontend && npm run dev`) — Vite proxies `/api` and `/uploads` to port 5000.

### Photos and videos (Cloudinary)

Without Cloudinary keys, uploads are saved in `backend/uploads` — fine for local work.
For deploying, set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`
(cloudinary.com → Dashboard → API Keys). New uploads then go to Cloudinary and the database
stores their `https://res.cloudinary.com/...` URLs. To move files you already uploaded:

```bash
npm run uploads:cloudinary
```

It uploads every `/uploads/...` file that products, categories and past orders use and
rewrites those paths. It is safe to run twice and leaves the local files in place.

## How payment works

1. `POST /api/orders/quote` — cart → live prices for both options (`options.upi`, `options.cod`).
2. `POST /api/orders/checkout` with `paymentMethod: "upi" | "cod"`.
   - **UPI** → stock is reserved and a Razorpay payment link for the full total is created.
   - **COD + `COD_ADVANCE`** → same, but the link is only for the advance; the rest is cash on delivery.
   - **COD without advance** → order placed immediately.
   The response has `paymentUrl` (show it as a QR code + "Pay now" button), `orderId` and `expiresAt`.
3. Payment screen polls `GET /api/orders/:orderId/status` every ~3 s until `placed: true`.
4. Razorpay confirms the payment in three ways (any one is enough):
   - signed browser redirect → `GET /api/payments/callback` → `/order-success?order=…` or `/order-failed`
   - webhook → `POST /api/payments/razorpay/webhook`
   - background sweep every minute (also releases stock of unpaid checkouts after `PAYMENT_WINDOW_MINUTES`)
5. "Go back / change details" → `POST /api/orders/:orderId/cancel-payment`.

Razorpay dashboard → Webhooks: add `https://YOUR-API/api/payments/razorpay/webhook`, events
`payment_link.paid`, `payment_link.expired`, `payment_link.cancelled`, same secret as `RAZORPAY_WEBHOOK_SECRET`.
Set `SERVER_URL` to the public API address so the callback URL is correct.

## API

| Method | Path | Who |
| --- | --- | --- |
| POST | `/api/users/register`, `/api/users/login` | public |
| GET / PATCH | `/api/users/me` | user |
| GET | `/api/users`, PATCH `/api/users/:id/role` | admin |
| GET | `/api/categories?vehicleType=bike\|car\|cycle`, `/api/categories/:slug` | public |
| POST / PATCH / DELETE | `/api/categories[/:id]` (multipart `image`) | admin |
| GET | `/api/products?search=&category=&vehicleType=&minPrice=&maxPrice=&featured=&inStock=&sort=&page=` | public |
| GET | `/api/products/:slug` (product + related) | public |
| GET | `/api/products/admin/all` | admin |
| POST / PATCH / DELETE | `/api/products[/:id]` (multipart `images`) | admin |
| GET / POST | `/api/reviews/product/:productId` | public / user |
| DELETE | `/api/reviews/:id` | owner or admin |
| GET | `/api/payments/config` | public |
| POST | `/api/orders/quote`, `/api/orders/checkout` | public (user optional) |
| GET | `/api/orders/:orderId`, `/:orderId/status`; POST `/:orderId/cancel-payment` | holder of order key |
| GET | `/api/orders/track/:orderNumber` | public |
| GET | `/api/orders/mine` | user |
| GET | `/api/orders/admin`, `/admin/stats`, `/admin/:id` | admin |
| PATCH | `/api/orders/admin/:id` `{ status, courier, awb, trackingUrl, refunded }` | admin |
| POST | `/api/orders/admin/:id/sync-payment`, `/admin/:id/resend-email` | admin |

Auth: send `Authorization: Bearer <token>` (from login/register).
