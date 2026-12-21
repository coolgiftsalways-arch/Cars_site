// UPI and Cash on Delivery prices for one product, from the store settings
// (Admin → Settings). Only for showing on the product page: checkout prices come from the server.
const priceWith = (price, percent) => (percent > 0 ? price - Math.round((price * percent) / 100) : price);

// UPI / COD prices for one item, and what each saves against the MRP.
export function payOptions(product, config) {
  const upi = config?.payment?.upi;
  const cod = config?.payment?.cod;
  const mrp = Math.max(product.compareAtPrice || 0, product.price);
  const { fee = 0, freeAbove = 0 } = config?.shipping || {};
  const shipping = !fee || (freeAbove > 0 && product.price >= freeAbove) ? 0 : fee;
  const option = (settings) => {
    const price = priceWith(product.price, settings?.discountPercent || 0);
    const save = mrp - price;
    return { price, save, savePercent: save > 0 ? Math.round((save / mrp) * 100) : 0 };
  };
  return {
    mrp,
    shipping,
    freeAbove: fee > 0 ? freeAbove : 0,
    upi: upi?.enabled ? { ...option(upi), percent: upi.discountPercent || 0, delivery: upi.delivery } : null,
    cod: cod?.enabled ? { ...option(cod), advance: cod.advance || 0, delivery: cod.delivery } : null,
  };
}
