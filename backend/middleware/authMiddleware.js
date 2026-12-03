// "Authorization: Bearer <token>" from /api/users/login or /api/users/register.
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import User from "../models/User.js";

async function userFromRequest(req) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;

  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
    const user = await User.findById(payload.sub);
    if (!user || (user.tokenVersion || 0) !== payload.v) return null;
    return user;
  } catch {
    return null;
  }
}

// Route needs a signed-in user.
export async function protect(req, res, next) {
  const user = await userFromRequest(req);
  if (!user) return res.status(401).json({ message: "Please log in." });
  req.user = user;
  next();
}

// Route works for guests too, but knows who is signed in (e.g. checkout).
export async function optionalAuth(req, res, next) {
  req.user = await userFromRequest(req);
  next();
}

// Use after protect.
export function admin(req, res, next) {
  if (req.user?.role !== "admin") return res.status(403).json({ message: "Admins only." });
  next();
}
