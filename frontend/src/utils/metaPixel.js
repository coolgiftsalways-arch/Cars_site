// Meta Pixel events (the pixel itself is loaded in index.html).
// Tracking must never break the shop, so every call is wrapped.

export function track(event, params = {}, options) {
  try {
    if (typeof window.fbq !== "function") return;
    if (options) window.fbq("track", event, { currency: "INR", ...params }, options);
    else window.fbq("track", event, { currency: "INR", ...params });
  } catch {
    /* ignore */
  }
}

// Someone joined the offers list (footer signup).
export function trackLead(source = "Newsletter") {
  track("Lead", { content_name: source, value: 0 });
}

const idOf = (product) => String(product?.slug || product?.id || "");

export function trackViewContent(product) {
  if (!product) return;
  track("ViewContent", {
    content_ids: [idOf(product)],
    content_type: "product",
    content_name: product.name,
    value: Number(product.price) || 0,
  });
}

export function trackAddToCart(product, quantity = 1) {
  if (!product) return;
  track("AddToCart", {
    content_ids: [idOf(product)],
    content_type: "product",
    content_name: product.name,
    contents: [{ id: idOf(product), quantity }],
    value: (Number(product.price) || 0) * quantity,
  });
}

export function trackInitiateCheckout(items, total) {
  track("InitiateCheckout", {
    content_ids: items.map((item) => String(item.slug || item.productId)),
    content_type: "product",
    num_items: items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0),
    value: Number(total) || 0,
  });
}

// Sent once per order (not again on refresh).
export function trackPurchase(order) {
  try {
    if (!order?.orderNumber) return;
    const key = `fb_purchase_${order.orderNumber}`;
    if (localStorage.getItem(key)) return;
    const items = order.items || [];
    track(
      "Purchase",
      {
        content_ids: items.map((item) => String(item.slug)),
        content_type: "product",
        contents: items.map((item) => ({ id: String(item.slug), quantity: Number(item.quantity) || 1 })),
        num_items: items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0),
        value: Number(order.total) || 0,
      },
      { eventID: `purchase_${order.orderNumber}` },
    );
    localStorage.setItem(key, "1");
  } catch {
    /* ignore */
  }
}