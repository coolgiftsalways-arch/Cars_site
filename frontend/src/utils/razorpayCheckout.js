// Razorpay's payment window (Standard Checkout), opened on our own pay page.
// The customer's name, mobile and email are passed in and hidden, so Razorpay
// goes straight to the payment options, with UPI apps (Google Pay, PhonePe,
// Paytm…) first. On a computer Razorpay shows a UPI QR code to scan.
const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

let loading = null;

// Loads Razorpay's script once. Call it early (e.g. on the checkout page) so the
// window opens without a wait.
export function loadRazorpay() {
  if (typeof window === "undefined") return Promise.reject(new Error("No browser"));
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  loading ||= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.async = true;
    script.onload = () =>
      window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Razorpay did not load."));
    script.onerror = () => {
      loading = null; // try again next time
      script.remove();
      reject(new Error("Couldn't load the payment window. Check your internet and try again."));
    };
    document.head.appendChild(script);
  });
  return loading;
}

const OTHER_METHODS = ["card", "netbanking", "wallet", "emi", "cardless_emi", "paylater"];

// checkout: what the server sent (key, orderId, amount, prefill…).
// onPaid({ razorpay_order_id, razorpay_payment_id, razorpay_signature }), onClose().
export async function openRazorpay(checkout, { onPaid, onClose, secondsLeft, image } = {}) {
  const Razorpay = await loadRazorpay();
  const prefill = checkout.prefill || {};
  const hasContact = Boolean(prefill.contact);
  const hasEmail = Boolean(prefill.email);

  const options = {
    key: checkout.key,
    order_id: checkout.orderId,
    amount: checkout.amount,
    currency: checkout.currency || "INR",
    name: checkout.name,
    description: checkout.description,
    image,
    prefill: { name: prefill.name, email: prefill.email, contact: prefill.contact, method: "upi" },
    // Already asked at checkout: don't ask again.
    readonly: { contact: hasContact, email: hasEmail, name: Boolean(prefill.name) },
    hidden: { contact: hasContact, email: hasEmail },
    remember_customer: false,
    theme: { color: "#b7f34a", backdrop_color: "rgba(5, 5, 5, 0.85)" },
    retry: { enabled: true },
    config: {
      display: {
        blocks: {
          upi: {
            name: "Pay with UPI (Google Pay, PhonePe, Paytm)",
            instruments: [{ method: "upi" }],
          },
        },
        sequence: ["block.upi"],
        preferences: { show_default_blocks: !checkout.upiOnly },
        ...(checkout.upiOnly ? { hide: OTHER_METHODS.map((method) => ({ method })) } : {}),
      },
    },
    modal: {
      ondismiss: () => onClose?.(),
      escape: false,
      backdropclose: false,
    },
    handler: (response) => onPaid?.(response),
    notes: { description: checkout.description },
  };
  // Close the window when our payment time runs out.
  if (secondsLeft > 60) options.timeout = Math.floor(secondsLeft);

  const instance = new Razorpay(options);
  instance.open();
  return instance;
}
