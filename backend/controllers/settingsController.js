// Admin → Settings: UPI discount, Cash on Delivery, delivery days, shipping
// and contact details.
import { isRazorpayConfigured } from "../config/env.js";
import { currentSettings, saveStoreSettings, SETTINGS } from "../services/storeSettings.js";
import { badRequest } from "../utils/apiResponse.js";

const payload = () => ({ ...currentSettings(), razorpayConfigured: isRazorpayConfigured() });

// GET /api/settings (admin)
export function getSettings(req, res) {
  res.set("Cache-Control", "no-store");
  res.json(payload());
}

// PUT /api/settings (admin)  { values: { key: value, ... }, reset: [key, ...] }
export async function updateSettings(req, res) {
  const body = req.body || {};
  const known = new Set(SETTINGS.map((setting) => setting.key));
  const values = Object.fromEntries(
    Object.entries(body.values && typeof body.values === "object" ? body.values : {}).filter(([key]) => known.has(key)),
  );
  const reset = Array.isArray(body.reset) ? body.reset.filter((key) => known.has(key)) : [];

  const result = await saveStoreSettings(values, { reset });
  if (result.errors) throw badRequest(result.errors.join(" "), { errors: result.errors });

  res.set("Cache-Control", "no-store");
  res.json(payload());
}
