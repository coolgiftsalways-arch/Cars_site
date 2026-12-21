import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { VEHICLE_TYPES } from "../config/store.js";
import { badRequest, notFound, paginated } from "../utils/apiResponse.js";
import { integer, isObjectId, line, pageParams, slugify, stringList, text } from "../utils/validate.js";
import { uploadedPaths } from "../middleware/uploadMiddleware.js";

// The order set in the admin Products list (drag and drop / Sr no).
export const SHOP_ORDER = { sortOrder: 1, createdAt: 1, _id: 1 };

const SORTS = {
  shop: SHOP_ORDER,
  newest: { createdAt: -1 },
  "price-asc": { price: 1 },
  "price-desc": { price: -1 },
  rating: { rating: -1, numReviews: -1 },
  // "Best sellers": featured products first, then the most reviewed, then the admin's order.
  popular: { featured: -1, numReviews: -1, ...SHOP_ORDER },
};

// What shoppers see about a product.
export const publicProduct = (product) => ({
  id: product._id.toString(),
  name: product.name,
  slug: product.slug,
  sku: product.sku,
  brand: product.brand,
  shortDescription: product.shortDescription,
  description: product.description,
  category: product.category && product.category.name
    ? { id: product.category._id.toString(), name: product.category.name, slug: product.category.slug }
    : null,
  vehicleType: product.vehicleType,
  price: product.price,
  compareAtPrice: product.compareAtPrice > product.price ? product.compareAtPrice : 0,
  inStock: product.stock > 0,
  stock: product.stock,
  images: product.images,
  videos: product.videos || [],
  colors: product.colors,
  features: product.features,
  tags: product.tags,
  featured: product.featured,
  status: product.status,
  sortOrder: product.sortOrder || 0,
  rating: product.rating,
  numReviews: product.numReviews,
});

// GET /api/products?search=&category=<slug>&vehicleType=car&minPrice=&maxPrice=&featured=true&inStock=true&sort=newest&page=&limit=
export async function listProducts(req, res) {
  const { page, limit, skip } = pageParams(req.query, { defaultLimit: 12, maxLimit: 60 });
  const filter = { status: "active" };

  const search = line(req.query.search, 80);
  if (search) filter.$text = { $search: search };

  if (req.query.category) {
    const category = await Category.findOne({ slug: String(req.query.category).toLowerCase() }).select("_id");
    if (!category) return res.json(paginated([], { page, limit, total: 0 }));
    filter.category = category._id;
  }
  if (VEHICLE_TYPES.includes(req.query.vehicleType)) filter.vehicleType = { $in: [req.query.vehicleType, "universal"] };

  const minPrice = integer(req.query.minPrice, { min: 0 });
  const maxPrice = integer(req.query.maxPrice, { min: 0 });
  if (minPrice !== null || maxPrice !== null) {
    filter.price = {};
    if (minPrice !== null) filter.price.$gte = minPrice;
    if (maxPrice !== null) filter.price.$lte = maxPrice;
  }
  if (req.query.featured === "true") filter.featured = true;
  if (req.query.inStock === "true") filter.stock = { $gt: 0 };

  const sort = SORTS[req.query.sort] || (search ? { score: { $meta: "textScore" } } : SHOP_ORDER);

  const [products, total] = await Promise.all([
    Product.find(filter).populate("category", "name slug").sort(sort).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json(paginated(products.map(publicProduct), { page, limit, total }));
}

// GET /api/products/:slug  (slug or id)
export async function getProduct(req, res) {
  const key = String(req.params.slug);
  const product = await Product.findOne(isObjectId(key) ? { _id: key } : { slug: key.toLowerCase() }).populate("category", "name slug");
  if (!product || product.status !== "active") throw notFound("Product not found.");

  const related = await Product.find({
    _id: { $ne: product._id },
    status: "active",
    ...(product.category ? { category: product.category._id } : { vehicleType: product.vehicleType }),
  })
    .populate("category", "name slug")
    .limit(4);

  res.json({ product: publicProduct(product), related: related.map(publicProduct) });
}

// ---------- admin ----------

async function productFields(body, req) {
  const fields = {};
  if (body.name !== undefined) fields.name = line(body.name, 140);
  if (body.slug !== undefined || body.name !== undefined) fields.slug = slugify(body.slug || body.name);
  for (const [key, max] of [["sku", 40], ["brand", 60], ["shortDescription", 300]]) {
    if (body[key] !== undefined) fields[key] = line(body[key], max);
  }
  if (body.description !== undefined) fields.description = text(body.description, 8000);
  if (body.category !== undefined) {
    if (body.category && !isObjectId(body.category)) throw badRequest("Unknown category.");
    if (body.category && !(await Category.exists({ _id: body.category }))) throw badRequest("Unknown category.");
    fields.category = body.category || undefined;
  }
  if (VEHICLE_TYPES.includes(body.vehicleType)) fields.vehicleType = body.vehicleType;
  for (const key of ["price", "compareAtPrice", "stock"]) {
    if (body[key] === undefined) continue;
    const value = integer(body[key], { min: 0, max: 10000000 });
    if (value === null) throw badRequest(`${key} must be a whole number.`);
    fields[key] = value;
  }
  for (const key of ["colors", "tags"]) {
    if (body[key] !== undefined) fields[key] = stringList(body[key], { maxItems: 20, maxLength: 120 });
  }
  // Features may contain commas, so a text value is split on new lines only.
  if (body.features !== undefined) {
    const list = typeof body.features === "string" ? body.features.split("\n") : body.features;
    fields.features = stringList(list, { maxItems: 20, maxLength: 200 });
  }
  if (body.featured !== undefined) fields.featured = body.featured === true || body.featured === "true";
  if (["active", "draft"].includes(body.status)) fields.status = body.status;

  // Existing image URLs (to keep / reorder) + newly uploaded files.
  const uploaded = uploadedPaths(req);
  if (body.images !== undefined || uploaded.length) {
    const keptList = typeof body.images === "string" ? body.images.split("\n") : body.images;
    const kept = body.images !== undefined ? stringList(keptList, { maxItems: 12, maxLength: 500 }) : null;
    fields.images = kept ? [...kept, ...uploaded].slice(0, 12) : null;
    fields.appendImages = kept ? null : uploaded;
  }

  // Same for videos: the ones to keep (in order) + newly uploaded files.
  const uploadedVideos = uploadedPaths(req, "videos");
  if (body.videos !== undefined || uploadedVideos.length) {
    const keptList = typeof body.videos === "string" ? body.videos.split("\n") : body.videos;
    const kept = body.videos !== undefined ? stringList(keptList, { maxItems: 6, maxLength: 500 }) : null;
    fields.videos = kept ? [...kept, ...uploadedVideos].slice(0, 6) : null;
    fields.appendVideos = kept ? null : uploadedVideos;
  }
  return fields;
}

// GET /api/products/admin/all?search=&status=  (in shop order)
export async function adminListProducts(req, res) {
  const { page, limit, skip } = pageParams(req.query, { defaultLimit: 25, maxLimit: 1000 });
  const filter = {};
  const search = line(req.query.search, 80);
  if (search) filter.$text = { $search: search };
  if (["active", "draft"].includes(req.query.status)) filter.status = req.query.status;
  const [products, total] = await Promise.all([
    Product.find(filter).populate("category", "name slug").sort(SHOP_ORDER).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json(paginated(products.map(publicProduct), { page, limit, total }));
}

// PUT /api/products/admin/order (admin)  { ids: [first, second, …] }
// Saves the order set by drag and drop: Sr no 1, 2, 3 … in that order.
// Products not in the list keep their place after the listed ones.
export async function reorderProducts(req, res) {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(String) : null;
  if (!ids?.length || ids.length > 5000 || !ids.every(isObjectId) || new Set(ids).size !== ids.length) {
    throw badRequest("Send the product ids in their new order.");
  }
  const all = await Product.find().sort(SHOP_ORDER).select("_id").lean();
  const known = new Set(all.map((p) => String(p._id)));
  if (!ids.every((id) => known.has(id))) throw badRequest("Some of those products no longer exist. Reload the page.");

  const listed = new Set(ids);
  const ordered = [...ids, ...all.map((p) => String(p._id)).filter((id) => !listed.has(id))];
  await Product.bulkWrite(
    ordered.map((id, index) => ({ updateOne: { filter: { _id: id }, update: { $set: { sortOrder: index + 1 } } } })),
  );
  res.json({ ok: true, count: ordered.length });
}

// GET /api/products/admin/:id (admin) — drafts included
export async function adminGetProduct(req, res) {
  if (!isObjectId(req.params.id)) throw notFound("Product not found.");
  const product = await Product.findById(req.params.id).populate("category", "name slug");
  if (!product) throw notFound("Product not found.");
  res.json(publicProduct(product));
}

// POST /api/products (admin, multipart: fields + "images" files)
export async function createProduct(req, res) {
  const { appendImages, appendVideos, ...fields } = await productFields(req.body || {}, req);
  if (appendImages) fields.images = appendImages;
  if (appendVideos) fields.videos = appendVideos;
  // New products go to the end of the shop order.
  const last = await Product.findOne().sort({ sortOrder: -1 }).select("sortOrder").lean();
  fields.sortOrder = (last?.sortOrder || 0) + 1;
  const product = await Product.create(fields);
  res.status(201).json(publicProduct(await product.populate("category", "name slug")));
}

// PATCH /api/products/:id (admin)
export async function updateProduct(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) throw notFound("Product not found.");
  const { appendImages, images, appendVideos, videos, ...fields } = await productFields(req.body || {}, req);
  product.set(fields);
  if (images) product.images = images;
  if (appendImages?.length) product.images = [...product.images, ...appendImages].slice(0, 12);
  if (videos) product.videos = videos;
  if (appendVideos?.length) product.videos = [...product.videos, ...appendVideos].slice(0, 6);
  await product.save();
  res.json(publicProduct(await product.populate("category", "name slug")));
}

// DELETE /api/products/:id (admin) — old orders keep their own copy of the item.
export async function deleteProduct(req, res) {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw notFound("Product not found.");
  res.json({ ok: true });
}
