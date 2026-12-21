// The payment method a shopper picked on a product page ("upi" or "cod").
// Checkout starts with it selected. Kept for this visit only.
const KEY = "ag_pay_choice";

export function getPayChoice() {
  try {
    const value = sessionStorage.getItem(KEY);
    return value === "upi" || value === "cod" ? value : "";
  } catch {
    return "";
  }
}

export function setPayChoice(method) {
  try {
    sessionStorage.setItem(KEY, method);
  } catch {
    /* private mode */
  }
}
