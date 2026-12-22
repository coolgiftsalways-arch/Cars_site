// Reads backend/.env once and exposes every setting the server uses.
// Nothing else in the codebase touches process.env directly.
import dns from "node:dns";
import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const str = (name, fallback = "") => {
  const value = process.env[name];
  return value === undefined || value === null ? fallback : String(value).trim();
};

const int = (name, fallback) => {
  const value = Number.parseInt(str(name), 10);
  return Number.isFinite(value) ? value : fallback;
};

const bool = (name, fallback) => {
  const value = str(name).toLowerCase();
  if (!value) return fallback;
  return ["1", "true", "yes", "on"].includes(value);
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const stripSlash = (url) => url.replace(/\/+$/, "");

// WhatsApp number as wa.me wants it: digits only, with country code (10-digit Indian numbers get 91).
const waNumber = (value) => {
  const digits = String(value || "").replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length === 10) return `91${digits}`;
  return digits.length >= 11 && digits.length <= 15 ? digits : "";
};

// Some home/office networks (and Node on Windows) can't look up MongoDB Atlas
// "mongodb+srv://" addresses (error: querySrv ECONNREFUSED). FORCE_PUBLIC_DNS=true
// makes Node ask Google / Cloudflare DNS instead.
if (bool("FORCE_PUBLIC_DNS", false)) dns.setServers(["8.8.8.8", "1.1.1.1"]);

const nodeEnv = str("NODE_ENV", "development");

// CLIENT_URL may list several storefront addresses separated by commas.
const clientUrls = str("CLIENT_URL", "http://localhost:5173")
  .split(",")
  .map((url) => stripSlash(url.trim()))
  .filter(Boolean);

export const env = {
  nodeEnv,
  isProd: nodeEnv === "production",
  isTest: nodeEnv === "test",

  port: int("PORT", 5000),
  trustProxy: int("TRUST_PROXY", 1),

  mongoUri: str("MONGO_URI"),

  jwtSecret: str("JWT_SECRET"),
  jwtExpiresDays: clamp(int("JWT_EXPIRES_DAYS", 7), 1, 90),
  adminEmail: str("ADMIN_EMAIL").toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD ? String(process.env.ADMIN_PASSWORD) : "",

  clientUrls,
  clientUrl: clientUrls[0],
  // Public address of this API. Leave empty to detect it from each request.
  serverUrl: stripSlash(str("SERVER_URL")),

  razorpay: {
    keyId: str("RAZORPAY_KEY_ID"),
    keySecret: str("RAZORPAY_KEY_SECRET"),
    webhookSecret: str("RAZORPAY_WEBHOOK_SECRET"),
    upiOnly: bool("RAZORPAY_UPI_ONLY", false),
    // "popup" (default): the Razorpay payment window opens on our own page with the
    // customer's details already filled in. "link": the older Razorpay Payment Link page.
    // "popup" only works once the shop's domain is approved in Razorpay
    // (Account & Settings -> Business website details); until then Razorpay
    // refuses those payments, so the payment-link page is the default.
    flow: str("RAZORPAY_FLOW", "link").toLowerCase() === "popup" ? "popup" : "link",
    apiUrl: stripSlash(str("RAZORPAY_API_URL", "https://api.razorpay.com/v1")),
  },

  smtp: {
    host: str("SMTP_HOST"),
    port: int("SMTP_PORT", 465),
    user: str("SMTP_USER"),
    pass: process.env.SMTP_PASS ? String(process.env.SMTP_PASS) : "",
    from: str("MAIL_FROM"),
  },

  orderAlertEmail: str("ORDER_ALERT_EMAIL"),

  // Meta Conversions API: reports each real order to Meta from the server (Purchase).
  // Events Manager → your pixel → Settings → Conversions API → Generate access token.
  meta: {
    pixelId: str("META_PIXEL_ID").replace(/\D/g, ""),
    capiToken: process.env.META_CAPI_TOKEN ? String(process.env.META_CAPI_TOKEN).trim() : "",
    testEventCode: str("META_TEST_EVENT_CODE"), // only while testing (Events Manager → Test events)
    apiVersion: str("META_API_VERSION", "v21.0"),
    graphUrl: stripSlash(str("META_GRAPH_URL", "https://graph.facebook.com")),
  },

  // Photo + video storage. Empty = files are kept in backend/uploads.
  cloudinary: {
    cloudName: str("CLOUDINARY_CLOUD_NAME"),
    apiKey: str("CLOUDINARY_API_KEY"),
    apiSecret: process.env.CLOUDINARY_API_SECRET ? String(process.env.CLOUDINARY_API_SECRET) : "",
    folder: str("CLOUDINARY_FOLDER", "autogadgete").replace(/^\/+|\/+$/g, "") || "autogadgete",
  },

  // Shipway (app.shipway.com): sends orders to couriers and keeps tracking up to date.
  shipway: {
    email: str("SHIPWAY_EMAIL"),
    // Shipway → Profile → Manage Profile → License Key
    licenseKey: process.env.SHIPWAY_LICENSE_KEY ? String(process.env.SHIPWAY_LICENSE_KEY).trim() : "",
    // live = real courier booking (charges your Shipway wallet)
    // create_only = only adds the order in Shipway (no courier, no charge)
    // mock = never calls Shipway; fake test data for trying the admin panel
    mode: ["mock", "create_only"].includes(str("SHIPWAY_MODE").toLowerCase()) ? str("SHIPWAY_MODE").toLowerCase() : "live",
    warehouseId: str("SHIPWAY_WAREHOUSE_ID"),
    returnWarehouseId: str("SHIPWAY_RETURN_WAREHOUSE_ID"), // blank = same as warehouse
    carrierId: str("SHIPWAY_CARRIER_ID"), // blank = Shipway's recommended courier
    pickupTime: str("SHIPWAY_PICKUP_TIME", "14:00"),
    officeCloseTime: str("SHIPWAY_OFFICE_CLOSE_TIME", "18:00"),
    webhookToken: str("SHIPWAY_WEBHOOK_TOKEN"),
    itemWeightKg: Number(str("SHIPWAY_ITEM_WEIGHT_KG", "0.5")) || 0.5,
    boxLengthCm: int("SHIPWAY_BOX_LENGTH_CM", 15),
    boxBreadthCm: int("SHIPWAY_BOX_BREADTH_CM", 15),
    boxHeightCm: int("SHIPWAY_BOX_HEIGHT_CM", 10),
  },

  // Shiprocket — log in with an API user (Shiprocket → Settings → API → Create an API user).
  // The parcel defaults are shared with Shipway (SHIPWAY_ITEM_WEIGHT_KG, SHIPWAY_BOX_*).
  shiprocket: {
    email: str("SHIPROCKET_EMAIL"),
    password: process.env.SHIPROCKET_PASSWORD ? String(process.env.SHIPROCKET_PASSWORD).trim() : "",
    // live = real courier booking (charges your Shiprocket wallet)
    // create_only = only adds the order in Shiprocket (no courier, no charge)
    // mock = never calls Shiprocket; fake test data for trying the admin panel
    mode: ["mock", "create_only"].includes(str("SHIPROCKET_MODE").toLowerCase())
      ? str("SHIPROCKET_MODE").toLowerCase()
      : "live",
    pickupLocation: str("SHIPROCKET_PICKUP_LOCATION"), // blank = your primary pickup address
    channelId: str("SHIPROCKET_CHANNEL_ID"), // blank = Shiprocket's "Custom" channel
    courierId: str("SHIPROCKET_COURIER_ID"), // blank = Shiprocket's choice
    webhookToken: str("SHIPROCKET_WEBHOOK_TOKEN"),
  },

  store: {
    name: str("STORE_NAME", "AutoGadgete"),
    supportEmail: str("SUPPORT_EMAIL"),
    supportPhone: str("SUPPORT_PHONE"),
    whatsapp: waNumber(str("WHATSAPP_NUMBER") || str("SUPPORT_PHONE")),

    upiDiscountPercent: clamp(int("UPI_DISCOUNT_PERCENT", 0), 0, 90),
    codEnabled: bool("COD_ENABLED", true),
    // COD orders pay this much online first (to confirm the order), the rest in cash.
    codAdvance: clamp(int("COD_ADVANCE", 0), 0, 100000),
    codDiscountPercent: clamp(int("COD_DISCOUNT_PERCENT", 0), 0, 90),
    upiDelivery: {
      minDays: clamp(int("UPI_DELIVERY_MIN_DAYS", 3), 0, 60),
      maxDays: clamp(int("UPI_DELIVERY_MAX_DAYS", 5), 0, 90),
    },
    codDelivery: {
      minDays: clamp(int("COD_DELIVERY_MIN_DAYS", 5), 0, 60),
      maxDays: clamp(int("COD_DELIVERY_MAX_DAYS", 8), 0, 90),
    },
    shippingFee: clamp(int("SHIPPING_FEE", 0), 0, 100000),
    freeShippingAbove: clamp(int("FREE_SHIPPING_ABOVE", 0), 0, 10000000),
    // Razorpay payment links need at least 15 minutes.
    paymentWindowMinutes: clamp(int("PAYMENT_WINDOW_MINUTES", 30), 16, 24 * 60),
    maxQuantityPerItem: clamp(int("MAX_QUANTITY_PER_ITEM", 10), 1, 100),
  },
};

// Returns { errors, warnings } so server.js can print them.
export function checkEnv() {
  const errors = [];
  const warnings = [];

  if (!env.mongoUri) errors.push("MONGO_URI is missing — paste your MongoDB connection string.");

  if (!env.jwtSecret) errors.push("JWT_SECRET is missing — set it to a long random string.");
  else if (env.jwtSecret.length < 24) errors.push("JWT_SECRET is too short — use at least 24 characters.");

  if (env.adminEmail && env.adminPassword.length > 0 && env.adminPassword.length < 8) {
    errors.push("ADMIN_PASSWORD must be at least 8 characters long.");
  }

  if (!env.razorpay.keyId || !env.razorpay.keySecret) {
    warnings.push("Razorpay keys are not set — online payment is off, only Cash on Delivery is offered.");
  } else if (env.isProd && env.razorpay.keyId.startsWith("rzp_test_")) {
    warnings.push("Razorpay is using TEST keys — no real money will be collected.");
  }

  if (!env.smtp.host || !env.smtp.user || !env.smtp.pass) {
    warnings.push("SMTP is not set — order emails will be skipped (orders still work).");
  }

  const cloud = env.cloudinary;
  const cloudSet = [cloud.cloudName, cloud.apiKey, cloud.apiSecret].filter(Boolean).length;
  if (cloudSet > 0 && cloudSet < 3) {
    errors.push("Cloudinary is half set up — fill in all of CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET (or leave all three empty).");
  } else if (cloudSet === 0 && env.isProd) {
    warnings.push("Cloudinary is not set — uploads are saved on this server's disk. On Render/Railway they disappear on every restart.");
  }

  if (Boolean(env.shipway.email) !== Boolean(env.shipway.licenseKey)) {
    warnings.push("Shipway is half set up — fill in both SHIPWAY_EMAIL and SHIPWAY_LICENSE_KEY.");
  }
  if (Boolean(env.shiprocket.email) !== Boolean(env.shiprocket.password)) {
    warnings.push("Shiprocket is half set up — fill in both SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD.");
  }

  if (Boolean(env.meta.pixelId) !== Boolean(env.meta.capiToken)) {
    warnings.push("Meta Conversions API needs both META_PIXEL_ID and META_CAPI_TOKEN — server-side Purchase tracking is off.");
  }

  if (!env.razorpay.keyId && !env.store.codEnabled) {
    errors.push("No payment method is available: add Razorpay keys or set COD_ENABLED=true.");
  }

  return { errors, warnings };
}

export const isRazorpayConfigured = () => Boolean(env.razorpay.keyId && env.razorpay.keySecret);
export const isCloudinaryConfigured = () =>
  Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
export const isSmtpConfigured = () => Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
