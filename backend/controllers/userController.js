import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";
import { badRequest, notFound, paginated, unauthorized } from "../utils/apiResponse.js";
import { email, escapeRegex, line, pageParams, phone, pincode } from "../utils/validate.js";

const authResponse = (user) => ({ user: user.toPublic(), ...generateToken(user) });

// POST /api/users/register  { name, email, password, phone? }
export async function register(req, res) {
  const body = req.body || {};
  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < 8) throw badRequest("Password must be at least 8 characters long.");
  if (password.length > 128) throw badRequest("Password is too long.");

  const user = await User.create({
    name: line(body.name, 80),
    email: email(body.email) || line(body.email, 254),
    phone: body.phone ? phone(body.phone) || line(body.phone, 20) : undefined,
    password,
  });
  res.status(201).json(authResponse(user));
}

// POST /api/users/login  { email, password }
export async function login(req, res) {
  const user = await User.findOne({ email: email(req.body?.email) }).select("+password");
  if (!user || !(await user.matchPassword(req.body?.password))) {
    throw unauthorized("Wrong email or password.");
  }
  res.json(authResponse(user));
}

// GET /api/users/me
export async function getMe(req, res) {
  res.json({ user: req.user.toPublic() });
}

const cleanAddress = (raw = {}) => ({
  label: line(raw.label, 40) || "Home",
  line1: line(raw.line1, 200),
  line2: line(raw.line2, 200),
  city: line(raw.city, 80),
  state: line(raw.state, 60),
  pincode: pincode(raw.pincode) || line(raw.pincode, 12),
  isDefault: Boolean(raw.isDefault),
});

// PATCH /api/users/me  { name?, phone?, addresses?, currentPassword?, newPassword? }
export async function updateMe(req, res) {
  const body = req.body || {};
  const user = await User.findById(req.user._id).select("+password");

  if (body.name !== undefined) user.name = line(body.name, 80);
  if (body.phone !== undefined) user.phone = body.phone ? phone(body.phone) || line(body.phone, 20) : undefined;
  if (Array.isArray(body.addresses)) user.addresses = body.addresses.slice(0, 10).map(cleanAddress);

  let newToken = null;
  if (body.newPassword !== undefined) {
    if (!(await user.matchPassword(body.currentPassword))) throw badRequest("Your current password is wrong.");
    if (typeof body.newPassword !== "string" || body.newPassword.length < 8) {
      throw badRequest("New password must be at least 8 characters long.");
    }
    user.password = body.newPassword;
    newToken = true;
  }

  await user.save();
  res.json(newToken ? authResponse(user) : { user: user.toPublic() });
}

// ---------- admin ----------

// GET /api/users?search=&page=
export async function listUsers(req, res) {
  const { page, limit, skip } = pageParams(req.query, { defaultLimit: 25, maxLimit: 100 });
  const search = line(req.query.search, 80);
  const filter = search
    ? { $or: [{ name: new RegExp(escapeRegex(search), "i") }, { email: new RegExp(escapeRegex(search), "i") }, { phone: search }] }
    : {};
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json(paginated(users.map((user) => user.toPublic()), { page, limit, total }));
}

// PATCH /api/users/:id/role  { role }
export async function setRole(req, res) {
  const role = req.body?.role;
  if (!["customer", "admin"].includes(role)) throw badRequest("Role must be customer or admin.");
  if (req.params.id === req.user._id.toString()) throw badRequest("You can't change your own role.");
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  if (!user) throw notFound("User not found.");
  res.json({ user: user.toPublic() });
}
