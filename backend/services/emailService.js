// Sends email through the SMTP mailbox in backend/.env. If SMTP is not set
// every send is skipped quietly — orders keep working without emails.
import nodemailer from "nodemailer";
import { env, isSmtpConfigured } from "../config/env.js";
import { STATUS_LABELS, advancePaid, amountDue } from "../config/store.js";

let transporter = null;

function getTransporter() {
  if (!transporter) {
    const { host, port, user, pass } = env.smtp;
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port === 587,
      auth: { user, pass },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 30000,
    });
  }
  return transporter;
}

// Never throws: a failed email must not break an order. Returns { ok, skipped?, error? }.
export async function sendMail({ to, subject, html, text, replyTo }) {
  if (!isSmtpConfigured()) return { ok: false, skipped: true, error: "Email is not set up." };
  if (!to) return { ok: false, skipped: true, error: "No recipient address." };

  try {
    const info = await getTransporter().sendMail({
      from: env.smtp.from || { name: env.store.name, address: env.smtp.user },
      to,
      replyTo,
      subject,
      html,
      text,
    });
    return { ok: true, messageId: info.messageId };
  } catch (error) {
    return { ok: false, error: error?.message || String(error) };
  }
}

// ---------- templates ----------

const escape = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const rupees = (amount) => `₹${Number(amount || 0).toLocaleString("en-IN")}`;

function itemsTable(order) {
  const rows = order.items
    .map(
      (item) =>
        `<tr><td style="padding:6px 0">${escape(item.name)}${item.color ? ` (${escape(item.color)})` : ""} × ${item.quantity}</td>` +
        `<td style="padding:6px 0;text-align:right">${rupees(item.price * item.quantity)}</td></tr>`,
    )
    .join("");

  const extra = [
    order.coupon?.discount > 0 ? [`Coupon ${escape(order.coupon.code)}`, `− ${rupees(order.coupon.discount)}`] : null,
    order.discount > 0
      ? [order.payment.method === "upi" ? `UPI discount (${order.payment.discountPercent}%)` : "Discount", `− ${rupees(order.discount)}`]
      : null,
    ["Shipping", order.shippingFee ? rupees(order.shippingFee) : "Free"],
    ["Total", rupees(order.total)],
    advancePaid(order) ? ["Paid online", rupees(advancePaid(order))] : null,
    order.payment.method === "cod" && order.payment.status !== "paid" ? ["Pay on delivery", rupees(amountDue(order))] : null,
  ]
    .filter(Boolean)
    .map(([label, value]) => `<tr><td style="padding:4px 0;color:#555">${label}</td><td style="padding:4px 0;text-align:right">${value}</td></tr>`)
    .join("");

  return `<table style="width:100%;border-collapse:collapse">${rows}<tr><td colspan="2"><hr></td></tr>${extra}</table>`;
}

const HEADLINES = {
  confirmation: (o) => `Thanks for your order, ${o.customer.firstName}!`,
  shipped: () => "Your order is on its way",
  out_for_delivery: () => "Your order is out for delivery",
  delivered: () => "Your order has been delivered",
  cancelled: () => "Your order has been cancelled",
};

export function customerOrderEmail(order, type) {
  const headline = (HEADLINES[type] || (() => "Order update"))(order);
  const site = order.links?.site || env.clientUrl;
  const trackUrl = `${site}/track-order?order=${encodeURIComponent(order.orderNumber)}`;
  const tracking = order.shipping?.awb
    ? `<p>Courier: ${escape(order.shipping.courier)} · Tracking number <b>${escape(order.shipping.awb)}</b></p>`
    : "";

  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#111">
<h2>${escape(headline)}</h2>
<p>Order <b>${escape(order.orderNumber)}</b> — ${escape(STATUS_LABELS[order.status] || order.status)}</p>
${tracking}
${itemsTable(order)}
<p><a href="${escape(trackUrl)}">Track your order</a></p>
<p style="color:#777;font-size:12px">${escape(env.store.name)}${env.store.supportPhone ? ` · ${escape(env.store.supportPhone)}` : ""}</p>
</div>`;

  const text = `${headline}\nOrder ${order.orderNumber} — ${STATUS_LABELS[order.status] || order.status}\nTotal ${rupees(order.total)}\nTrack: ${trackUrl}`;

  return { subject: `${env.store.name} order ${order.orderNumber} — ${headline}`, html, text };
}

export function newOrderAlert(order) {
  const method = order.payment.method === "upi" ? "Paid online" : advancePaid(order) ? `COD (${rupees(advancePaid(order))} advance paid)` : "COD";
  const a = order.shippingAddress;
  const html = `<div style="font-family:Arial,sans-serif">
<h2>New order ${escape(order.orderNumber)} — ${rupees(order.total)} (${escape(method)})</h2>
<p>${escape(order.customer.firstName)} ${escape(order.customer.lastName)} · ${escape(order.customer.phone)} · ${escape(order.customer.email)}</p>
<p>${escape(a.line1)} ${escape(a.line2)}, ${escape(a.city)}, ${escape(a.state)} ${escape(a.pincode)}</p>
${itemsTable(order)}</div>`;
  return { subject: `New order ${order.orderNumber} — ${rupees(order.total)}`, html, text: `New order ${order.orderNumber}` };
}
