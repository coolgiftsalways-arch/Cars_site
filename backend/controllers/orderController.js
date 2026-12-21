// Orders: price check, checkout (UPI via Razorpay payment link, or COD with an
// optional online advance), the customer's order pages, tracking, admin.

import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { env } from "../config/env.js";

import {
  PLACED_STATUSES,
  STATUS_LABELS,
  advancePaid,
  amountDue,
  isCodAvailable,
  isUpiAvailable,
  priceOrder,
} from "../config/store.js";

import {
  HttpError,
  badRequest,
  conflict,
  notFound,
  paginated,
} from "../utils/apiResponse.js";

import { normalizeOrderNumber } from "../utils/orderNumber.js";

import {
  email,
  escapeRegex,
  integer,
  isObjectId,
  line,
  pageParams,
  phone,
  pincode,
} from "../utils/validate.js";

import * as razorpay from "../services/paymentService.js";

import {
  checkCoupon,
  couponDiscountFor,
  normalizeCode,
  publicCoupon,
} from "../services/couponService.js";

import {
  changeOrderStatus,
  expireOrder,
  newAccessToken,
  placeCodOrder,
  releaseStock,
  reserveStock,
  saveNewOrder,
  sendOrderEmail,
  setRefunded,
  syncPayment,
} from "../services/orderService.js";

import * as shipway from "../services/shipway.js";
import * as shiprocket from "../services/shiprocket.js";

import { syncFromShiprocket } from "../services/shiprocketShipping.js";
import { parcelFor } from "../services/parcel.js";

import {
  catchUpFromScans,
  refreshTracking,
  syncFromShipway,
} from "../services/shippingService.js";

const TOKEN_PATTERN = /^[0-9a-f]{32}$/;
const CHECKOUT_KEY_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ======================================================
// CART
// ======================================================

function pickColor(product, wanted) {
  if (!product.colors.length) return "";

  const match = product.colors.find(
    (color) => color.toLowerCase() === String(wanted || "").toLowerCase(),
  );

  return match || product.colors[0];
}

export async function resolveCart(rawItems, { strict }) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw badRequest("Your cart is empty.", {
      code: "CART_EMPTY",
    });
  }

  if (rawItems.length > 40) {
    throw badRequest("There are too many items in your cart.");
  }

  const wanted = [];

  for (const raw of rawItems) {
    const productId = isObjectId(raw?.productId) ? raw.productId : "";

    const slug = line(raw?.slug, 80).toLowerCase();

    const quantity = integer(raw?.quantity, {
      min: 1,
      max: 1000,
    });

    if ((!productId && !slug) || quantity === null) {
      if (strict) {
        throw badRequest(
          "An item in your cart could not be read. Please refresh your cart.",
          { code: "CART_CHANGED" },
        );
      }

      continue;
    }

    wanted.push({
      key: line(raw?.key, 120),
      productId,
      slug,
      quantity,
      color: line(raw?.color, 30),
    });
  }

  const ids = [
    ...new Set(wanted.map((item) => item.productId).filter(Boolean)),
  ];

  const slugs = [...new Set(wanted.map((item) => item.slug).filter(Boolean))];

  const products = await Product.find({
    $or: [{ _id: { $in: ids } }, { slug: { $in: slugs } }],
  });

  const byId = new Map(
    products.map((product) => [product._id.toString(), product]),
  );

  const bySlug = new Map(products.map((product) => [product.slug, product]));

  const maxPerItem = env.store.maxQuantityPerItem;

  const takenPerProduct = new Map();

  const lines = [];
  const problems = [];

  for (const want of wanted) {
    const product = byId.get(want.productId) || bySlug.get(want.slug);

    if (!product || product.status !== "active") {
      problems.push({
        key: want.key,
        code: "UNAVAILABLE",
        message: "An item in your cart is no longer available and was removed.",
      });

      continue;
    }

    const id = product._id.toString();

    const alreadyTaken = takenPerProduct.get(id) || 0;

    const available = Math.max(
      0,
      Math.min(maxPerItem, product.stock) - alreadyTaken,
    );

    if (available <= 0) {
      problems.push({
        key: want.key,
        code: product.stock <= 0 ? "SOLD_OUT" : "LIMIT",

        message:
          product.stock <= 0
            ? `${product.name} is sold out.`
            : `You can order up to ${Math.min(
                maxPerItem,
                product.stock,
              )} of ${product.name}.`,
      });

      continue;
    }

    let quantity = want.quantity;

    if (quantity > available) {
      problems.push({
        key: want.key,
        code: "QUANTITY_REDUCED",

        message:
          product.stock < maxPerItem
            ? `Only ${product.stock} of ${product.name} left in stock.`
            : `You can order up to ${maxPerItem} of ${product.name}.`,
      });

      quantity = available;
    }

    takenPerProduct.set(id, alreadyTaken + quantity);

    const color = pickColor(product, want.color);

    const existing = lines.find(
      (entry) => entry.product === product && entry.color === color,
    );

    if (existing) {
      existing.quantity += quantity;
    } else {
      lines.push({
        key: want.key,
        product,
        color,
        quantity,
      });
    }
  }

  if (strict && problems.length) {
    throw conflict(problems[0].message, {
      code: "CART_CHANGED",
      problems,
    });
  }

  const subtotal = lines.reduce(
    (sum, entry) => sum + entry.product.price * entry.quantity,
    0,
  );

  return {
    lines,
    problems,
    subtotal,
  };
}

const toOrderItem = ({ product, color, quantity }) => ({
  product: product._id,
  name: product.name,
  sku: product.sku,
  slug: product.slug,
  image: product.images[0] || "",
  color,
  price: product.price,
  quantity,
});

function optionFor(method, subtotal, coupon) {
  const allowed =
    coupon &&
    (coupon.paymentMethod === "any" || coupon.paymentMethod === method);

  return {
    enabled: method === "upi" ? isUpiAvailable() : isCodAvailable(),

    ...priceOrder(
      subtotal,
      method,
      allowed ? couponDiscountFor(coupon, subtotal) : 0,
    ),

    couponApplies: Boolean(allowed),
  };
}

// ======================================================
// QUOTE
// ======================================================

// POST /api/orders/quote

export async function quote(req, res) {
  const { lines, problems, subtotal } = await resolveCart(req.body?.items, {
    strict: false,
  });

  const code = normalizeCode(req.body?.couponCode);

  const checked = code ? await checkCoupon(code, { subtotal }) : {};

  const coupon = checked.coupon || null;

  res.set("Cache-Control", "no-store");

  res.json({
    items: lines.map(({ key, product, color, quantity }) => ({
      key,

      productId: product._id.toString(),

      slug: product.slug,

      name: product.name,

      image: product.images[0] || "",

      color,

      price: product.price,

      compareAtPrice:
        product.compareAtPrice > product.price ? product.compareAtPrice : 0,

      quantity,

      maxQuantity: Math.min(env.store.maxQuantityPerItem, product.stock),

      lineTotal: product.price * quantity,
    })),

    problems,

    itemCount: lines.reduce((sum, entry) => sum + entry.quantity, 0),

    subtotal,

    coupon: code
      ? {
          code,
          valid: Boolean(coupon),
          error: checked.error || "",
          ...publicCoupon(coupon),
        }
      : null,

    options: {
      upi: optionFor("upi", subtotal, coupon),
      cod: optionFor("cod", subtotal, coupon),
    },
  });
}

// ======================================================
// CHECKOUT HELPERS
// ======================================================

const cleanCustomer = (raw = {}) => ({
  firstName: line(raw.firstName, 60),

  lastName: line(raw.lastName, 60),

  email: email(raw.email) || line(raw.email, 254).toLowerCase(),

  phone: phone(raw.phone) || line(raw.phone, 20),
});

const cleanAddress = (raw = {}) => ({
  line1: line(raw.line1 ?? raw.address1, 200),

  line2: line(raw.line2 ?? raw.address2, 200),

  city: line(raw.city, 80),

  state: line(raw.state, 60),

  pincode: pincode(raw.pincode) || line(raw.pincode, 12),
});

// Ad-matching details for the Meta Conversions API (IP, browser, Meta cookies).
const FBP_PATTERN = /^fb\.\d\.\d{10,13}\.\d{1,25}$/;
const FBC_PATTERN = /^fb\.\d\.\d{10,13}\.[A-Za-z0-9_-]{10,500}$/;
function trackingFrom(req, raw = {}) {
  const fbp = line(raw?.fbp, 120);
  const fbc = line(raw?.fbc, 600);
  const pageUrl = line(raw?.pageUrl, 500);
  return {
    ip: line(req.ip, 64),
    userAgent: line(req.get("user-agent"), 400),
    fbp: FBP_PATTERN.test(fbp) ? fbp : undefined,
    fbc: FBC_PATTERN.test(fbc) ? fbc : undefined,
    pageUrl: /^https?:\/\//i.test(pageUrl) ? pageUrl : undefined,
  };
}

function requestLinks(req) {
  const self = `${req.protocol}://${req.host}`;

  const origin = String(req.get("origin") || "").replace(/\/+$/, "");

  const site =
    origin && (env.clientUrls.includes(origin) || origin === self)
      ? origin
      : env.clientUrl;

  return {
    site,
    api: env.serverUrl || self,
  };
}

function checkoutResponse(order) {
  const awaiting = order.status === "awaiting_payment";

  return {
    orderId: order.accessToken,

    orderNumber: order.orderNumber,

    status: order.status,

    paymentMethod: order.payment.method,

    paymentStatus: order.payment.status,

    subtotal: order.subtotal,

    coupon: order.coupon?.code
      ? {
          code: order.coupon.code,
          discount: order.coupon.discount,
        }
      : null,

    discount: order.discount,

    discountPercent: order.payment.discountPercent,

    shippingFee: order.shippingFee,

    total: order.total,

    delivery: order.delivery,

    advance: order.payment.advance || 0,

    payNow:
      order.payment.method === "cod" ? order.payment.advance || 0 : order.total,

    payOnDelivery:
      order.payment.method === "cod"
        ? order.total - (order.payment.advance || 0)
        : 0,

    paymentUrl: awaiting ? order.payment.linkUrl || null : null,

    checkout: awaiting ? popupCheckout(order) : null,

    expiresAt: awaiting ? order.payment.linkExpiresAt || null : null,
  };
}

// What the pay page needs to open the Razorpay payment window, with the
// customer's details already filled in so Razorpay doesn't ask for them again.
// Only for an order still waiting for payment, and only to its own pay page.
function popupCheckout(order) {
  if (!order.payment.rzpOrderId) return null;
  const { firstName, lastName, email, phone } = order.customer || {};
  return {
    key: env.razorpay.keyId,
    orderId: order.payment.rzpOrderId,
    amount: Math.round((order.payment.method === "cod" ? order.payment.advance || 0 : order.total) * 100),
    currency: "INR",
    name: env.store.name,
    description: `Order ${order.orderNumber}`,
    prefill: {
      name: `${firstName || ""} ${lastName || ""}`.trim(),
      email: email || "",
      contact: phone ? `+91${phone}` : "",
    },
    upiOnly: env.razorpay.upiOnly,
  };
}

async function existingCheckout(checkoutKey) {
  if (!checkoutKey) return null;

  let order = await Order.findOne({
    checkoutKey,
  });

  for (let tries = 0; order && tries < 12; tries += 1) {
    // Wait while the first request is still setting up the payment.
    if (!(order.status === "awaiting_payment" && !order.payment.linkUrl && !order.payment.rzpOrderId)) {
      break;
    }

    await sleep(400);

    order = await Order.findOne({
      checkoutKey,
    });
  }

  return order;
}

function describeOrder(order) {
  const list = order.items
    .map((item) => `${item.name} x${item.quantity}`)
    .join(", ");

  if (order.payment.method === "cod") {
    return `${env.store.name} order ${
      order.orderNumber
    } — COD advance (rest ₹${(
      order.total - order.payment.advance
    ).toLocaleString("en-IN")} on delivery) — ${list}`;
  }

  const notes = [
    order.coupon?.code ? `coupon ${order.coupon.code}` : "",

    order.discount > 0
      ? `${order.payment.discountPercent}% online discount`
      : "",
  ].filter(Boolean);

  const note = notes.length ? ` (${notes.join(" + ")} applied)` : "";

  return `${env.store.name} order ${order.orderNumber} — ${list}${note}`;
}

// ======================================================
// CREATE CHECKOUT
// ======================================================

// POST /api/orders/checkout

export async function checkout(req, res) {
  const body = req.body || {};

  const method = ["upi", "cod"].includes(body.paymentMethod)
    ? body.paymentMethod
    : null;

  if (!method) {
    throw badRequest("Please choose a payment method.");
  }

  if (method === "upi" && !isUpiAvailable()) {
    throw new HttpError(
      503,

      isCodAvailable()
        ? "Online payment isn't available right now. Please choose Cash on Delivery."
        : "Online payment isn't available right now. Please try again later.",
    );
  }

  if (method === "cod" && !isCodAvailable()) {
    throw badRequest("Cash on Delivery isn't available. Please pay online.");
  }

  const checkoutKey = CHECKOUT_KEY_PATTERN.test(body.checkoutKey)
    ? body.checkoutKey
    : undefined;

  const repeat = await existingCheckout(checkoutKey);

  if (repeat) {
    return res.json(checkoutResponse(repeat));
  }

  const { lines, subtotal } = await resolveCart(body.items, {
    strict: true,
  });

  const items = lines.map(toOrderItem);

  const couponCode = normalizeCode(body.couponCode);

  let coupon = null;

  if (couponCode) {
    const customerPhone = phone(body.customer?.phone) || "";

    const checked = await checkCoupon(couponCode, {
      subtotal,
      method,
      phone: customerPhone,
    });

    if (!checked.coupon || checked.wrongMethod) {
      throw badRequest(checked.error || "This coupon code isn't valid.", {
        code: "COUPON_INVALID",
      });
    }

    coupon = checked.coupon;
  }

  const price = priceOrder(
    subtotal,
    method,
    couponDiscountFor(coupon, subtotal),
  );

  const expectedTotal = integer(body.expectedTotal, {
    min: 0,
  });

  if (expectedTotal !== null && expectedTotal !== price.total) {
    throw conflict(
      "Prices in your cart have changed. Please review your order and try again.",
      {
        code: "PRICE_CHANGED",
      },
    );
  }

  const order = new Order({
    orderNumber: "PENDING",

    accessToken: newAccessToken(),

    user: req.user?._id,

    items,

    customer: cleanCustomer(body.customer),

    shippingAddress: cleanAddress(body.shippingAddress),

    subtotal: price.subtotal,

    coupon: {
      code: coupon ? coupon.code : "",
      discount: price.couponDiscount,
    },

    discount: price.discount,

    shippingFee: price.shippingFee,

    total: price.total,

    payment: {
      method,
      status: "pending",
      discountPercent: price.discountPercent,
      advance: price.advance,
    },

    delivery: price.delivery,

    status: method === "cod" && !price.advance ? "pending" : "awaiting_payment",

    source: /Mobi|Android|iPhone|iPad/i.test(req.get("user-agent") || "")
      ? "Mobile website"
      : "Website",

    links: requestLinks(req),

    checkoutKey,

    tracking: trackingFrom(req, body.tracking),
  });

  await order.validate();

  const soldOut = await reserveStock(items);

  if (soldOut) {
    throw conflict(`${soldOut.name} just sold out. Please update your cart.`, {
      code: "CART_CHANGED",
    });
  }

  order.stockReserved = true;

  try {
    if (method === "cod" && !price.advance) {
      await placeCodOrder(order);

      return res.status(201).json(checkoutResponse(order));
    }

    order.timeline.push({
      status: "awaiting_payment",

      message:
        method === "cod"
          ? `Checkout started — waiting for the ₹${price.advance.toLocaleString("en-IN")} COD advance.`
          : "Checkout started — waiting for payment.",
    });

    await saveNewOrder(order);
  } catch (error) {
    await releaseStock(items);

    if (error?.code === 11000 && error?.keyPattern?.checkoutKey) {
      const winner = await existingCheckout(checkoutKey);

      if (winner) {
        return res.json(checkoutResponse(winner));
      }
    }

    throw error;
  }

  try {
    const expiresAt = new Date(
      Date.now() + env.store.paymentWindowMinutes * 60 * 1000,
    );

    const amount = method === "cod" ? order.payment.advance : order.total;

    if (env.razorpay.flow === "popup") {
      // The payment window opens on our pay page (see popupCheckout below).
      const rzpOrder = await razorpay.createOrder({
        amount,
        receipt: order.orderNumber,
        notes: { brand: env.store.name, orderNumber: order.orderNumber },
      });

      order.payment.rzpOrderId = rzpOrder.id;
      order.payment.linkExpiresAt = expiresAt;
      await order.save();
      return res.status(201).json(checkoutResponse(order));
    }

    const link = await razorpay.createPaymentLink({
      amount,

      referenceId: order.orderNumber,

      description: describeOrder(order),

      customer: {
        name: `${order.customer.firstName} ${order.customer.lastName}`.trim(),

        email: order.customer.email,

        contact: `+91${order.customer.phone}`,
      },

      expiresAt,

      callbackUrl: `${order.links.api}/api/payments/callback`,

      notes: {
        brand: env.store.name,
        orderNumber: order.orderNumber,
      },
    });

    order.payment.linkId = link.id;

    order.payment.linkUrl = link.short_url;

    order.payment.linkExpiresAt = expiresAt;

    await order.save();
  } catch (error) {
    console.error(
      `Razorpay payment setup error for ${order.orderNumber}:`,
      error.message,
    );

    await expireOrder(order._id, {
      cancelLink: false,
      message: "Payment could not be started.",
    });

    throw new HttpError(
      502,
      "We couldn't start the payment. Please try again in a moment.",
    );
  }

  res.status(201).json(checkoutResponse(order));
}

// ======================================================
// CUSTOMER ORDER PAGES
// ======================================================

async function findByToken(token) {
  if (typeof token !== "string" || !TOKEN_PATTERN.test(token)) {
    throw notFound("Order not found.");
  }

  const order = await Order.findOne({
    accessToken: token,
  });

  if (!order) {
    throw notFound("Order not found.");
  }

  return order;
}

const statusPayload = (order) => ({
  orderNumber: order.orderNumber,

  status: order.status,

  paymentStatus: order.payment.status,

  placed: PLACED_STATUSES.includes(order.status),

  expiresAt: order.payment.linkExpiresAt || null,

  paymentMethod: order.payment.method,

  payNow:
    order.payment.method === "cod" ? order.payment.advance || 0 : order.total,

  payOnDelivery:
    order.payment.method === "cod"
      ? order.total - (order.payment.advance || 0)
      : 0,

  total: order.total,

  paymentUrl:
    order.status === "awaiting_payment" ? order.payment.linkUrl || null : null,

  checkout: order.status === "awaiting_payment" ? popupCheckout(order) : null,
});

const SYNC_EVERY_MS = 2500;

const lastSync = new Map();

function shouldSync(orderId) {
  const key = orderId.toString();

  const now = Date.now();

  if (now - (lastSync.get(key) || 0) < SYNC_EVERY_MS) {
    return false;
  }

  if (lastSync.size > 2000) {
    lastSync.clear();
  }

  lastSync.set(key, now);

  return true;
}

// GET /api/orders/:token/status

export async function orderStatus(req, res) {
  let order = await findByToken(req.params.token);

  if (order.status === "awaiting_payment" && shouldSync(order._id)) {
    try {
      order = await syncPayment(order);
    } catch (error) {
      console.warn(
        `Payment status check failed for ${order.orderNumber}:`,
        error.message,
      );
    }
  }

  res.set("Cache-Control", "no-store");

  res.json(statusPayload(order));
}

// POST /api/orders/:token/cancel-payment

export async function cancelPayment(req, res) {
  let order = await findByToken(req.params.token);

  if (order.status === "awaiting_payment") {
    try {
      order = await syncPayment(order);
    } catch {
      // Continue to cancellation.
    }

    if (order.status === "awaiting_payment") {
      await expireOrder(order._id, {
        message: "Checkout cancelled before payment.",
      });

      order = await Order.findById(order._id);
    }
  }

  res.set("Cache-Control", "no-store");

  res.json(statusPayload(order));
}

// ======================================================
// PUBLIC ORDER HELPERS
// ======================================================

const maskEmail = (address = "") => {
  const [name, domain] = address.split("@");

  if (!name || !domain) return "";

  return `${name[0]}${"*".repeat(
    Math.max(2, Math.min(6, name.length - 1)),
  )}@${domain}`;
};

const addDays = (date, days) =>
  new Date(new Date(date).getTime() + days * 86400000);

const paymentLabel = (order) => {
  if (order.payment.method === "cod") {
    const paid = advancePaid(order);

    return paid
      ? `Cash on Delivery (₹${paid} paid online)`
      : "Cash on Delivery";
  }

  if (order.payment.status === "refunded") {
    return "Paid online — refunded";
  }

  if (order.payment.status === "paid") {
    return "Paid online";
  }

  return "Online payment";
};

function publicOrder(order, { includeEmail = false } = {}) {
  const placedAt = order.placedAt || order.createdAt;

  const estimatedDelivery =
    order.delivery?.maxDays !== undefined && order.delivery?.maxDays !== null
      ? {
          from: addDays(placedAt, order.delivery.minDays || 0),

          to: addDays(placedAt, order.delivery.maxDays),
        }
      : null;

  return {
    orderNumber: order.orderNumber,

    status: order.status,

    statusLabel: STATUS_LABELS[order.status] || order.status,

    placed: PLACED_STATUSES.includes(order.status),

    placedAt,

    customer: {
      firstName: order.customer.firstName,

      ...(includeEmail
        ? {
            email: maskEmail(order.customer.email),
          }
        : {}),
    },

    shipTo: `${order.shippingAddress.city}, ${order.shippingAddress.state} – ${order.shippingAddress.pincode}`,

    payment: {
      method: order.payment.method,

      status: order.payment.status,

      label: paymentLabel(order),

      discountPercent: order.payment.discountPercent,

      advancePaid: advancePaid(order),

      dueOnDelivery:
        order.payment.method === "cod" && order.payment.status !== "paid"
          ? amountDue(order)
          : 0,
    },

    subtotal: order.subtotal,

    coupon: order.coupon?.code
      ? {
          code: order.coupon.code,
          discount: order.coupon.discount,
        }
      : null,

    discount: order.discount,

    shippingFee: order.shippingFee,

    total: order.total,

    items: order.items.map((item) => ({
      name: item.name,

      slug: item.slug,

      color: item.color,

      image: item.image,

      price: item.price,

      quantity: item.quantity,
    })),

    delivery: order.delivery,

    estimatedDelivery,

    tracking: {
      courier: order.shipping?.courier || "",

      awb: order.shipping?.awb || "",

      trackingUrl: order.shipping?.trackingUrl || "",

      status: order.shipping?.testMode
        ? ""
        : order.shipping?.providerStatus || "",

      shippedAt: order.shipping?.shippedAt || null,

      deliveredAt: order.shipping?.deliveredAt || null,
    },

    courierEvents: (order.shipping?.events || []).map((event) => ({
      message: event.status,

      location: event.location || "",

      date: event.date,
    })),

    timeline: [...order.timeline]
      .filter((entry) => entry.status !== "awaiting_payment")
      .reverse()
      .map((entry) => ({
        status: entry.status,

        message: entry.message,

        date: entry.at,
      })),
  };
}

// GET /api/orders/:token

export async function getOrder(req, res) {
  const order = await findByToken(req.params.token);

  res.set("Cache-Control", "no-store");

  res.json(
    publicOrder(order, {
      includeEmail: true,
    }),
  );
}

// ======================================================
// TRACK ORDER
// ======================================================

// GET /api/orders/track/:orderNumber

export async function trackOrder(req, res) {
  const raw = line(req.params.orderNumber, 80);

  const orderNumber = normalizeOrderNumber(raw);

  let order = orderNumber
    ? await Order.findOne({
        orderNumber,
        status: { $in: PLACED_STATUSES },
      })
    : null;

  if (!order && raw.length >= 5) {
    order = await Order.findOne({
      "shipping.awb": new RegExp(`^${escapeRegex(raw)}$`, "i"),

      status: {
        $in: PLACED_STATUSES,
      },
    }).sort({
      placedAt: -1,
    });
  }

  if (!order) {
    throw notFound(
      "We couldn't find an order with that number. Check it and try again.",
    );
  }

  order = await freshFromShipway(order);

  res.set("Cache-Control", "no-store");

  res.json(publicOrder(order));
}

const TRACK_REFRESH_MS = 30 * 60 * 1000;

const isStale = (ship) =>
  !ship.syncedAt ||
  Date.now() - new Date(ship.syncedAt).getTime() > TRACK_REFRESH_MS;

async function freshFromShipway(order) {
  const ship = order.shipping || {};

  const ready =
    (ship.provider === "shipway" && shipway.isConfigured()) ||
    (ship.provider === "shiprocket" && shiprocket.isConfigured());

  if (!ready || ship.testMode) {
    return order;
  }

  try {
    if (
      ["pending", "processing"].includes(order.status) &&
      ship.pushedAt &&
      !ship.awb &&
      isStale(ship)
    ) {
      order = (
        ship.provider === "shiprocket"
          ? await syncFromShiprocket(order)
          : await syncFromShipway(order)
      ).order;
    }

    const onTheWay = ["processing", "shipped", "out_for_delivery"].includes(
      order.status,
    );

    if (onTheWay && order.shipping.awb && isStale(order.shipping)) {
      order = await refreshTracking(order);
    } else if (onTheWay && order.shipping.events?.length) {
      order = await catchUpFromScans(order);
    }
  } catch (error) {
    console.warn(
      `${ship.provider} update failed for ${order.orderNumber}:`,
      error.message,
    );
  }

  return order;
}

// ======================================================
// CUSTOMER ORDER HISTORY
// ======================================================

// GET /api/orders/mine

export async function myOrders(req, res) {
  const { page, limit, skip } = pageParams(req.query, {
    defaultLimit: 10,
    maxLimit: 50,
  });

  const filter = {
    user: req.user._id,
    status: {
      $in: PLACED_STATUSES,
    },
  };

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ placedAt: -1 }).skip(skip).limit(limit),

    Order.countDocuments(filter),
  ]);

  res.json(
    paginated(
      orders.map((order) => ({
        ...publicOrder(order),
        orderId: order.accessToken,
      })),
      {
        page,
        limit,
        total,
      },
    ),
  );
}

// ======================================================
// ADMIN ORDER MANAGEMENT
// ======================================================

// GET /api/orders/admin

export async function adminListOrders(req, res) {
  const { page, limit, skip } = pageParams(req.query, {
    defaultLimit: 25,
    maxLimit: 100,
  });

  const filter = {};

  if (
    req.query.status &&
    ["awaiting_payment", "expired", ...PLACED_STATUSES].includes(
      req.query.status,
    )
  ) {
    filter.status = req.query.status;
  } else if (req.query.unpaid !== "true") {
    filter.status = {
      $in: PLACED_STATUSES,
    };
  }

  const search = line(req.query.search, 80);

  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");

    filter.$or = [
      { orderNumber: pattern },

      { "customer.email": pattern },

      { "customer.phone": pattern },

      { "customer.firstName": pattern },

      { "customer.lastName": pattern },

      { "shippingAddress.city": pattern },

      { "shippingAddress.pincode": pattern },

      { "shipping.awb": pattern },
    ];
  }

  const notificationFilter = {
    seenByAdmin: false,
    status: {
      $in: PLACED_STATUSES,
    },
  };

  const [orders, total, unseen] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("-emails -links -accessToken -checkoutKey"),

    Order.countDocuments(filter),

    Order.countDocuments(notificationFilter),
  ]);

  res.set("Cache-Control", "no-store");

  res.json({
    ...paginated(orders, {
      page,
      limit,
      total,
    }),
    unseen,
  });
}

// ======================================================
// NEW ORDER NOTIFICATIONS
// ======================================================

// GET /api/orders/admin/notifications

export async function adminOrderNotifications(req, res) {
  const filter = {
    seenByAdmin: false,
    status: {
      $in: PLACED_STATUSES,
    },
  };

  const [orders, unseen] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .limit(10)
      .select(
        "orderNumber customer.firstName customer.lastName total createdAt placedAt status payment.method",
      )
      .lean(),

    Order.countDocuments(filter),
  ]);

  res.set("Cache-Control", "no-store");

  res.json({
    items: orders,
    unseen,
  });
}

// ======================================================
// MARK ALL NOTIFICATIONS AS SEEN
// ======================================================

// PATCH /api/orders/admin/notifications/seen

export async function adminMarkAllOrdersSeen(req, res) {
  const result = await Order.updateMany(
    {
      seenByAdmin: false,
      status: {
        $in: PLACED_STATUSES,
      },
    },

    {
      $set: {
        seenByAdmin: true,
      },
    },
  );

  res.set("Cache-Control", "no-store");

  res.json({
    success: true,
    markedSeen: result.modifiedCount,
    unseen: 0,
  });
}

// ======================================================
// ADMIN ORDER DETAILS
// ======================================================

async function adminFind(id) {
  if (!isObjectId(id)) {
    throw notFound("Order not found.");
  }

  const order = await Order.findById(id);

  if (!order) {
    throw notFound("Order not found.");
  }

  return order;
}

// GET /api/orders/admin/:id

export async function adminGetOrder(req, res) {
  const order = await adminFind(req.params.id);

  if (!order.seenByAdmin) {
    order.seenByAdmin = true;

    await Order.updateOne(
      { _id: order._id },
      {
        $set: {
          seenByAdmin: true,
        },
      },
    );
  }

  res.json(await adminView(order));
}

// ======================================================
// ADMIN VIEW
// ======================================================

async function adminView(order) {
  return {
    ...order.toObject(),
    parcel: await parcelFor(order),
  };
}

const courierName = (ship) =>
  ship?.provider === "shiprocket" ? "Shiprocket" : "Shipway";

const shipwayBooked = (order) =>
  ["shipway", "shiprocket"].includes(order.shipping?.provider) &&
  order.shipping.awb &&
  !order.shipping.testMode &&
  order.status !== "cancelled";

// ======================================================
// UPDATE CUSTOMER CONTACT
// ======================================================

function applyContact(order, rawAddress, rawPhone) {
  if (rawAddress === undefined && rawPhone === undefined) {
    return false;
  }

  if (shipwayBooked(order)) {
    const name = courierName(order.shipping);

    throw conflict(
      `This order is already booked with a courier in ${name}. Change the address in the ${name} panel instead.`,
    );
  }

  if (rawAddress && typeof rawAddress === "object") {
    const next = cleanAddress(rawAddress);

    for (const key of ["line1", "city", "state", "pincode"]) {
      if (!next[key]) {
        throw badRequest(
          "Please fill in the address, city, state and PIN code.",
        );
      }
    }

    if (!pincode(next.pincode)) {
      throw badRequest("Please enter a valid 6-digit PIN code.");
    }

    order.shippingAddress = next;
  }

  if (rawPhone !== undefined) {
    const cleaned = phone(rawPhone);

    if (!cleaned) {
      throw badRequest("Please enter a valid 10-digit mobile number.");
    }

    order.customer.phone = cleaned;
  }

  order.timeline.push({
    status: order.status,

    message: "Delivery details updated by the store.",

    at: new Date(),
  });

  return true;
}

// ======================================================
// ADMIN UPDATE ORDER
// ======================================================

// PATCH /api/orders/admin/:id

export async function adminUpdateOrder(req, res) {
  let order = await adminFind(req.params.id);

  const body = req.body || {};

  const contactChanged = applyContact(order, body.address, body.phone);

  const ship = order.shipping;

  const manual = ["courier", "awb", "trackingUrl"].some(
    (key) => body[key] !== undefined,
  );

  if (manual) {
    const awb = body.awb !== undefined ? line(body.awb, 80) : ship.awb;

    if (
      ["shipway", "shiprocket"].includes(ship.provider) &&
      ship.awb &&
      !ship.testMode &&
      awb !== ship.awb
    ) {
      throw conflict(
        `This tracking number was made by ${courierName(ship)} (${ship.awb}). Cancel the order to cancel the shipment instead of changing it here.`,
      );
    }

    if (body.courier !== undefined) {
      ship.courier = line(body.courier, 80);
    }

    if (body.trackingUrl !== undefined) {
      ship.trackingUrl = line(body.trackingUrl, 500);
    }

    ship.awb = awb;
  }

  if (contactChanged || manual) {
    await order.save();
  }

  if (body.status) {
    ({ order } = await changeOrderStatus(order, body.status, {
      reason: line(body.reason, 300),
      notify: body.notify !== false,
    }));
  }

  if (body.refunded !== undefined) {
    order = await setRefunded(order, Boolean(body.refunded));
  }

  res.json(await adminView(order));
}

// ======================================================
// ADMIN SYNC PAYMENT
// ======================================================

// POST /api/orders/admin/:id/sync-payment

export async function adminSyncPayment(req, res) {
  const order = await syncPayment(await adminFind(req.params.id));

  res.json(await adminView(order));
}

// ======================================================
// ADMIN RESEND EMAIL
// ======================================================

// POST /api/orders/admin/:id/resend-email

export async function adminResendEmail(req, res) {
  const order = await adminFind(req.params.id);

  const type = [
    "confirmation",
    "shipped",
    "out_for_delivery",
    "delivered",
    "cancelled",
  ].includes(req.body?.type)
    ? req.body.type
    : "confirmation";

  const result = await sendOrderEmail(order._id, type);

  res.status(result.ok ? 200 : 502).json({
    ...result,

    message: result.ok ? "Email sent." : result.error,
  });
}

// ======================================================
// ADMIN DASHBOARD STATS
// ======================================================

// GET /api/orders/admin/stats

export async function adminStats(req, res) {
  const since = new Date(Date.now() - 30 * 86400000);

  const [byStatus, revenue] = await Promise.all([
    Order.aggregate([
      {
        $group: {
          _id: "$status",
          count: {
            $sum: 1,
          },
        },
      },
    ]),

    Order.aggregate([
      {
        $match: {
          placedAt: {
            $gte: since,
          },

          status: {
            $in: PLACED_STATUSES.filter((s) => s !== "cancelled"),
          },
        },
      },

      {
        $group: {
          _id: null,

          total: {
            $sum: "$total",
          },

          orders: {
            $sum: 1,
          },
        },
      },
    ]),
  ]);

  res.json({
    byStatus: Object.fromEntries(byStatus.map((row) => [row._id, row.count])),

    last30Days: {
      revenue: revenue[0]?.total || 0,

      orders: revenue[0]?.orders || 0,
    },
  });
}
