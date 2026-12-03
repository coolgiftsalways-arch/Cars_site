import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

// Signs a login token for a user. tokenVersion changes when the password
// changes, which signs every older session out.
export default function generateToken(user) {
  const expiresInSeconds = env.jwtExpiresDays * 24 * 60 * 60;
  const token = jwt.sign({ sub: user._id.toString(), v: user.tokenVersion || 0 }, env.jwtSecret, {
    algorithm: "HS256",
    expiresIn: expiresInSeconds,
  });
  return { token, expiresAt: new Date(Date.now() + expiresInSeconds * 1000) };
}
