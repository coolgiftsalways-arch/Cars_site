import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Review, { VISIBLE } from "../models/Review.js";
import { uploadedPaths } from "../middleware/uploadMiddleware.js";
import { badRequest, notFound, paginated } from "../utils/apiResponse.js";
import { escapeRegex, integer, isObjectId, line, pageParams, text } from "../utils/validate.js";

const publicReview = (review) => ({
  id: review._id.toString(),
  name: review.name,
  rating: review.rating,
  title: review.title,
  comment: review.comment,
  verifiedPurchase: review.verifiedPurchase,
  city: review.city || "",
  images: review.images || [],
  reply: review.reply || "",
  repliedAt: review.repliedAt,
  createdAt: review.createdAt,
});

async function findProduct(id) {
  if (!isObjectId(id)) throw notFound("Product not found.");
  const product = await Product.findById(id).select("_id status");
  if (!product) throw notFound("Product not found.");
  return product;
}

// GET /api/reviews/product/:productId?page=
export async function listReviews(req, res) {
  const product = await findProduct(req.params.productId);
  const { page, limit, skip } = pageParams(req.query, { defaultLimit: 10, maxLimit: 50 });
  const [reviews, total, breakdown] = await Promise.all([
    Review.find({ product: product._id, ...VISIBLE }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments({ product: product._id, ...VISIBLE }),
    Review.aggregate([{ $match: { product: product._id, ...VISIBLE } }, { $group: { _id: "$rating", count: { $sum: 1 } } }]),
  ]);
  const stars = Object.fromEntries([1, 2, 3, 4, 5].map((n) => [n, breakdown.find((b) => b._id === n)?.count || 0]));
  res.json({ ...paginated(reviews.map(publicReview), { page, limit, total }), stars });
}

// Orders that count as "bought" (paid or confirmed COD) — not unpaid, expired or cancelled.
const BOUGHT = ["pending", "processing", "shipped", "out_for_delivery", "delivered"];

// POST /api/reviews/product/:productId  { orderNumber, email, rating, title?, comment? }
// No login: the order number + the email used at checkout prove the purchase.
// Posting again with the same order updates that review.
export async function upsertReview(req, res) {
  const product = await findProduct(req.params.productId);
  const rating = integer(req.body?.rating, { min: 1, max: 5 });
  if (rating === null) throw badRequest("Please choose a rating from 1 to 5.");

  const orderNumber = line(req.body?.orderNumber, 20).toUpperCase().replace(/\s+/g, "");
  const email = line(req.body?.email, 120).toLowerCase();
  if (!orderNumber || !email) throw badRequest("Enter your order number and the email you used at checkout.");

  const order = await Order.findOne({ orderNumber, "customer.email": email }).select("_id status customer items.product");
  if (!order) throw badRequest("We couldn't find an order with that number and email.");
  if (!order.items.some((item) => item.product?.equals(product._id))) {
    throw badRequest("That order doesn't include this product.");
  }
  if (!BOUGHT.includes(order.status)) throw badRequest("You can review this once your order is confirmed.");

  const { firstName = "", lastName = "" } = order.customer || {};
  const name = [firstName.trim(), lastName.trim() ? `${lastName.trim()[0].toUpperCase()}.` : ""].filter(Boolean).join(" ") || "Customer";

  const review = await Review.findOneAndUpdate(
    { product: product._id, order: order._id },
    {
      $set: {
        name,
        email,
        rating,
        title: line(req.body?.title, 120),
        comment: text(req.body?.comment, 2000),
        verifiedPurchase: true,
        source: "website",
        status: "pending", // shown once the admin approves it
      },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  await Review.recalculate(product._id);
  res.status(201).json({ ...publicReview(review), status: review.status });
}

const SOURCES = ["website", "whatsapp", "instagram", "call", "email", "other"];
const STATUSES = ["pending", "approved", "hidden"];
const statusFilter = (status) =>
  status === "approved" ? VISIBLE : status === "hidden" ? { status: { $in: ["hidden", "rejected"] } } : { status };

const adminReview = (review) => ({
  ...publicReview(review),
  status: review.status === "rejected" ? "hidden" : review.status || "approved",
  source: review.source || "website",
  product: review.product?._id
    ? { id: review.product._id.toString(), name: review.product.name, slug: review.product.slug, image: review.product.images?.[0] || "" }
    : null,
  email: review.email || review.user?.email || "",
  orderId: review.order?.toString() || "",
});

// GET /api/reviews?status=&rating=&product=&search=&page= (admin)
export async function adminListReviews(req, res) {
  const { page, limit, skip } = pageParams(req.query, { defaultLimit: 25, maxLimit: 100 });
  const filter = STATUSES.includes(req.query.status) ? { ...statusFilter(req.query.status) } : {};
  const rating = integer(req.query.rating, { min: 1, max: 5 });
  if (rating) filter.rating = rating;
  if (isObjectId(req.query.product)) filter.product = req.query.product;
  const search = line(req.query.search, 80);
  if (search) {
    const pattern = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: pattern }, { email: pattern }, { city: pattern }, { title: pattern }, { comment: pattern }];
  }

  const [reviews, total, counts, average] = await Promise.all([
    Review.find(filter)
      .populate("product", "name slug images")
      .populate("user", "email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
    Promise.all(STATUSES.map((name) => Review.countDocuments(statusFilter(name)))),
    Review.aggregate([{ $match: VISIBLE }, { $group: { _id: null, avg: { $avg: "$rating" }, photos: { $sum: { $size: { $ifNull: ["$images", []] } } } } }]),
  ]);

  res.set("Cache-Control", "no-store");
  res.json({
    ...paginated(reviews.map(adminReview), { page, limit, total }),
    summary: {
      pending: counts[0],
      approved: counts[1],
      hidden: counts[2],
      average: average[0] ? Math.round(average[0].avg * 10) / 10 : 0,
    },
  });
}

// Reads the admin review form (multipart: text fields + up to 4 "images").
function cleanAdminFields(body, { creating }) {
  const data = {};
  const has = (key) => body[key] !== undefined;
  if (creating || has("name")) {
    data.name = line(body.name, 80);
    if (!data.name) throw badRequest("Please enter the customer's name.");
  }
  if (creating || has("rating")) {
    data.rating = integer(body.rating, { min: 1, max: 5 });
    if (data.rating === null) throw badRequest("Please choose a rating from 1 to 5.");
  }
  if (has("city")) data.city = line(body.city, 60);
  if (has("title")) data.title = line(body.title, 120);
  if (has("comment")) data.comment = text(body.comment, 2000);
  if (has("source")) {
    if (!SOURCES.includes(body.source)) throw badRequest("Invalid source.");
    data.source = body.source;
  }
  if (has("verifiedPurchase")) data.verifiedPurchase = body.verifiedPurchase === true || body.verifiedPurchase === "true";
  if (has("status")) {
    if (!STATUSES.includes(body.status)) throw badRequest("Invalid status.");
    data.status = body.status;
  }
  if (has("reply")) {
    data.reply = text(body.reply, 1000);
    data.repliedAt = data.reply ? new Date() : null;
  }
  return data;
}

function keptImages(body, current) {
  if (body.keepImages === undefined) return current;
  let keep = [];
  try {
    keep = JSON.parse(body.keepImages);
  } catch {
    throw badRequest("Could not read the photo list.");
  }
  return Array.isArray(keep) ? current.filter((url) => keep.includes(url)) : current;
}

// POST /api/reviews (admin) — a review received on WhatsApp, Instagram or a call.
export async function adminCreateReview(req, res) {
  const body = req.body || {};
  const product = await findProduct(body.product);
  const data = cleanAdminFields(body, { creating: true });
  const images = uploadedPaths(req, "images");
  if (images.length > 4) throw badRequest("Add up to 4 photos.");
  const review = await Review.create({
    source: "whatsapp",
    status: "approved",
    ...data,
    product: product._id,
    images,
  });
  await Review.recalculate(product._id);
  await review.populate("product", "name slug images");
  res.status(201).json(adminReview(review));
}

// PATCH /api/reviews/:id (admin) — approve / hide / edit / reply / photos.
export async function adminUpdateReview(req, res) {
  if (!isObjectId(req.params.id)) throw notFound("Review not found.");
  const review = await Review.findById(req.params.id);
  if (!review) throw notFound("Review not found.");
  const body = req.body || {};
  const data = cleanAdminFields(body, { creating: false });

  const before = review.product;
  if (body.product !== undefined && String(body.product) !== String(review.product)) {
    data.product = (await findProduct(body.product))._id;
  }
  const images = [...keptImages(body, review.images || []), ...uploadedPaths(req, "images")];
  if (images.length > 4) throw badRequest("A review can have up to 4 photos.");
  data.images = images;

  review.set(data);
  await review.save();
  await Review.recalculate(review.product);
  if (!before.equals(review.product)) await Review.recalculate(before);
  await review.populate("product", "name slug images");
  res.json(adminReview(review));
}

// PATCH /api/reviews/:id/approve and /:id/reject (admin) — kept for the earlier
// approve/reject buttons; reject hides the review.
async function setStatus(req, res, status) {
  if (!isObjectId(req.params.id)) throw notFound("Review not found.");
  const review = await Review.findById(req.params.id);
  if (!review) throw notFound("Review not found.");
  review.status = status;
  await review.save();
  await Review.recalculate(review.product);
  res.json({ ok: true });
}
export const approveReview = (req, res) => setStatus(req, res, "approved");
export const rejectReview = (req, res) => setStatus(req, res, "hidden");

// POST /api/reviews/approve-all (admin)
export async function adminApproveAll(req, res) {
  const products = await Review.distinct("product", { status: "pending" });
  const { modifiedCount } = await Review.updateMany({ status: "pending" }, { $set: { status: "approved" } });
  await Promise.all(products.map((id) => Review.recalculate(id)));
  res.json({ approved: modifiedCount });
}

// DELETE /api/reviews/:id (admin)
export async function deleteReview(req, res) {
  if (!isObjectId(req.params.id)) throw notFound("Review not found.");
  const review = await Review.findById(req.params.id);
  if (!review) throw notFound("Review not found.");
  await review.deleteOne();
  await Review.recalculate(review.product);
  res.json({ ok: true });
}
