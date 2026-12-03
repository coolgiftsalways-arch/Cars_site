import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { VEHICLE_TYPES } from "../config/store.js";
import { conflict, notFound } from "../utils/apiResponse.js";
import { integer, line, slugify, text } from "../utils/validate.js";
import { uploadedPaths } from "../middleware/uploadMiddleware.js";

// GET /api/categories?vehicleType=bike
export async function listCategories(req, res) {
  const filter = { active: true };
  if (VEHICLE_TYPES.includes(req.query.vehicleType)) filter.vehicleType = { $in: [req.query.vehicleType, "universal"] };
  const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 }).lean();
  res.json({ items: categories });
}

// GET /api/categories/admin/all (admin) — includes hidden categories
export async function adminListCategories(req, res) {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
  const counts = await Product.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]);
  const byId = new Map(counts.map((row) => [String(row._id), row.count]));
  res.json({ items: categories.map((category) => ({ ...category, productCount: byId.get(String(category._id)) || 0 })) });
}

// GET /api/categories/:slug
export async function getCategory(req, res) {
  const category = await Category.findOne({ slug: String(req.params.slug).toLowerCase(), active: true }).lean();
  if (!category) throw notFound("Category not found.");
  res.json(category);
}

function categoryFields(body, req) {
  const fields = {};
  if (body.name !== undefined) fields.name = line(body.name, 60);
  if (body.slug !== undefined || body.name !== undefined) fields.slug = slugify(body.slug || body.name);
  if (body.description !== undefined) fields.description = text(body.description, 500);
  if (VEHICLE_TYPES.includes(body.vehicleType)) fields.vehicleType = body.vehicleType;
  if (body.sortOrder !== undefined) fields.sortOrder = integer(body.sortOrder, { min: -1000, max: 1000 }) ?? 0;
  if (body.active !== undefined) fields.active = body.active === true || body.active === "true";
  const [image] = uploadedPaths(req, "image");
  if (image) fields.image = image;
  else if (body.image !== undefined) fields.image = line(body.image, 500);
  return fields;
}

// POST /api/categories (admin, multipart with optional "image")
export async function createCategory(req, res) {
  const category = await Category.create(categoryFields(req.body || {}, req));
  res.status(201).json(category);
}

// PATCH /api/categories/:id (admin)
export async function updateCategory(req, res) {
  const category = await Category.findByIdAndUpdate(req.params.id, categoryFields(req.body || {}, req), {
    new: true,
    runValidators: true,
  });
  if (!category) throw notFound("Category not found.");
  res.json(category);
}

// DELETE /api/categories/:id (admin)
export async function deleteCategory(req, res) {
  const inUse = await Product.countDocuments({ category: req.params.id });
  if (inUse) throw conflict(`${inUse} product(s) still use this category. Move them first.`);
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw notFound("Category not found.");
  res.json({ ok: true });
}
