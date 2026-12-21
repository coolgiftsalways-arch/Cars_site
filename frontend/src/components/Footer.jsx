import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BadgeCheck,
  Bike,
  Car,
  CircleHelp,
  CircleX,
  FileText,
  Flame,
  Headphones,
  House,
  Info,
  LayoutGrid,
  Lock,
  Mail,
  Motorbike,
  PackageSearch,
  RotateCcw,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { api } from "../api/client";
import { BUSINESS } from "../data/business";
import useContact from "../hooks/useContact";
import { trackLead } from "../utils/metaPixel";
import { WhatsAppIcon } from "./WhatsAppButton";
import "../Style/Footer.css";
import "../Style/Legal.css";

const INSTAGRAM_URL = "https://www.instagram.com/_autogadgetshop_?evlk=MW13aDAya3lma3R5aQ==";

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
  </svg>
);

const GaugeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4.5 18a9 9 0 1 1 15 0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="m12 13 4-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <circle cx="12" cy="13" r="1.5" fill="currentColor" />
  </svg>
);

const COLUMNS = [
  {
    title: "Quick Links",
    links: [
      ["/", "Home", House],
      ["/shop", "Shop All", ShoppingBag],
      ["/about", "About Us", Info],
      ["/track-order", "Track Your Order", PackageSearch],
    ],
  },
  {
    title: "Shop by Category",
    links: [
      ["/bikes", "Bike Accessories", Motorbike],
      ["/cars", "Car Accessories", Car],
      ["/cycles", "Cycle Accessories", Bike],
      ["/shop?sort=newest", "New Arrivals", Sparkles],
      ["/shop?sort=popular", "Best Sellers", Flame],
      ["/shop", "View All Products", LayoutGrid],
    ],
  },
  {
    title: "Customer Support",
    className: "ag-fcol-support",
    links: [
      ["/contact", "Contact Us", Headphones],
      ["/faqs", "FAQs", CircleHelp],
      ["/shipping-policy", "Shipping Policy", Truck],
      ["/returns-refunds", "Returns & Refunds", RotateCcw],
      ["/cancellation-policy", "Cancellation Policy", CircleX],
      ["/privacy-policy", "Privacy Policy", ShieldCheck],
      ["/terms", "Terms & Conditions", FileText],
    ],
  },
];

const TRUST = [
  [Truck, "Pan India Delivery", "We ship to all of India"],
  [Lock, "Secure Payments", "Paid through Razorpay"],
  [RotateCcw, `${BUSINESS.returnDays}-Day Easy Returns`, "Simple return process"],
  [BadgeCheck, `${BUSINESS.warrantyMonths}-Month Warranty`, "Against manufacturing defects"],
];

// "Get offers & new arrivals first" signup. Emails are listed in Admin → Subscribers.
function Newsletter() {
  const { pathname } = useLocation();
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // hidden field: only bots fill it
  const [state, setState] = useState({ status: "idle", message: "" });

  const submit = async (event) => {
    event.preventDefault();
    if (state.status === "sending") return;
    setState({ status: "sending", message: "" });
    try {
      await api("/newsletter", { method: "POST", body: { email, website, page: pathname } });
      trackLead("Newsletter");
      setState({ status: "done", message: "You're on the list! We'll send you offers and new arrivals." });
      setEmail("");
    } catch (error) {
      setState({ status: "error", message: error.message || "Something went wrong. Please try again." });
    }
  };

  return (
    <section className="ag-fnews" aria-labelledby="ag-fnews-title">
      <div className="ag-fnews-text">
        <span className="ag-fnews-icon">
          <Mail aria-hidden="true" />
        </span>
        <div>
          <h2 id="ag-fnews-title">Get offers &amp; new arrivals first</h2>
          <p>Join our list for early access to deals, new accessories and festive offers.</p>
        </div>
      </div>

      <div className="ag-fnews-form-wrap">
        {state.status === "done" ? (
          <p className="ag-fnews-done" role="status">
            <BadgeCheck aria-hidden="true" /> {state.message}
          </p>
        ) : (
          <form className="ag-fnews-form" onSubmit={submit} noValidate>
            <label className="ag-visually-hidden" htmlFor="ag-fnews-email">
              Email address
            </label>
            <input
              id="ag-fnews-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={254}
            />
            <input
              className="ag-fnews-hp"
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
            <button type="submit" disabled={state.status === "sending"}>
              <span>{state.status === "sending" ? "Joining…" : "Subscribe"}</span>
              <Send aria-hidden="true" />
            </button>
          </form>
        )}
        {state.status === "error" && (
          <p className="ag-fnews-error" role="alert">
            {state.message}
          </p>
        )}
        <p className="ag-fnews-note">
          Only offers and new arrivals, no spam. Ask us any time and we&apos;ll remove you.{" "}
          <Link to="/privacy-policy">Privacy Policy</Link>
        </p>
      </div>
    </section>
  );
}

function Footer() {
  const contact = useContact();
  const whatsappHref = `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(`Hi ${BUSINESS.brand}! I have a question.`)}`;
  const year = new Date().getFullYear();

  return (
    <footer className="ag-footer">
      <div className="ag-footer-top-line" />

      <Newsletter />

      <div className="ag-footer-container">
        <div className="ag-footer-brand">
          <Link to="/" className="ag-footer-logo" aria-label={`${BUSINESS.brand} home`}>
            <GaugeIcon />
            <span>
              AUTO<span className="ag-logo-highlight">GADGETE</span>
            </span>
          </Link>

          <p className="ag-footer-description">
            Accessories for bikes, cars and cycles: lights, styling and everyday essentials for the way you ride,
            drive and explore.
          </p>

          <div className="ag-footer-contact">
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon />
              <span>{contact.whatsappText}</span>
            </a>
            <a href={`mailto:${contact.email}`}>
              <Mail aria-hidden="true" />
              <span>{contact.email}</span>
            </a>
          </div>

          <div className="ag-footer-socials">
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
              <InstagramIcon />
            </a>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
              <WhatsAppIcon />
            </a>
          </div>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} className={`ag-footer-column ${column.className || ""}`} aria-label={column.title}>
            <h3>{column.title}</h3>
            <span className="ag-footer-heading-line" />
            <ul>
              {column.links.map(([to, label, Icon]) => (
                <li key={label}>
                  <Link to={to}>
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div className="ag-footer-side">
          <h3>Why shop with us</h3>
          <span className="ag-footer-heading-line" />
          <ul className="ag-footer-trust">
            {TRUST.map(([Icon, title, text]) => (
              <li key={title}>
                <Icon aria-hidden="true" />
                <div>
                  <strong>{title}</strong>
                  <small>{text}</small>
                </div>
              </li>
            ))}
          </ul>

          <a className="ag-footer-talk" href={whatsappHref} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon />
            <span>
              <small>Questions? Talk to us</small>
              <strong>Chat on WhatsApp</strong>
            </span>
          </a>
        </div>
      </div>

      <div className="ag-footer-legal">
        <p>
          © {year} {BUSINESS.brand}. All rights reserved.
          {BUSINESS.legalName && <span> · {BUSINESS.legalName}</span>}
        </p>
        <div className="ag-footer-pay" aria-label="Secure payments by Razorpay: UPI, Visa, Mastercard and RuPay">
          <span className="ag-footer-pay-label">
            <Lock aria-hidden="true" /> Secure Payments
          </span>
          <span className="ag-pay-badge ag-pay-razorpay">Razorpay</span>
          <span className="ag-pay-badge ag-pay-upi">UPI</span>
          <span className="ag-pay-badge ag-pay-visa">VISA</span>
          <span className="ag-pay-badge ag-pay-mc" title="Mastercard">
            <svg viewBox="0 0 30 18" aria-hidden="true">
              <circle cx="11" cy="9" r="7" fill="#eb001b" />
              <circle cx="19" cy="9" r="7" fill="#f79e1b" fillOpacity="0.9" />
            </svg>
            <span>Mastercard</span>
          </span>
          <span className="ag-pay-badge ag-pay-rupay">RuPay</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
