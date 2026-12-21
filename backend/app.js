// Builds the Express app: security headers, CORS, API routes, uploads and
// (when frontend/dist exists) the built React site.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";

import { env } from "./config/env.js";
import { isDbReady } from "./config/db.js";
import { razorpayWebhook } from "./controllers/paymentController.js";
import { shiprocketWebhook, shipwayWebhook } from "./controllers/shippingController.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";
import { apiLimiter } from "./middleware/rateLimiters.js";
import { UPLOAD_DIR } from "./middleware/uploadMiddleware.js";
import abandonedCartRoutes from "./routes/abandonedCartRoutes.js";
import newsletterRoutes from "./routes/newsletterRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import settingsRoutes from "./routes/settingsRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import {
  CSP_REPORT_ONLY,
  indexTemplate,
  renderIndex,
  resolvePage,
  robotsTxt,
  sitemapXml,
  siteUrlFor,
} from "./services/seo.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const FRONTEND_DIST = path.resolve(__dirname, "..", "frontend", "dist");
export const hasFrontendBuild = () => fs.existsSync(path.join(FRONTEND_DIST, "index.html"));

const LOCAL_NETWORK =
  /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/i;

function isAllowedOrigin(origin, req) {
  const value = String(origin || "").replace(/\/+$/, "");
  if (!value) return false;
  if (env.clientUrls.includes(value)) return true;
  if (value === `${req.protocol}://${req.host}`) return true; // same-domain hosting
  return !env.isProd && LOCAL_NETWORK.test(value); // dev: your computer / phone on Wi-Fi
}

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.trustProxy);

  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" }, contentSecurityPolicy: false }));
  app.use(compression());

  app.use(
    "/api",
    cors((req, callback) =>
      callback(null, {
        origin: isAllowedOrigin(req.get("origin"), req),
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        allowedHeaders: ["Content-Type", "Authorization"],
        maxAge: 600,
      }),
    ),
  );

  // While MongoDB is still connecting (or has dropped), the API says so instead of hanging.
  app.use("/api", (req, res, next) => {
    if (isDbReady() || req.path === "/health") return next();
    res.set("Retry-After", "10");
    res.status(503).json({ message: "The shop is starting up. Please try again in a moment." });
  });

  // Razorpay webhook needs the exact raw bytes for its signature, so it goes before express.json().
  app.post("/api/payments/razorpay/webhook", express.raw({ type: "*/*", limit: "1mb" }), razorpayWebhook);

  app.use(express.json({ limit: "200kb" }));

  // Shipway tracking updates (JSON or form). Secret token in the URL — see DEPLOY.md.
  app.post("/api/delivery/updates", express.urlencoded({ extended: true, limit: "1mb" }), shipwayWebhook);
  // Shiprocket tracking updates (JSON). Token in the x-api-key header — see DEPLOY.md.
  app.post("/api/delivery/courier-updates", shiprocketWebhook);
  app.use(express.urlencoded({ extended: false, limit: "200kb" }));

  app.get("/api/health", (req, res) => res.json({ ok: true, db: isDbReady() }));

  app.use("/api", apiLimiter);
  app.use("/api/users", userRoutes);
  app.use("/api/categories", categoryRoutes);
  app.use("/api/products", productRoutes);
  app.use("/api/reviews", reviewRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/coupons", couponRoutes);
  app.use("/api/settings", settingsRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api/carts", abandonedCartRoutes);
  app.use("/api/newsletter", newsletterRoutes);
  app.use("/api", notFoundHandler);

  app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "30d", fallthrough: false }));

  // Search engines and link previews: robots.txt and sitemap.xml come from the server.
  app.get("/robots.txt", (req, res) => {
    res.type("text/plain").send(robotsTxt(siteUrlFor(req)));
  });
  app.get("/sitemap.xml", async (req, res, next) => {
    try {
      res.type("application/xml").set("Cache-Control", "public, max-age=3600").send(await sitemapXml(siteUrlFor(req)));
    } catch (error) {
      next(error);
    }
  });

  // One domain for everything: /api → Express, every other address → the built React shop
  // (run "npm run build" in the project folder to create frontend/dist).
  if (hasFrontendBuild()) {
    // Vite puts hashed files in /assets, so they can be cached for a year.
    app.use(
      "/assets",
      express.static(path.join(FRONTEND_DIST, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }),
    );
    app.use(express.static(FRONTEND_DIST, { index: false, maxAge: env.isProd ? "1h" : 0 }));
    // React Router pages (/bikes, /product/…, /admin…) all load index.html.
    // A missing file such as /logo.png stays a 404 instead of returning the page.
    // Each page gets its own title, description and share tags, and unknown addresses get a real 404.
    app.get(/^(?!\/(api|uploads)(\/|$)).*/, async (req, res, next) => {
      if (path.extname(req.path)) return next();
      try {
        const siteUrl = siteUrlFor(req);
        const page = await resolvePage(req.path, siteUrl);
        res.status(page.status);
        res.set("Cache-Control", "no-cache");
        res.set("Content-Security-Policy-Report-Only", CSP_REPORT_ONLY);
        res.type("html").send(renderIndex(indexTemplate(), page.head, siteUrl));
      } catch (error) {
        next(error);
      }
    });
  } else {
    app.get("/", (req, res) => res.json({ name: `${env.store.name} API`, status: "ok", health: "/api/health" }));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
