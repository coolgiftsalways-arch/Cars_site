// Limits how often one visitor (IP address) can hit the sensitive endpoints.
import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

const limiter = ({ minutes, limit, message, ...rest }) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => env.isTest,
    message: { message },
    ...rest,
  });

export const authLimiter = limiter({
  minutes: 15,
  limit: 10,
  skipSuccessfulRequests: true,
  message: "Too many login attempts. Please try again in 15 minutes.",
});
export const checkoutLimiter = limiter({ minutes: 10, limit: 20, message: "Too many checkout attempts. Please wait a few minutes." });
export const trackLimiter = limiter({ minutes: 15, limit: 40, message: "Too many tries. Please wait a few minutes." });
// The payment screen checks the order status every few seconds.
export const statusLimiter = limiter({ minutes: 5, limit: 300, message: "Too many requests. Please slow down." });
export const apiLimiter = limiter({ minutes: 5, limit: 1500, message: "Too many requests. Please slow down." });
// The footer "Get offers" signup box.
export const newsletterLimiter = limiter({ minutes: 15, limit: 10, message: "Too many signups from here. Please try again later." });
// The checkout page saves the cart while the shopper types.
export const cartCaptureLimiter = limiter({ minutes: 10, limit: 60, message: "Too many requests. Please slow down." });
