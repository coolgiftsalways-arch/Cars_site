// Policy, help and contact pages. Shipping and payment numbers come from the
// store settings, so these pages always match what checkout charges.
import { Link } from "react-router-dom";
import useStoreConfig from "../hooks/useStoreConfig";
import useContact from "../hooks/useContact";
import usePageMeta from "../hooks/usePageMeta";
import { BUSINESS } from "../data/business";
import { rupees } from "../utils/format";
import "../Style/Legal.css";

const POLICY_LINKS = [
  ["/shipping-policy", "Shipping Policy"],
  ["/returns-refunds", "Returns & Refunds"],
  ["/cancellation-policy", "Cancellation Policy"],
  ["/privacy-policy", "Privacy Policy"],
  ["/terms", "Terms & Conditions"],
  ["/faqs", "FAQs"],
  ["/contact", "Contact Us"],
];

const dayRange = (window) => {
  if (!window) return "a few";
  return window.minDays === window.maxDays ? `${window.minDays}` : `${window.minDays}–${window.maxDays}`;
};

function shippingFeeText(shipping) {
  if (!shipping) return "";
  if (!shipping.fee) return "Shipping is free on every order.";
  if (shipping.freeAbove > 0) {
    return `Shipping is ${rupees(shipping.fee)} per order, and free on orders of ${rupees(shipping.freeAbove)} or more.`;
  }
  return `Shipping is ${rupees(shipping.fee)} per order.`;
}

function LegalPage({ title, description, children }) {
  usePageMeta(title, description);
  const businessLines = [
    BUSINESS.legalName && `Operated by ${BUSINESS.legalName}`,
    BUSINESS.address,
    BUSINESS.gstin && `GSTIN ${BUSINESS.gstin}`,
  ].filter(Boolean);

  return (
    <main className="legal-page">
      <div className="legal-inner">
        <span className="legal-kicker">{BUSINESS.brand}</span>
        <h1 className="legal-title">{title}</h1>
        <p className="legal-updated">Last updated {BUSINESS.updated}</p>

        {children}

        {businessLines.length > 0 && <p className="legal-business">{businessLines.join(" · ")}</p>}

        <nav className="legal-links" aria-label="Policies and help">
          {POLICY_LINKS.filter(([to]) => to !== window.location.pathname).map(([to, label]) => (
            <Link key={to} to={to}>
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}

function Section({ heading, children }) {
  return (
    <section className="legal-section">
      <h2>{heading}</h2>
      {children}
    </section>
  );
}

function ContactLines() {
  const contact = useContact();
  return (
    <ul className="legal-list">
      <li>
        WhatsApp: <a href={`https://wa.me/${contact.whatsapp}`}>{contact.whatsappText}</a>
      </li>
      <li>
        Email: <a href={`mailto:${contact.email}`}>{contact.email}</a>
      </li>
      {BUSINESS.address && <li>Address: {BUSINESS.address}</li>}
    </ul>
  );
}

export function PrivacyPolicy() {
  const contact = useContact();
  return (
    <LegalPage
      title="Privacy Policy"
      description={`How ${BUSINESS.brand} collects, uses and protects your personal information.`}
    >
      <Section heading="What we collect">
        <p>
          When you place an order or contact us we collect your name, mobile number, email address, delivery address and
          the items you order. When you browse, the site stores technical information such as your browser type and the
          pages you visit, and cookies that help us measure our advertising. If you join our offers list at the bottom of
          the site, we collect the email address you enter.
        </p>
        <p>We do not store your card or UPI details. Online payments are handled by our payment partner, Razorpay.</p>
      </Section>

      <Section heading="How we use it">
        <ul className="legal-list">
          <li>To take, pack, ship and track your order, and to send order updates on WhatsApp, SMS or email.</li>
          <li>To answer questions and handle returns, refunds and warranty claims.</li>
          <li>
            To send offers and new arrivals, only if you joined our offers list. Reply to any of these emails or contact
            us and we will remove you.
          </li>
          <li>To prevent fraud and misuse.</li>
          <li>To understand which products and ads work, and to improve the store.</li>
        </ul>
      </Section>

      <Section heading="Advertising and Meta">
        <p>
          We use the Meta Pixel and the Meta Conversions API to measure our ads on Facebook and Instagram. When you place
          an order we tell Meta about the purchase, including the order value. Your contact details are sent only in
          hashed form (scrambled, one-way), so Meta does not receive them in readable form. When you join our offers list
          we tell Meta that someone signed up, without your email address.
        </p>
        <p>You can turn off cookies in your browser settings, and manage ad preferences in your Facebook or Instagram account.</p>
      </Section>

      <Section heading="Who we share it with">
        <p>
          Only with the partners we need to run the store: courier companies (such as Shipway or Shiprocket) to deliver
          your order, Razorpay for online payments, our email and messaging providers, and Meta for ad measurement. We do
          not sell your personal information.
        </p>
      </Section>

      <Section heading="How long we keep it">
        <p>
          We keep order records for as long as accounting, tax and warranty rules require. You can ask us to delete your
          other personal information at any time.
        </p>
      </Section>

      <Section heading="Your rights">
        <p>
          You can ask to see, correct or delete your personal information by emailing{" "}
          <a href={`mailto:${contact.email}`}>{contact.email}</a>. We will reply within a reasonable time.
        </p>
      </Section>

      {BUSINESS.grievanceOfficer && (
        <Section heading="Grievance Officer">
          <p>
            {BUSINESS.grievanceOfficer}
            {BUSINESS.grievanceEmail && (
              <>
                , <a href={`mailto:${BUSINESS.grievanceEmail}`}>{BUSINESS.grievanceEmail}</a>
              </>
            )}
          </p>
        </Section>
      )}

      <Section heading="Changes">
        <p>If we change this policy we will update this page and the date at the top.</p>
      </Section>
    </LegalPage>
  );
}

export function Terms() {
  const config = useStoreConfig();
  const codOn = config?.payment?.cod?.enabled;
  const upiOn = config?.payment?.upi?.enabled;
  const court = BUSINESS.jurisdiction ? `the courts of ${BUSINESS.jurisdiction}` : "the courts in India";

  return (
    <LegalPage
      title="Terms & Conditions"
      description={`The terms that apply when you use the ${BUSINESS.brand} website and buy from us.`}
    >
      <Section heading="About these terms">
        <p>
          By using {BUSINESS.website} and placing an order, you agree to these terms. If you do not agree, please do not
          use the site.
        </p>
      </Section>

      <Section heading="Products and prices">
        <p>
          Prices are in Indian rupees (₹) and are confirmed at checkout before you pay. Product photos are for illustration,
          and colours may look slightly different on your screen.
        </p>
      </Section>

      <Section heading="Orders and payment">
        <ul className="legal-list">
          {upiOn && <li>Online payment by UPI or card through Razorpay. Your order is confirmed once payment is received.</li>}
          {codOn && <li>Cash on Delivery, where available for your pincode. Some Cash on Delivery orders may ask for an advance payment online.</li>}
          <li>
            We may cancel an order if the price or stock was shown wrongly, or if we cannot deliver to your address. Any
            payment you made will be refunded.
          </li>
        </ul>
      </Section>

      <Section heading="Offers and coupons">
        <p>
          Discounts, coupons and offers follow the terms shown with them. Unless stated, they cannot be combined, and they
          can change or end at any time.
        </p>
      </Section>

      <Section heading="Delivery, returns and refunds">
        <p>
          Delivery is covered in our <Link to="/shipping-policy">Shipping Policy</Link>. Returns, replacements and refunds are
          covered in <Link to="/returns-refunds">Returns & Refunds</Link>.
        </p>
      </Section>

      <Section heading="Warranty">
        <p>
          Eligible products carry a {BUSINESS.warrantyMonths}-month warranty against manufacturing defects, counted from the
          date of delivery. The warranty does not cover physical or water damage, normal wear, misuse, or repairs by anyone
          other than us.
        </p>
      </Section>

      <Section heading="Your responsibilities">
        <p>
          Please give accurate contact and delivery details, and use each product as described in its instructions and on
          its packaging.
        </p>
      </Section>

      <Section heading="Limits of liability">
        <p>
          To the extent the law allows, our liability for any product is limited to the price you paid for it. Nothing in
          these terms limits rights you have under consumer protection law.
        </p>
      </Section>

      <Section heading="Governing law">
        <p>These terms are governed by the laws of India. Disputes are subject to {court}.</p>
      </Section>

      <Section heading="Contact">
        <ContactLines />
      </Section>
    </LegalPage>
  );
}

export function ShippingPolicy() {
  const config = useStoreConfig();
  const upi = config?.payment?.upi?.delivery;
  const cod = config?.payment?.cod?.delivery;
  const codOn = config?.payment?.cod?.enabled;

  return (
    <LegalPage
      title="Shipping Policy"
      description={`Delivery times, shipping charges and courier tracking for orders from ${BUSINESS.brand}.`}
    >
      <Section heading="Where we deliver">
        <p>
          We deliver across India to serviceable pincodes. We check your pincode at checkout, and if we cannot deliver to
          it we will tell you before you pay.
        </p>
      </Section>

      <Section heading="Delivery time">
        <ul className="legal-list">
          <li>Online payment (UPI / card): usually {dayRange(upi)} days after you place the order.</li>
          {codOn && <li>Cash on Delivery: usually {dayRange(cod)} days after you place the order.</li>}
        </ul>
        <p>These are estimates. Delays can happen because of weather, public holidays, festival periods or courier issues.</p>
      </Section>

      <Section heading="Shipping charges">
        <p>{shippingFeeText(config?.shipping) || "Shipping charges are shown at checkout before you pay."}</p>
      </Section>

      <Section heading="Tracking your order">
        <p>
          When your order ships, we send the courier tracking details by WhatsApp or email. You can also check the status
          on the <Link to="/track-order">Track Order</Link> page with your order number.
        </p>
      </Section>

      <Section heading="Damaged or missing items">
        <p>
          If a parcel arrives damaged or incomplete, see <Link to="/returns-refunds">Returns & Refunds</Link> and report it
          within {BUSINESS.damageReportDays} days of delivery, with photos or an unboxing video.
        </p>
      </Section>

      <Section heading="Contact">
        <ContactLines />
      </Section>
    </LegalPage>
  );
}

export function ReturnsRefunds() {
  return (
    <LegalPage
      title="Returns & Refunds"
      description={`How returns, replacements and refunds work at ${BUSINESS.brand}.`}
    >
      <Section heading="Return window">
        <p>
          You can return an item within {BUSINESS.returnDays} days of delivery. The item must be unused and undamaged, with
          all its parts, its original packaging and your order number.
        </p>
      </Section>

      <Section heading="What cannot be returned">
        <p>
          Items that show signs of use, physical or water damage caused after delivery, or missing parts, cannot be
          returned.
        </p>
      </Section>

      <Section heading="Damaged, defective or wrong item">
        <p>
          Report it within {BUSINESS.damageReportDays} days of delivery on WhatsApp or email. Include your order number and
          clear photos or an unboxing video. After we check it, we will replace the item or refund you, and we arrange the
          return shipping.
        </p>
      </Section>

      <Section heading="Other returns">
        <p>
          For returns that are not caused by a fault or a mistake on our side, the return shipping cost is paid by you.
          Contact us first so we can confirm the return.
        </p>
      </Section>

      <Section heading="Refunds">
        <p>
          We refund within {BUSINESS.refundDays} working days after the returned item is received and checked. Online
          payments go back to the original UPI or card. For Cash on Delivery orders we will ask for your UPI or bank details.
          Your bank may take extra time to show the money.
        </p>
      </Section>

      <Section heading="Cancelling an order">
        <p>
          Before the order is dispatched, message us on WhatsApp with your order number and we will cancel it and refund any
          payment. Once an order has shipped it cannot be cancelled, but you can refuse delivery or return the item under
          the terms above. See our <Link to="/cancellation-policy">Cancellation Policy</Link> for details.
        </p>
      </Section>

      <Section heading="Warranty claims">
        <p>
          Warranty claims follow the warranty in our <Link to="/terms">Terms & Conditions</Link>. Contact us with your order
          number to start a claim.
        </p>
      </Section>

      <Section heading="Contact">
        <ContactLines />
      </Section>
    </LegalPage>
  );
}

export function CancellationPolicy() {
  const config = useStoreConfig();
  const windowMinutes = config?.payment?.upi?.windowMinutes;
  const cod = config?.payment?.cod;
  const contact = useContact();

  return (
    <LegalPage
      title="Cancellation Policy"
      description={`How to cancel an order at ${BUSINESS.brand}, and how refunds for cancelled orders work.`}
    >
      <Section heading="Cancelling before dispatch">
        <p>
          You can cancel any order until it is dispatched. Message us on{" "}
          <a href={`https://wa.me/${contact.whatsapp}`}>WhatsApp</a> or email{" "}
          <a href={`mailto:${contact.email}`}>{contact.email}</a> with your order number, and we will confirm the
          cancellation.
        </p>
      </Section>

      <Section heading="Refunds for cancelled orders">
        <ul className="legal-list">
          <li>
            Paid online (UPI or card): the full amount goes back to the same UPI or card within {BUSINESS.refundDays}{" "}
            working days of the cancellation.
          </li>
          {cod?.enabled && (
            <li>
              Cash on Delivery: nothing to refund{cod.advance > 0 ? ", except the advance you paid online, which is refunded the same way" : ""}.
            </li>
          )}
          <li>Your bank may take a few extra days to show the money.</li>
        </ul>
      </Section>

      <Section heading="After dispatch">
        <p>
          Once an order has been dispatched it can no longer be cancelled. You can refuse the delivery, or return the item
          after delivery under our <Link to="/returns-refunds">Returns & Refunds</Link> policy.
        </p>
      </Section>

      <Section heading="Orders we cancel">
        <ul className="legal-list">
          {windowMinutes > 0 && (
            <li>
              If an online payment is not completed within {windowMinutes} minutes, the order is cancelled automatically and
              nothing is charged.
            </li>
          )}
          <li>
            We may cancel an order if an item is out of stock, its price was shown wrongly, or we cannot deliver to your
            pincode. We will tell you, and refund anything you paid in full.
          </li>
        </ul>
      </Section>

      <Section heading="Contact">
        <ContactLines />
      </Section>
    </LegalPage>
  );
}

export function Contact() {
  const contact = useContact();
  return (
    <LegalPage title="Contact Us" description={`Contact ${BUSINESS.brand} on WhatsApp, phone or email for orders, delivery and support.`}>
      <Section heading="Get in touch">
        <p>
          The quickest way to reach us is WhatsApp. Please have your order number ready if your question is about an order.
        </p>
        <p>
          <a className="legal-button" href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noreferrer">
            Chat on WhatsApp
          </a>
        </p>
        <ContactLines />
      </Section>

      {BUSINESS.grievanceOfficer && (
        <Section heading="Grievance Officer">
          <p>
            {BUSINESS.grievanceOfficer}
            {BUSINESS.grievanceEmail && (
              <>
                , <a href={`mailto:${BUSINESS.grievanceEmail}`}>{BUSINESS.grievanceEmail}</a>
              </>
            )}
          </p>
          <p>We acknowledge every complaint within 48 hours and aim to resolve it within one month.</p>
        </Section>
      )}

      <Section heading="Track an order">
        <p>
          Check the status of an order on the <Link to="/track-order">Track Order</Link> page.
        </p>
      </Section>
    </LegalPage>
  );
}

export function Faqs() {
  const contact = useContact();
  const config = useStoreConfig();
  const upi = config?.payment?.upi;
  const cod = config?.payment?.cod;
  const upiDays = upi?.delivery ? dayRange(upi.delivery) : null;

  const items = [
    {
      q: "How do I track my order?",
      a: (
        <>
          Enter your order number on the <Link to="/track-order">Track Order</Link> page. You will also get updates on
          WhatsApp or email once it ships.
        </>
      ),
    },
    {
      q: "Which payment methods do you accept?",
      a: (
        <>
          {upi?.enabled && "UPI and card payments through Razorpay. "}
          {cod?.enabled && "Cash on Delivery is available for most pincodes."}
          {!upi?.enabled && !cod?.enabled && "Please see the checkout page for the payment options available to you."}
        </>
      ),
    },
    ...(upi?.enabled && upi.discountPercent > 0
      ? [
          {
            q: "Is there a discount for paying online?",
            a: `Yes. Pay by UPI at checkout and get ${upi.discountPercent}% off. The discounted price is shown before you pay.`,
          },
        ]
      : []),
    {
      q: "How long does delivery take?",
      a: upiDays
        ? `Online orders usually arrive in ${upiDays} days${cod?.enabled && cod.delivery ? `, and Cash on Delivery orders in ${dayRange(cod.delivery)} days` : ""}. See the Shipping Policy for details.`
        : "See the Shipping Policy for delivery times and charges.",
    },
    {
      q: "What is your return policy?",
      a: (
        <>
          You can return most items within {BUSINESS.returnDays} days of delivery. See <Link to="/returns-refunds">Returns &amp; Refunds</Link>{" "}
          for the full policy.
        </>
      ),
    },
    {
      q: "Do the products come with a warranty?",
      a: `Eligible products have a ${BUSINESS.warrantyMonths}-month warranty against manufacturing defects. See our Terms & Conditions for what it covers.`,
    },
    {
      q: "Can I cancel my order?",
      a: (
        <>
          Yes, before it has been dispatched. Message us on WhatsApp with your order number. See the{" "}
          <Link to="/cancellation-policy">Cancellation Policy</Link>.
        </>
      ),
    },
    {
      q: "How do I reach you?",
      a: (
        <>
          WhatsApp <a href={`https://wa.me/${contact.whatsapp}`}>{contact.whatsappText}</a> or email{" "}
          <a href={`mailto:${contact.email}`}>{contact.email}</a>.
        </>
      ),
    },
  ];

  return (
    <LegalPage title="FAQs" description={`Answers about orders, payment, delivery, returns and warranty at ${BUSINESS.brand}.`}>
      {items.map((item) => (
        <Section key={item.q} heading={item.q}>
          <p>{item.a}</p>
        </Section>
      ))}
    </LegalPage>
  );
}
