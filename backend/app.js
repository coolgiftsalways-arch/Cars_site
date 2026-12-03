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
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";
import { apiLimiter } from "./middleware/rateLimiters.js";
import { UPLOAD_DIR } from "./middleware/uploadMiddleware.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import userRoutes from "./routes/userRoutes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIST = path.resolve(__dirname, "..", "frontend", "dist");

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
        methods: ["GET", "POST", "PATCH", "DELETE"],
        allowedHeaders: ["Content-Type", "Authorization"],
        maxAge: 600,
      }),
    ),
  );

  // Razorpay webhook needs the exact raw bytes for its signature, so it goes before express.json().
  app.post("/api/payments/razorpay/webhook", express.raw({ type: "*/*", limit: "1mb" }), razorpayWebhook);

  app.use(express.json({ limit: "200kb" }));
  app.use(express.urlencoded({ extended: false, limit: "200kb" }));

  app.get("/api/health", (req, res) => res.json({ ok: true, db: isDbReady() }));

  app.use("/api", apiLimiter);
  app.use("/api/users", userRoutes);
  app.use("/api/categories", categoryRoutes);
  app.use("/api/products", productRoutes);
  app.use("/api/reviews", reviewRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/coupons", couponRoutes);
  app.use("/api/payments", paymentRoutes);
  app.use("/api", notFoundHandler);

  app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "30d", fallthrough: false }));

  // Serve the built React site from the same server when it exists.
  if (fs.existsSync(path.join(FRONTEND_DIST, "index.html"))) {
    app.use(express.static(FRONTEND_DIST, { index: false, maxAge: env.isProd ? "1d" : 0 }));
    app.get(/^(?!\/api(\/|$)).*/, (req, res) => {
      res.set("Cache-Control", "no-cache");
      res.sendFile(path.join(FRONTEND_DIST, "index.html"));
    });
  } else {
    app.get("/", (req, res) => res.json({ name: `${env.store.name} API`, status: "ok", health: "/api/health" }));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
