// Store settings that can be changed from Admin → Settings without editing
// backend/.env. The .env values are the defaults; whatever is saved in the
// admin panel (Setting key "storeSettings") is laid on top of them.
//
// The rest of the code keeps reading env.store.* as before: saving here
// updates those values in place, so changes take effect at once, with no restart.
import Setting from "../models/Setting.js";
import { env, isRazorpayConfigured } from "../config/env.js";
import { email, integer, line } from "../utils/validate.js";

const KEY = "storeSettings";
const REFRESH_MS = 60 * 1000; // picks up changes saved by another server process

// Every setting the admin panel can edit: where it lives in env, and how to clean it.
export const SETTINGS = [
  // Online (UPI) payment
  { key: "upiDiscountPercent", label: "UPI discount", path: "store.upiDiscountPercent", type: "int", min: 0, max: 90 },
  { key: "paymentWindowMinutes", label: "Time to finish a UPI payment", path: "store.paymentWindowMinutes", type: "int", min: 16, max: 24 * 60 },

  // Cash on Delivery
  { key: "codEnabled", label: "Cash on Delivery", path: "store.codEnabled", type: "bool" },
  { key: "codDiscountPercent", label: "COD discount", path: "store.codDiscountPercent", type: "int", min: 0, max: 90 },
  { key: "codAdvance", label: "COD advance", path: "store.codAdvance", type: "int", min: 0, max: 100000 },

  // Delivery promise (days)
  { key: "upiDeliveryMinDays", label: "UPI fastest delivery", path: "store.upiDelivery.minDays", type: "int", min: 0, max: 60 },
  { key: "upiDeliveryMaxDays", label: "UPI slowest delivery", path: "store.upiDelivery.maxDays", type: "int", min: 0, max: 90 },
  { key: "codDeliveryMinDays", label: "COD fastest delivery", path: "store.codDelivery.minDays", type: "int", min: 0, max: 60 },
  { key: "codDeliveryMaxDays", label: "COD slowest delivery", path: "store.codDelivery.maxDays", type: "int", min: 0, max: 90 },

  // Shipping charge
  { key: "shippingFee", label: "Shipping charge", path: "store.shippingFee", type: "int", min: 0, max: 100000 },
  { key: "freeShippingAbove", label: "Free shipping above", path: "store.freeShippingAbove", type: "int", min: 0, max: 10000000 },

  // Store
  { key: "maxQuantityPerItem", label: "Max quantity per item", path: "store.maxQuantityPerItem", type: "int", min: 1, max: 100 },
  { key: "supportEmail", label: "Support email", path: "store.supportEmail", type: "email" },
  { key: "supportPhone", label: "Support phone", path: "store.supportPhone", type: "text", max: 30 },
  { key: "whatsapp", label: "WhatsApp number", path: "store.whatsapp", type: "whatsapp" },
];

const getPath = (path) => path.split(".").reduce((node, part) => node?.[part], env);

function setPath(path, value) {
  const parts = path.split(".");
  const last = parts.pop();
  const node = parts.reduce((current, part) => current[part], env);
  node[last] = value;
}

// The .env values, captured once at start-up (before anything is overridden).
const ENV_DEFAULTS = Object.fromEntries(SETTINGS.map((s) => [s.key, structuredClone(getPath(s.path))]));

// Cleans one value from the browser. Returns { value } or { error }.
function clean(setting, raw) {
  switch (setting.type) {
    case "bool":
      if (typeof raw === "boolean") return { value: raw };
      if (raw === "true" || raw === "false") return { value: raw === "true" };
      return { error: "must be on or off" };
    case "int": {
      const value = integer(raw, { min: setting.min, max: setting.max });
      return value === null ? { error: `must be a whole number from ${setting.min} to ${setting.max}` } : { value };
    }
    case "text":
      return { value: line(raw, setting.max) };
    case "email": {
      const typed = line(raw, 254);
      if (!typed) return { value: "" };
      const value = email(typed);
      return value ? { value } : { error: "is not a valid email address" };
    }
    case "whatsapp": {
      // Same rule as WHATSAPP_NUMBER in .env: digits with country code; 10-digit Indian numbers get 91.
      const typed = line(raw, 40);
      if (!typed) return { value: "" };
      const digits = typed.replace(/\D/g, "").replace(/^0+/, "");
      const value = digits.length === 10 ? `91${digits}` : digits;
      return value.length >= 11 && value.length <= 15
        ? { value }
        : { error: "must be a mobile number, e.g. 9876543210 or 919876543210" };
    }
    default:
      return { error: "is not supported" };
  }
}

// Saved values that are still valid (a setting removed or tightened later is ignored).
function sanitizeSaved(saved = {}) {
  const result = {};
  for (const setting of SETTINGS) {
    if (!(setting.key in saved)) continue;
    const { value, error } = clean(setting, saved[setting.key]);
    if (!error) result[setting.key] = value;
  }
  return result;
}

let overrides = {};

function apply(saved) {
  overrides = sanitizeSaved(saved);
  for (const setting of SETTINGS) {
    const value = setting.key in overrides ? overrides[setting.key] : ENV_DEFAULTS[setting.key];
    setPath(setting.path, structuredClone(value));
  }
}

// Reads the saved settings into env. Called at start-up and then every minute.
export async function loadStoreSettings() {
  const doc = await Setting.findOne({ key: KEY }).lean();
  apply(doc?.value || {});
}

// Returns a function that stops the refresh (used on shutdown).
export function startSettingsRefresh() {
  const timer = setInterval(() => {
    loadStoreSettings().catch((error) => console.warn("⚠ Store settings refresh failed:", error.message));
  }, REFRESH_MS);
  timer.unref?.();
  return () => clearInterval(timer);
}

// What is in effect right now, the .env defaults, and which keys were changed in the admin panel.
export function currentSettings() {
  return {
    values: Object.fromEntries(SETTINGS.map((s) => [s.key, structuredClone(getPath(s.path))])),
    defaults: structuredClone(ENV_DEFAULTS),
    changed: Object.keys(overrides),
  };
}

// Validates and saves a set of changes. Returns { errors } (nothing saved) or { saved: true }.
// A value equal to the .env default is not stored, so .env stays the source for it.
export async function saveStoreSettings(changes = {}, { reset = [] } = {}) {
  const errors = [];
  const next = { ...overrides };

  for (const key of reset) delete next[key];

  for (const setting of SETTINGS) {
    if (!(setting.key in changes)) continue;
    const { value, error } = clean(setting, changes[setting.key]);
    if (error) {
      errors.push(`${setting.label} ${error}.`);
      continue;
    }
    if (JSON.stringify(value) === JSON.stringify(ENV_DEFAULTS[setting.key])) delete next[setting.key];
    else next[setting.key] = value;
  }

  const pick = (key) => (key in next ? next[key] : ENV_DEFAULTS[key]);
  if (pick("upiDeliveryMinDays") > pick("upiDeliveryMaxDays")) {
    errors.push("UPI delivery: the fastest day can't be later than the slowest day.");
  }
  if (pick("codDeliveryMinDays") > pick("codDeliveryMaxDays")) {
    errors.push("COD delivery: the fastest day can't be later than the slowest day.");
  }
  if (!isRazorpayConfigured() && !pick("codEnabled")) {
    errors.push(
      "Online payment (Razorpay) isn't set up, so Cash on Delivery can't be switched off: customers would have no way to pay.",
    );
  }

  if (errors.length) return { errors };

  await Setting.updateOne({ key: KEY }, { $set: { value: next } }, { upsert: true });
  apply(next);
  return { saved: true };
}
