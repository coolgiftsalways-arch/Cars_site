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
  (events `payment_link.paid`, `payment_link.expired`, `payment_link.cancelled`). Use live keys (`rzp_live_...`).
- **Cloudinary keys must be set.** Without them, uploads go to the server's disk and can be lost on a redeploy.
  Old local photos: run `npm run uploads:cloudinary --prefix backend` once.
- Check https://yourdomain.com/api/health shows `{"ok":true,"db":true}`.
