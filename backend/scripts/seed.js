// Adds starter categories and products when the database is empty.
//   npm run seed           (only if there are no products yet)
//   npm run seed -- --force (wipes products + categories first)
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { connectDB } from "../config/db.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";

const categories = [
  { name: "Bike Accessories", slug: "bike-accessories", vehicleType: "bike", sortOrder: 1 },
  { name: "Car Accessories", slug: "car-accessories", vehicleType: "car", sortOrder: 2 },
  { name: "Cycle Gear", slug: "cycle-gear", vehicleType: "cycle", sortOrder: 3 },
  { name: "Riding Essentials", slug: "riding-essentials", vehicleType: "universal", sortOrder: 4 },
];

const products = [
  { name: "Waterproof Bike Phone Mount", slug: "waterproof-bike-phone-mount", category: "bike-accessories", vehicleType: "bike", price: 799, compareAtPrice: 1299, stock: 40, featured: true, shortDescription: "360° rotating handlebar mount with a rain-proof touch case." },
  { name: "LED Bike Indicator Set", slug: "led-bike-indicator-set", category: "bike-accessories", vehicleType: "bike", price: 649, compareAtPrice: 999, stock: 25, shortDescription: "Bright sequential LED indicators, plug-and-play." },
  { name: "Car Dash Camera 1080p", slug: "car-dash-camera-1080p", category: "car-accessories", vehicleType: "car", price: 2499, compareAtPrice: 3999, stock: 15, featured: true, shortDescription: "Full-HD loop recording with night vision and G-sensor." },
  { name: "Wireless Car Charger Mount", slug: "wireless-car-charger-mount", category: "car-accessories", vehicleType: "car", price: 1299, compareAtPrice: 1999, stock: 30, colors: ["Black", "Silver"], shortDescription: "15W fast wireless charging with auto-clamp." },
  { name: "Rechargeable Cycle Headlight", slug: "rechargeable-cycle-headlight", category: "cycle-gear", vehicleType: "cycle", price: 549, compareAtPrice: 899, stock: 50, featured: true, shortDescription: "800-lumen USB-C rechargeable front light." },
  { name: "Cycle Digital Speedometer", slug: "cycle-digital-speedometer", category: "cycle-gear", vehicleType: "cycle", price: 699, stock: 20, shortDescription: "Wireless speed, distance and ride-time computer." },
  { name: "Portable Tyre Inflator", slug: "portable-tyre-inflator", category: "riding-essentials", vehicleType: "universal", price: 1899, compareAtPrice: 2999, stock: 18, featured: true, shortDescription: "Cordless digital air pump for bike, car and cycle tyres." },
];

async function main() {
  await connectDB(env.mongoUri);
  const force = process.argv.includes("--force");

  if (!force && (await Product.estimatedDocumentCount()) > 0) {
    console.log("Products already exist — nothing to do (use --force to replace them).");
  } else {
    if (force) await Promise.all([Product.deleteMany({}), Category.deleteMany({})]);
    const saved = await Category.insertMany(categories);
    const bySlug = Object.fromEntries(saved.map((category) => [category.slug, category._id]));
    await Product.insertMany(products.map((product) => ({ ...product, category: bySlug[product.category] })));
    console.log(`Seeded ${saved.length} categories and ${products.length} products.`);
  }
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
