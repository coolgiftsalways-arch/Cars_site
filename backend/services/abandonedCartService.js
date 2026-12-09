// Marks a shopper's abandoned cart as recovered once their order becomes real.
import AbandonedCart from "../models/AbandonedCart.js";

export async function markCartRecovered(order) {
  const phone = order?.customer?.phone;
  if (!phone) return;
  await AbandonedCart.updateMany(
    { phone, status: { $ne: "recovered" } },
    {
      $set: {
        status: "recovered",
        recoveredAt: order.placedAt || new Date(),
        recoveredOrder: order._id,
        recoveredTotal: order.total || 0,
      },
    },
  );
}
