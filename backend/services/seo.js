// Search engines and link previews (WhatsApp, Facebook, Google) read the HTML the
// server sends, before any JavaScript runs. This file gives every page its own
// <title>, description, canonical and Open Graph tags, plus robots.txt, sitemap.xml
// and the answer to "is this a real page?" (real pages 200, anything else 404).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Product from "../models/Product.js";
import { env } from "../config/env.js";
import { isDbReady } from "../config/db.js";
import { isObjectId } from "../utils/validate.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_INDEX = path.resolve(__dirname, "..", "..", "frontend", "dist", "index.html");

const storeName = () => env.store.name || "AutoGadgete";
const HOME_TITLE = `${storeName()} | Bike, car & cycle accessories in India`;
const HOME_DESCRIPTION =
  "Shop bike, car and cycle accessories online in India: LED lights, angry eyes, projector lights and styling add-ons. Genuine products, fast delivery and a 6-month warranty.";

// Public pages. Keep in step with the routes in frontend/src/App.jsx.
export const PAGES = {
  "/": { title: null, description: HOME_DESCRIPTION, changefreq: "daily", priority: "1.0" },
  "/bikes": {
    title: "Bike Accessories",
    description: "LED lights, angry eyes, projector lights and styling accessories for bikes and scooters in India.",
    changefreq: "weekly",
    priority: "0.9",
  },
  "/cars": {
    title: "Car Accessories",
    description: "LED lights, angry eyes and interior styling accessories for cars in India.",
    changefreq: "weekly",
    priority: "0.9",
  },
  "/cycles": {
    title: "Cycle Accessories",
    description: "LED tail lights, safety lights and riding essentials for cycles in India.",
    changefreq: "weekly",
    priority: "0.9",
  },
  "/shop": {
    title: "Shop All",
    description: "Browse every bike, car and cycle accessory in one place, with UPI and Cash on Delivery options.",
    changefreq: "daily",
    priority: "0.9",
  },
  "/about": {
    title: "About Us",
    description: `About ${storeName()}: smart gadgets, LED lights and everyday accessories for riders and drivers in India.`,
    changefreq: "monthly",
    priority: "0.5",
  },
  "/contact": {
    title: "Contact Us",
    description: `Contact ${storeName()} on WhatsApp, phone or email for orders, delivery and support.`,
    changefreq: "monthly",
    priority: "0.6",
  },
  "/faqs": {
    title: "FAQs",
    description: `Answers about orders, payment, delivery, returns and warranty at ${storeName()}.`,
    changefreq: "monthly",
    priority: "0.6",
  },
  "/privacy-policy": {
    title: "Privacy Policy",
    description: `How ${storeName()} collects, uses and protects your personal information.`,
    changefreq: "yearly",
    priority: "0.3",
  },
  "/terms": {
    title: "Terms & Conditions",
    description: `The terms that apply when you use the ${storeName()} website and buy from us.`,
    changefreq: "yearly",
    priority: "0.3",
  },
  "/shipping-policy": {
    title: "Shipping Policy",
    description: `Delivery times, shipping charges and courier tracking for orders from ${storeName()}.`,
    changefreq: "yearly",
    priority: "0.3",
  },
  "/returns-refunds": {
    title: "Returns & Refunds",
    description: `How returns, replacements and refunds work at ${storeName()}.`,
    changefreq: "yearly",
    priority: "0.3",
  },
  "/cancellation-policy": {
    title: "Cancellation Policy",
    description: `How to cancel an order at ${storeName()}, and how refunds for cancelled orders work.`,
    changefreq: "yearly",
    priority: "0.3",
  },
};

// Pages that exist in the React app but must not be indexed (checkout, cart, order pages).
const PRIVATE_PATHS = /^\/(cart|checkout|track-order|order-success|order-failed|pay\/[^/]+)\/?$/;

// Paths the React app knows. Anything else gets a real 404 status.
const KNOWN_PATHS = [
  /^\/$/,
  /^\/(bikes|cars|cycles|shop|about|contact|faqs|privacy-policy|terms|shipping-policy|returns-refunds|cancellation-policy|cart|checkout|track-order|order-success|order-failed)\/?$/,
  /^\/product\/[^/]+\/?$/,
  /^\/pay\/[^/]+\/?$/,
  /^\/admin(\/.*)?$/,
];

// Content-Security-Policy in report-only mode: browsers log what would be blocked, nothing breaks.
// Switch the header to enforcing once the reports are clean.
export const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://connect.facebook.net https://checkout.razorpay.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com https://connect.facebook.net https://www.facebook.com https://graph.facebook.com",
  "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://www.facebook.com",
  "form-action 'self' https://api.razorpay.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
].join("; ");

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

const escapeXml = escapeHtml;

const truncate = (value, max = 160) => {
  const clean = String(value || "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

// The public address used in canonical links, the sitemap and share previews.
// Uses CLIENT_URL unless it still points at localhost, then falls back to this request.
export function siteUrlFor(req) {
  const configured = env.clientUrls.find((url) => !/localhost|127\.0\.0\.1/.test(url));
  return configured || `${req.protocol}://${req.get("host")}`;
}

const absolute = (siteUrl, url) => {
  if (!url) return `${siteUrl}/og-image.jpg`;
  if (/^https?:\/\//i.test(url)) return url;
  return `${siteUrl}${url.startsWith("/") ? url : `/${url}`}`;
};

function homeData(siteUrl) {
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: storeName(),
      url: siteUrl,
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: storeName(),
      url: siteUrl,
      logo: `${siteUrl}/Hero/Logo.png`,
      ...(env.store.supportEmail ? { email: env.store.supportEmail } : {}),
      ...(env.store.supportPhone ? { telephone: env.store.supportPhone } : {}),
    },
  ];
}

function productData(product, siteUrl, url) {
  const inStock = product.stock > 0;
  const images = (product.images || []).slice(0, 5).map((image) => absolute(siteUrl, image));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: truncate(product.shortDescription || product.description || product.name),
    ...(product.sku ? { sku: product.sku } : {}),
    ...(images.length ? { image: images } : {}),
    brand: { "@type": "Brand", name: product.brand || storeName() },
    ...(product.category?.name ? { category: product.category.name } : {}),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "INR",
      price: product.price,
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: storeName() },
    },
    // Only when the product page shows real reviews (it does, from numReviews).
    ...(product.numReviews > 0 && product.rating > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.numReviews,
          },
        }
      : {}),
  };
}

// What one page should say about itself.
export async function resolvePage(pathname, siteUrl) {
  const url = `${siteUrl}${pathname === "/" ? "/" : pathname.replace(/\/+$/, "")}`;

  if (pathname.startsWith("/admin")) {
    return { status: 200, head: { title: `Admin | ${storeName()}`, description: HOME_DESCRIPTION, url: null, noindex: true } };
  }

  if (!KNOWN_PATHS.some((pattern) => pattern.test(pathname))) {
    return {
      status: 404,
      head: { title: `Page not found | ${storeName()}`, description: HOME_DESCRIPTION, url: null, noindex: true },
    };
  }

  const productMatch = pathname.match(/^\/product\/([^/]+)\/?$/);
  if (productMatch) {
    const key = decodeURIComponent(productMatch[1]);
    if (!isDbReady()) {
      return { status: 200, head: { title: storeName(), description: HOME_DESCRIPTION, url, image: null, noindex: false } };
    }
    try {
      const product = await Product.findOne(
        isObjectId(key) ? { _id: key } : { slug: key.toLowerCase() },
      ).populate("category", "name slug");
      if (!product || product.status !== "active") {
        return {
          status: 404,
          head: { title: `Product not found | ${storeName()}`, description: HOME_DESCRIPTION, url: null, noindex: true },
        };
      }
      const canonical = `${siteUrl}/product/${encodeURIComponent(product.slug)}`;
      return {
        status: 200,
        head: {
          title: `${product.name} | ${storeName()}`,
          description: truncate(product.shortDescription || product.description || `Buy ${product.name} online in India from ${storeName()}.`),
          url: canonical,
          image: absolute(siteUrl, product.images?.[0]),
          type: "product",
          jsonLd: [productData(product, siteUrl, canonical)],
        },
      };
    } catch {
      return { status: 200, head: { title: storeName(), description: HOME_DESCRIPTION, url, image: null } };
    }
  }

  const key = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  const page = PAGES[key];
  if (PRIVATE_PATHS.test(pathname)) {
    return {
      status: 200,
      head: { title: `${storeName()}`, description: HOME_DESCRIPTION, url: null, noindex: true },
    };
  }
  if (!page || key === "/") {
    return {
      status: 200,
      head: {
        title: HOME_TITLE,
        description: HOME_DESCRIPTION,
        url: siteUrl + "/",
        image: null,
        jsonLd: homeData(siteUrl),
      },
    };
  }
  return {
    status: 200,
    head: {
      title: `${page.title} | ${storeName()}`,
      description: page.description,
      url,
      image: null,
    },
  };
}

// The head tags for one response. Replaces what the build put in index.html.
function headTags(head, siteUrl) {
  const image = head.image || `${siteUrl}/og-image.jpg`;
  const out = [
    `<title>${escapeHtml(head.title)}</title>`,
    `<meta name="description" content="${escapeHtml(head.description)}">`,
  ];
  if (head.url) out.push(`<link rel="canonical" href="${escapeHtml(head.url)}">`);
  out.push(
    `<meta property="og:site_name" content="${escapeHtml(storeName())}">`,
    `<meta property="og:type" content="${head.type || "website"}">`,
    `<meta property="og:title" content="${escapeHtml(head.title)}">`,
    `<meta property="og:description" content="${escapeHtml(head.description)}">`,
    `<meta property="og:image" content="${escapeHtml(image)}">`,
  );
  if (head.url) out.push(`<meta property="og:url" content="${escapeHtml(head.url)}">`);
  out.push(
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(head.title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(head.description)}">`,
    `<meta name="twitter:image" content="${escapeHtml(image)}">`,
  );
  if (head.noindex) out.push(`<meta name="robots" content="noindex, nofollow">`);
  for (const data of head.jsonLd || []) {
    out.push(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`);
  }
  return out.join("\n    ");
}

let cachedTemplate = null;
export function indexTemplate() {
  cachedTemplate ??= fs.readFileSync(FRONTEND_INDEX, "utf8");
  return cachedTemplate;
}

// index.html with this page's tags in place of the defaults.
export function renderIndex(template, head, siteUrl) {
  const stripped = template
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(/<meta\s+(?:name|property)="(?:description|robots|twitter:[\w:-]+|og:[\w:-]+)"[^>]*>/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>/gi, "");
  return stripped.replace("</head>", `    ${headTags(head, siteUrl)}\n  </head>`);
}

export function robotsTxt(siteUrl) {
  return [
    "User-agent: *",
    "Disallow: /admin",
    "Disallow: /cart",
    "Disallow: /checkout",
    "Disallow: /pay/",
    "Disallow: /order-success",
    "Disallow: /order-failed",
    "Disallow: /track-order",
    "Disallow: /api/",
    "",
    `Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ].join("\n");
}

const isoDate = (value) => (value ? new Date(value).toISOString().slice(0, 10) : null);

export async function sitemapXml(siteUrl) {
  const urls = Object.entries(PAGES).map(([pathname, page]) => ({
    loc: `${siteUrl}${pathname === "/" ? "/" : pathname}`,
    changefreq: page.changefreq,
    priority: page.priority,
  }));

  if (isDbReady()) {
    try {
      const products = await Product.find({ status: "active" }).select("slug updatedAt").lean();
      for (const product of products) {
        urls.push({
          loc: `${siteUrl}/product/${encodeURIComponent(product.slug)}`,
          lastmod: isoDate(product.updatedAt),
          changefreq: "weekly",
          priority: "0.8",
        });
      }
    } catch {
      // Without the product list the sitemap still lists the store pages.
    }
  }

  const entries = urls.map(
    (url) =>
      `  <url>\n    <loc>${escapeXml(url.loc)}</loc>${url.lastmod ? `\n    <lastmod>${url.lastmod}</lastmod>` : ""}\n    <changefreq>${url.changefreq}</changefreq>\n    <priority>${url.priority}</priority>\n  </url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`;
}
