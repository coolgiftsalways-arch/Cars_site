import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Review from "../models/Review.js";
import { badRequest, forbidden, notFound, paginated } from "../utils/apiResponse.js";
import { integer, isObjectId, line, pageParams, text } from "../utils/validate.js";

const publicReview = (review) => ({
  id: review._id.toString(),
  name: review.name,
  rating: review.rating,
  title: review.title,
  comment: review.comment,
  verifiedPurchase: review.verifiedPurchase,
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
    Review.find({ product: product._id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments({ product: product._id }),
    Review.aggregate([{ $match: { product: product._id } }, { $group: { _id: "$rating", count: { $sum: 1 } } }]),
  ]);
  const stars = Object.fromEntries([1, 2, 3, 4, 5].map((n) => [n, breakdown.find((b) => b._id === n)?.count || 0]));
  res.json({ ...paginated(reviews.map(publicReview), { page, limit, total }), stars });
}

// POST /api/reviews/product/:productId  { rating, title?, comment? }  — posting again updates your review.
export async function upsertReview(req, res) {
  const product = await findProduct(req.params.productId);
  const rating = integer(req.body?.rating, { min: 1, max: 5 });
  if (rating === null) throw badRequest("Please choose a rating from 1 to 5.");

  const verifiedPurchase = Boolean(
    await Order.exists({ user: req.user._id, status: "delivered", "items.product": product._id }),
  );

  const review = await Review.findOneAndUpdate(
    { product: product._id, user: req.user._id },
    {
      $set: {
        name: req.user.name,
        rating,
        title: line(req.body?.title, 120),
        comment: text(req.body?.comment, 2000),
        verifiedPurchase,
      },
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  await Review.recalculate(product._id);
  res.status(201).json(publicReview(review));
}

// GET /api/reviews?page= (admin) — newest reviews across all products
export async function adminListReviews(req, res) {
  const { page, limit, skip } = pageParams(req.query, { defaultLimit: 25, maxLimit: 100 });
  const filter = {};
  const rating = integer(req.query.rating, { min: 1, max: 5 });
  if (rating) filter.rating = rating;
  const [reviews, total] = await Promise.all([
    Review.find(filter).populate("product", "name slug").populate("user", "email").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments(filter),
  ]);
  res.json(
    paginated(
      reviews.map((review) => ({
        ...publicReview(review),
        product: review.product ? { id: review.product._id.toString(), name: review.product.name, slug: review.product.slug } : null,
        email: review.user?.email || "",
      })),
      { page, limit, total },
    ),
  );
}

// DELETE /api/reviews/:id — your own review, or any review for an admin.
export async function deleteReview(req, res) {
  if (!isObjectId(req.params.id)) throw notFound("Review not found.");
  const review = await Review.findById(req.params.id);
  if (!review) throw notFound("Review not found.");
  if (req.user.role !== "admin" && !review.user.equals(req.user._id)) throw forbidden();
  await review.deleteOne();
  await Review.recalculate(review.product);
  res.json({ ok: true });
}
