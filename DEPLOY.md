# Deploying AutoGadgete (shop + API on one domain)

One Node server does everything:

| Address | Served by |
| --- | --- |
| `https://yourdomain.com/api/...` | Express API (`backend/`) |
| `https://yourdomain.com/` and every other page (`/bikes`, `/product/...`, `/admin`) | React shop, built into `frontend/dist` |

Commands, run in the project folder:

```bash
npm run build   # installs backend + frontend packages and builds the shop into frontend/dist
npm start       # starts server.js → API + shop on PORT (default 5000)
```

Try it on your computer first: `npm run build`, then `npm start`, then open http://localhost:5000.
Leave `VITE_API_URL` unset: the shop calls `/api` on its own domain.

## Hostinger (Node.js web app)

1. hPanel → **Websites → Add website → Node.js web app** → connect GitHub → pick the `Cars_site` repo, branch `main`.
2. Settings:
   - **Node.js version:** 20 or newer
   - **Build command:** `build` (the `npm run build` script)
   - **Entry file / start:** `server.js` (or `npm start`)
3. **Environment variables:** add everything from `backend/.env` (or use **Import .env**). Change these for live:

   ```
   NODE_ENV=production
   CLIENT_URL=https://yourdomain.com,https://www.yourdomain.com
   SERVER_URL=https://yourdomain.com
   ```

   Don't set `PORT`; Hostinger gives the app its own. Never commit `backend/.env` to GitHub.
4. Deploy. In the **Runtime logs** you should see `Connected to MongoDB`, `Shop → serving the React build from frontend/dist`
   and `Server running on ...`.
5. Point your domain at the app, and turn on SSL (https).

After a `git push`, use **Deployments → Settings and redeploy** (or auto-deploy) to go live with the new code.

## After it's live

- **MongoDB Atlas → Network Access:** allow the server's IP, or `0.0.0.0/0`.
- **Razorpay → Webhooks:** `https://yourdomain.com/api/payments/razorpay/webhook`
  (events `payment.captured`, `payment.authorized`, `order.paid`, plus the old `payment_link.paid`,
  `payment_link.expired`, `payment_link.cancelled`). Use live keys (`rzp_live_...`).
  The webhook is a backup: the shop also confirms each payment itself.
- **How customers pay (`RAZORPAY_FLOW`):** `link` (default) sends the customer to Razorpay's Payment Link page.
  `popup` opens Razorpay's payment window on the shop's own pay page right after "Pay", with the customer's
  name, mobile and email already filled in and UPI apps first. **Set `popup` only after Razorpay has approved
  your domain** (Dashboard → Account & Settings → Business website details → "Additional Business
  Website/App"). Until then Razorpay blocks every pop-up payment ("attempts from unregistered website").
- **Cloudinary keys must be set.** Without them, uploads go to the server's disk and can be lost on a redeploy.
  Old local photos: run `npm run uploads:cloudinary --prefix backend` once.
- Check https://yourdomain.com/api/health shows `{"ok":true,"db":true}`.

## Meta ads and SEO (do this before spending on ads)

1. **Environment variables** (Hostinger → your Node.js app → Environment variables, or `backend/.env`):
   - `CLIENT_URL=https://autogadgetsshop.in,https://www.autogadgetsshop.in` (used for the sitemap, canonical links and share images; must not be `localhost`).
   - `META_PIXEL_ID` = the numeric Pixel ID from Meta Events Manager.
   - `META_CAPI_TOKEN` = Events Manager → your Pixel → Settings → Conversions API → Generate access token. Keep it secret; never put it in the frontend.
   - `META_TEST_EVENT_CODE` (optional): only while testing, from Events Manager → Test events. **Remove it before the real campaign**, or server events are sent as test traffic only.
   - Set both `META_PIXEL_ID` and `META_CAPI_TOKEN`. The server logs a warning if only one is set.
2. **Redeploy**, then place one small test order (COD is fine). In Events Manager, the Purchase event should show a
   browser and a server source. Both use the same event ID, `purchase_<orderNumber>`, so Meta counts it once.
3. **Business details** in `frontend/src/data/business.js`: fill in `legalName`, `address`, `gstin`,
   `grievanceOfficer`, `grievanceEmail`, and `jurisdiction`. Blank fields are hidden on the policy pages.
   Then redeploy. Check the return (10 days), damage (7 days), refund (7 days) and warranty (6 months) numbers too:
   they must match what you actually do. Have a lawyer or advisor review the policy pages before ads go live.
4. **Google Search Console:** add the property `https://autogadgetsshop.in`, verify it (DNS or HTML tag), then submit
   `https://autogadgetsshop.in/sitemap.xml`. Check `https://autogadgetsshop.in/robots.txt` shows the sitemap line.
5. **Meta domain verification:** in Meta Business settings, add and verify `autogadgetsshop.in` (Brand safety → Domains).
6. **Security headers:** `Content-Security-Policy-Report-Only` is on (`backend/app.js`). It has no `report-uri`, so
   violations appear only in the browser console. Open the shop in Chrome, go through the main pages and checkout,
   and check the DevTools console for "Content Security Policy" messages. If the policy blocks nothing you use, change
   the header name in `backend/app.js` from `Content-Security-Policy-Report-Only` to `Content-Security-Policy`.

## Admin → Settings

UPI discount, Cash on Delivery (on/off, discount, advance), delivery days, shipping charge, max quantity
and the support email / phone / WhatsApp number can be changed in **Admin → Settings**. They take effect
straight away, with no redeploy. The matching variables in `backend/.env` (or Hostinger's environment
variables) are only the starting values: anything saved in the admin panel wins, and each field's
**reset** link goes back to the `.env` value. Razorpay keys, the Meta keys and the admin login stay in `.env`.

## Shipway (couriers + tracking)

1. In Shipway: Profile → Manage Profile → copy the **License Key**. Make sure a pickup warehouse is set as default.
2. Add to the environment variables (Hostinger → your Node.js app → Environment variables, or `backend/.env`):
   `SHIPWAY_EMAIL`, `SHIPWAY_LICENSE_KEY`, and optionally `SHIPWAY_MODE` (`mock` to try the buttons without
   calling Shipway, `create_only` to only add orders, `live` for real courier booking).
3. Optional live tracking push: set `SHIPWAY_WEBHOOK_TOKEN` to a long random text, then in Shipway → Track →
   Tracking Webhooks add `https://autogadgetsshop.in/api/delivery/updates?token=<that text>`.
   Without it the server still checks Shipway every 3 hours (and whenever a customer opens Track Order).
4. Redeploy. In Admin → Orders → open an order:
   - **Send to Shipway** adds the order to Shipway (no charge). Book the courier in Shipway; the AWB shows up here by itself or with **Check now**.
   - **Or book the courier from here** shows couriers with prices and books courier + label + pickup (charges your Shipway wallet).
   - Cancelling the order here cancels it in Shipway too.

## Shiprocket (couriers + tracking)

Works the same way as Shipway — each order goes to **one** of them.

1. In Shiprocket: Settings → API → Configure → **Create an API user** (use a different email from your
   Shiprocket login). Make sure a pickup address is set as primary (Settings → Pickup Addresses).
2. Add to the environment variables: `SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD` (the API user), and optionally
   `SHIPROCKET_MODE` (`mock` / `create_only` / `live`) and `SHIPROCKET_PICKUP_LOCATION` (pickup address nickname).
3. Optional live tracking push: set `SHIPROCKET_WEBHOOK_TOKEN` to a long random text, then in Shiprocket →
   Settings → API → Webhooks set URL `https://autogadgetsshop.in/api/delivery/courier-updates` and that text as the Token.
   Without it the server still checks Shiprocket every 3 hours.
4. Redeploy. In Admin → Orders, click the **eye icon** (or open the order) → **Send to Shiprocket** or
   **Or book the courier from here**.
