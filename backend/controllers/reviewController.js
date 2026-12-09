import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Review from "../models/Review.js";

import { badRequest, notFound, paginated } from "../utils/apiResponse.js";

import {
  integer,
  isObjectId,
  line,
  pageParams,
  text,
} from "../utils/validate.js";

// ==========================================
// PUBLIC REVIEW DATA
// ==========================================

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
  if (!isObjectId(id)) {
    throw notFound("Product not found.");
  }

  const product = await Product.findById(id).select("_id status");

  if (!product) {
    throw notFound("Product not found.");
  }

  return product;
}

// ==========================================
// CUSTOMER: GET APPROVED REVIEWS
// ==========================================

export async function listReviews(req, res) {
  const product = await findProduct(req.params.productId);

  const { page, limit, skip } = pageParams(req.query, {
    defaultLimit: 10,
    maxLimit: 50,
  });

  const filter = {
    product: product._id,
    status: "approved",
  };

  const [reviews, total, breakdown] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),

    Review.countDocuments(filter),

    Review.aggregate([
      { $match: filter },
      {
        $group: {
          _id: "$rating",
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const stars = Object.fromEntries(
    [1, 2, 3, 4, 5].map((n) => [
      n,
      breakdown.find((b) => b._id === n)?.count || 0,
    ]),
  );

  res.json({
    ...paginated(reviews.map(publicReview), { page, limit, total }),
    stars,
  });
}

// ==========================================
// CUSTOMER: SUBMIT REVIEW
// ==========================================

const BOUGHT = [
  "pending",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
];

export async function upsertReview(req, res) {
  const product = await findProduct(req.params.productId);

  const rating = integer(req.body?.rating, {
    min: 1,
    max: 5,
  });

  if (rating === null) {
    throw badRequest("Please choose a rating from 1 to 5.");
  }

  const orderNumber = line(req.body?.orderNumber, 20)
    .toUpperCase()
    .replace(/\s+/g, "");

  const email = line(req.body?.email, 120).toLowerCase();

  if (!orderNumber || !email) {
    throw badRequest("Enter your order number and checkout email.");
  }

  const order = await Order.findOne({
    orderNumber,
    "customer.email": email,
  }).select("_id status customer items.product");

  if (!order) {
    throw badRequest("We couldn't find an order with that number and email.");
  }

  if (!order.items.some((item) => item.product?.equals(product._id))) {
    throw badRequest("That order doesn't include this product.");
  }

  if (!BOUGHT.includes(order.status)) {
    throw badRequest("You can review this once your order is confirmed.");
  }

  const { firstName = "", lastName = "" } = order.customer || {};

  const name =
    [
      firstName.trim(),
      lastName.trim() ? `${lastName.trim()[0].toUpperCase()}.` : "",
    ]
      .filter(Boolean)
      .join(" ") || "Customer";

  const review = await Review.findOneAndUpdate(
    {
      product: product._id,
      order: order._id,
    },
    {
      $set: {
        name,
        email,
        rating,
        title: line(req.body?.title, 120),
        comment: text(req.body?.comment, 2000),

        verifiedPurchase: true,

        // Every new or edited review needs approval
        status: "pending",
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  await Review.recalculate(product._id);

  res.status(201).json({
    ...publicReview(review),
    message: "Your review has been submitted and is awaiting admin approval.",
  });
}

// ==========================================
// ADMIN: GET ALL REVIEWS
// ==========================================

export async function adminListReviews(req, res) {
  const { page, limit, skip } = pageParams(req.query, {
    defaultLimit: 25,
    maxLimit: 100,
  });

  const filter = {};

  const rating = integer(req.query.rating, {
    min: 1,
    max: 5,
  });

  if (rating) {
    filter.rating = rating;
  }

  // Optional status filter
  if (["pending", "approved", "rejected"].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const [reviews, total] = await Promise.all([
    Review.find(filter)
      .populate("product", "name slug")
      .populate("user", "email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Review.countDocuments(filter),
  ]);

  res.json(
    paginated(
      reviews.map((review) => ({
        ...publicReview(review),

        status: review.status || "pending",

        product: review.product
          ? {
              id: review.product._id.toString(),
              name: review.product.name,
              slug: review.product.slug,
            }
          : null,

        email: review.email || review.user?.email || "",
      })),
      { page, limit, total },
    ),
  );
}

// ==========================================
// ADMIN: APPROVE REVIEW
// ==========================================

export async function approveReview(req, res) {
  if (!isObjectId(req.params.id)) {
    throw notFound("Review not found.");
  }

  const review = await Review.findById(req.params.id);

  if (!review) {
    throw notFound("Review not found.");
  }

  review.status = "approved";

  await review.save();

  await Review.recalculate(review.product);

  res.json({
    ok: true,
    message: "Review approved successfully.",
  });
}

// ==========================================
// ADMIN: REJECT REVIEW
// ==========================================

export async function rejectReview(req, res) {
  if (!isObjectId(req.params.id)) {
    throw notFound("Review not found.");
  }

  const review = await Review.findById(req.params.id);

  if (!review) {
    throw notFound("Review not found.");
  }

  review.status = "rejected";

  await review.save();

  await Review.recalculate(review.product);

  res.json({
    ok: true,
    message: "Review rejected successfully.",
  });
}

// ==========================================
// ADMIN: DELETE REVIEW
// ==========================================

export async function deleteReview(req, res) {
  if (!isObjectId(req.params.id)) {
    throw notFound("Review not found.");
  }

  const review = await Review.findById(req.params.id);

  if (!review) {
    throw notFound("Review not found.");
  }

  const productId = review.product;

  await review.deleteOne();

  await Review.recalculate(productId);

  res.json({
    ok: true,
    message: "Review deleted successfully.",
  });
}
