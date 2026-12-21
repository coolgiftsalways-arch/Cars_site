import { Link } from "react-router-dom";
import "../Style/Footer.css";
import "../Style/Legal.css";
import { BUSINESS } from "../data/business";

/* INLINE SVG ICONS */

const InstagramIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect
      x="3"
      y="3"
      width="18"
      height="18"
      rx="5"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
    <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" />
  </svg>
);

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M20 11.7a8 8 0 0 1-11.8 7L4 20l1.3-4A8 8 0 1 1 20 11.7Z"
      stroke="currentColor"
      strokeWidth="1.8"
    />
    <path
      d="M9 8.5c.2-.4.4-.4.7-.4h.4c.2 0 .3.1.4.4l.7 1.6c.1.2.1.4-.1.6l-.5.6c-.2.2-.1.4 0 .6.6 1 1.4 1.8 2.5 2.3.2.1.4.1.5-.1l.7-.8c.2-.2.4-.2.6-.1l1.5.7c.3.1.4.3.4.5 0 .3-.2 1-.7 1.3-.5.4-1.2.6-1.9.5-1.1-.2-2.5-.8-3.8-2-1.4-1.3-2.2-2.8-2.4-3.9-.2-.9.2-1.5.5-1.8Z"
      fill="currentColor"
    />
  </svg>
);

const GaugeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4.5 18a9 9 0 1 1 15 0"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="m12 13 4-5"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="13" r="1.5" fill="currentColor" />
  </svg>
);

function Footer() {
  return (
    <footer className="ag-footer">
      <div className="ag-footer-top-line" />

      <div className="ag-footer-container">
        {/* BRAND */}

        <div className="ag-footer-brand">
          <Link to="/" className="ag-footer-logo">
            <GaugeIcon />

            <span>
              AUTO<span className="ag-logo-highlight">GADGETE</span>
            </span>
          </Link>

          <p className="ag-footer-description">
            Discover innovative gadgets and everyday essentials. Explore smart
            products designed to make life easier, smarter and more convenient.
          </p>

          {/* SOCIAL LINKS */}

          <div className="ag-footer-socials">
            <a
              href="https://www.instagram.com/_autogadgetshop_?evlk=MW13aDAya3lma3R5aQ=="
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
            >
              <InstagramIcon />
            </a>

            <a
              href="https://wa.me/917738083263"
              target="_blank"
              rel="noreferrer"
              aria-label="WhatsApp"
            >
              <WhatsAppIcon />
            </a>
          </div>

          {/* CONTACT DETAILS */}

          <div className="ag-footer-contact">
            <p>
              <WhatsAppIcon />

              <a
                href="https://wa.me/917738083263"
                target="_blank"
                rel="noreferrer"
              >
                +91 77380 83263
              </a>
            </p>

            <p>
              <a href="mailto:info@autogadgetsshop.in">
                info@autogadgetsshop.in
              </a>
            </p>
          </div>
        </div>

        {/* EXPLORE STORE */}

        <div className="ag-footer-column">
          <h3>EXPLORE STORE</h3>

          <span className="ag-footer-heading-line" />

          <Link to="/bikes">Bike Accessories</Link>

          <Link to="/cars">Car Accessories</Link>

          <Link to="/cycles">Cycle Accessories</Link>

          <Link to="/shop?sort=newest">New Arrivals</Link>

          <Link to="/shop?sort=popular">Best Sellers</Link>
        </div>

        {/* HELP & SUPPORT */}

        <div className="ag-footer-column">
          <h3>HELP & SUPPORT</h3>

          <span className="ag-footer-heading-line" />

          <Link to="/track-order">Track Your Order</Link>

          <Link to="/returns-refunds">Returns & Refunds</Link>

          <Link to="/shipping-policy">Shipping Information</Link>

          <Link to="/faqs">FAQs</Link>

          <Link to="/contact">Contact Us</Link>
        </div>

        {/* COMPANY */}

        <div className="ag-footer-column">
          <h3>COMPANY</h3>

          <span className="ag-footer-heading-line" />

          <Link to="/about">About Us</Link>

          <Link to="/about">Our Story</Link>

          <Link to="/privacy-policy">Privacy Policy</Link>

          <Link to="/terms">Terms & Conditions</Link>
        </div>
      </div>

      {/* CUSTOMER BENEFITS */}

      <div className="ag-footer-promises">
        <div>
          <span>✓</span>
          <p>GENUINE PRODUCTS</p>
        </div>

        <div>
          <span>✓</span>
          <p>FAST DELIVERY</p>
        </div>

        <div>
          <span>✓</span>
          <p>{BUSINESS.returnDays} DAYS EASY RETURN</p>
        </div>

        <div>
          <span>✓</span>
          <p>{BUSINESS.warrantyMonths} MONTHS WARRANTY</p>
        </div>
      </div>

      <div className="ag-footer-legal">
        <p>© {new Date().getFullYear()} {BUSINESS.brand}. All rights reserved.</p>
        {BUSINESS.legalName && <p>{BUSINESS.legalName}</p>}
      </div>
    </footer>
  );
}

export default Footer;
