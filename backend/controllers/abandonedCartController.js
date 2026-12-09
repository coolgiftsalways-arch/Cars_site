// Abandoned carts: the checkout page saves the shopper's details as soon as
// they type a valid mobile number; the admin can then follow up on WhatsApp.
import crypto from "node:crypto";
import AbandonedCart from "../models/AbandonedCart.js";
import Order from "../models/Order.js";
import { PLACED_STATUSES } from "../config/store.js";
import { badRequest, notFound, paginated } from "../utils/apiResponse.js";
import { email, escapeRegex, isObjectId, line, pageParams, phone, pincode } from "../utils/validate.js";
import { normalizeCode } from "../services/couponService.js";
import { resolveCart } from "./orderController.js";

// A cart only counts as abandoned once the shopper has been gone this long.
export const ABANDON_AFTER_MINUTES = 15;
// The admin page looks back this many days.
export const LOOKBACK_DAYS = 30;

const STATUSES = ["open", "contacted", "dismissed", "recovered"];

// POST /api/carts/abandoned (public, from the checkout page)
export async function captureCart(req, res) {
  const body = req.body || {};
  const mobile = phone(body.customer?.phone);
  if (!mobile) throw badRequest("Please enter a valid mobile number.");

  const { lines, subtotal } = await resolveCart(body.items, { strict: false });
  if (!lines.length) return res.json({ ok: true });

  // Just ordered? Then this is a late save from the checkout page, not an abandoned cart.
  const recentOrder = await Order.exists({
    "customer.phone": mobile,
    status: { $in: PLACED_STATUSES },
    placedAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) },
  });
  if (recentOrder) return res.json({ ok: true });

  const data = {
    phone: mobile,
    firstName: line(body.customer?.firstName, 60),
    lastName: line(body.customer?.lastName, 60),
    email: email(body.customer?.email),
    city: line(body.shippingAddress?.city, 60),
    state: line(body.shippingAddress?.state, 60),
    pincode: pincode(body.shippingAddress?.pincode),
    items: lines.map(({ product, color, quantity }) => ({
      product: product._id,
      name: product.name,
      slug: product.slug,
      image: product.images[0] || "",
      color,
      price: product.price,
      quantity,
    })),
    subtotal,
    couponCode: normalizeCode(body.couponCode) || "",
    lastActivityAt: new Date(),
  };

  const existing = await AbandonedCart.findOne({ phone: mobile, status: { $ne: "recovered" } }).sort({ lastActivityAt: -1 });
  if (existing) {
    // Back after being dismissed: worth another look.
    if (existing.status === "dismissed") data.status = "open";
    // Keep details typed earlier if this save left them blank.
    for (const key of ["firstName", "lastName", "email", "city", "state", "pincode"]) {
      if (!data[key]) delete data[key];
    }
    existing.set(data);
    await existing.save();
  } else {
    await AbandonedCart.create({ ...data, restoreToken: crypto.randomBytes(12).toString("hex") });
  }
  res.json({ ok: true });
}

// GET /api/carts/restore/:token (public) — what to put back in the shopper's cart.
export async function restoreCart(req, res) {
  const token = String(req.params.token || "");
  if (!/^[a-f0-9]{24}$/.test(token)) throw notFound("This cart link is not valid.");
  const cart = await AbandonedCart.findOne({ restoreToken: token }).select("items couponCode");
  if (!cart) throw notFound("This cart link has expired.");
  res.set("Cache-Control", "no-store");
  res.json({
    items: cart.items.map((item) => ({
      productId: item.product?.toString(),
      slug: item.slug,
      color: item.color || "",
      quantity: item.quantity,
    })),
    couponCode: cart.couponCode || "",
  });
}

function windowFilter(status) {
  const since = new Date(Date.now() - LOOKBACK_DAYS * 24 * 60 * 60 * 1000);
  const filter = { status, lastActivityAt: { $gte: since } };
  if (status === "open") filter.lastActivityAt.$lte = new Date(Date.now() - ABANDON_AFTER_MINUTES * 60 * 1000);
  if (status === "recovered") {
    delete filter.lastActivityAt;
    filter.recoveredAt = { $gte: since };
  }
  return filter;
}

// GET /api/carts/admin?status=open&search=&page= (admin)
export async function adminListCarts(req, res) {
  const status = STATUSES.includes(req.query.status) ? req.query.status : "open";
  const { page, limit, skip } = pageParams(req.query, { maxLimit: 50, defaultLimit: 20 });
  const filter = windowFilter(status);

  const search = line(req.query.search, 60);
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ phone: pattern }, { firstName: pattern }, { lastName: pattern }, { email: pattern }, { city: pattern }];
  }

  const [items, total, summary] = await Promise.all([
    AbandonedCart.find(filter)
      .sort(status === "recovered" ? { recoveredAt: -1 } : { lastActivityAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("recoveredOrder", "orderNumber total")
      .lean(),
    AbandonedCart.countDocuments(filter),
    Promise.all(
      STATUSES.map(async (name) => {
        const [row] = await AbandonedCart.aggregate([
          { $match: windowFilter(name) },
          { $group: { _id: null, count: { $sum: 1 }, value: { $sum: name === "recovered" ? "$recoveredTotal" : "$subtotal" } } },
        ]);
        return [name, { count: row?.count || 0, value: row?.value || 0 }];
      }),
    ),
  ]);

  res.set("Cache-Control", "no-store");
  res.json({
    ...paginated(items, { page, limit, total }),
    summary: Object.fromEntries(summary),
    settings: { abandonAfterMinutes: ABANDON_AFTER_MINUTES, lookbackDays: LOOKBACK_DAYS },
  });
}

// GET /api/carts/admin/count (admin) — for the sidebar badge.
export async function adminCartCount(req, res) {
  res.set("Cache-Control", "no-store");
  res.json({ open: await AbandonedCart.countDocuments(windowFilter("open")) });
}

async function find(id) {
  if (!isObjectId(id)) throw notFound("Cart not found.");
  const cart = await AbandonedCart.findById(id);
  if (!cart) throw notFound("Cart not found.");
  return cart;
}

// PATCH /api/carts/admin/:id { status } (admin)
export async function adminUpdateCart(req, res) {
  const cart = await find(req.params.id);
  const status = req.body?.status;
  if (!["open", "contacted", "dismissed"].includes(status)) throw badRequest("Invalid status.");
  if (cart.status === "recovered") throw badRequest("This shopper has already ordered.");
  if (status === "contacted") {
    cart.contactCount += 1;
    cart.contactedAt = new Date();
  }
  cart.status = status;
  await cart.save();
  res.json({ ok: true });
}

// DELETE /api/carts/admin/:id (admin)
export async function adminDeleteCart(req, res) {
  const cart = await find(req.params.id);
  await cart.deleteOne();
  res.json({ ok: true });
}
