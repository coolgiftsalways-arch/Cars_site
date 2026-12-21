import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import WhatsAppButton from "./components/WhatsAppButton";

// Main pages
import Hero from "./Pages/Hero";
import Home from "./Pages/Home";
import Bikes from "./Pages/Bikes";
import Cars from "./Pages/Cars";
import Cycles from "./Pages/Cycles";
import About from "./Pages/About";

// Shop flow
import Shop from "./Pages/Shop/Shop";
import ProductDetails from "./Pages/Shop/ProductDetails";
import Cart from "./Pages/Shop/Cart";
import Checkout from "./Pages/Shop/Checkout";
import Payment from "./Pages/Shop/Payment";
import OrderResult from "./Pages/Shop/OrderResult";
import TrackOrder from "./Pages/TrackOrder";
import NotFound from "./Pages/Shop/NotFound";

// Policy, help and contact pages
import { CancellationPolicy, Contact, Faqs, PrivacyPolicy, ReturnsRefunds, ShippingPolicy, Terms } from "./Pages/Legal";
import { setPageMeta } from "./hooks/usePageMeta";

// The admin panel loads only when someone opens /admin, so shoppers don't download it.
const AdminApp = lazy(() => import("./Admin/AdminApp"));

import "./index.css";

// ==========================================
// SCROLL TO TOP ON PAGE CHANGE
// ==========================================

// The old footer linked to "/#privacy", "/#terms"… Visitors with those links
// (bookmarks, old shares) land on the real page instead.
const LEGACY_FOOTER_LINKS = {
  "#privacy": "/privacy-policy",
  "#terms": "/terms",
  "#returns": "/returns-refunds",
  "#shipping": "/shipping-policy",
  "#faqs": "/faqs",
  "#contact": "/contact",
};

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (pathname === "/" && LEGACY_FOOTER_LINKS[hash]) {
      navigate(LEGACY_FOOTER_LINKS[hash], { replace: true });
      return;
    }
    setPageMeta(); // default title and description; each page sets its own after this
    const target = hash ? document.getElementById(hash.slice(1)) : null;

    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: "instant",
      });
    }
  }, [pathname, hash, navigate]);

  return null;
}

// ==========================================
// CUSTOMER STOREFRONT
// ==========================================

function Storefront() {
  return (
    <>
      <Navbar />

      <div className="ag-site">
        <Routes>
          {/* HOME */}

          <Route
            path="/"
            element={
              <>
                <Hero />
                <Home />
              </>
            }
          />

          {/* MAIN NAVIGATION */}

          <Route path="/bikes" element={<Bikes />} />

          <Route path="/shop" element={<Shop />} />

          <Route path="/about" element={<About />} />

          {/* POLICIES & HELP */}

          <Route path="/contact" element={<Contact />} />

          <Route path="/faqs" element={<Faqs />} />

          <Route path="/privacy-policy" element={<PrivacyPolicy />} />

          <Route path="/terms" element={<Terms />} />

          <Route path="/shipping-policy" element={<ShippingPolicy />} />

          <Route path="/returns-refunds" element={<ReturnsRefunds />} />

          <Route path="/cancellation-policy" element={<CancellationPolicy />} />

          {/* LEGACY VEHICLE ROUTES */}

          <Route path="/cars" element={<Cars />} />

          <Route path="/cycles" element={<Cycles />} />

          {/* PRODUCT DETAILS */}

          <Route path="/product/:slug" element={<ProductDetails />} />

          {/* CART & CHECKOUT */}

          <Route path="/cart" element={<Cart />} />

          <Route path="/checkout" element={<Checkout />} />

          {/* PAYMENT */}

          <Route path="/pay/:orderId" element={<Payment />} />

          <Route path="/order-success" element={<OrderResult success />} />

          <Route path="/order-failed" element={<OrderResult />} />

          {/* ORDER TRACKING */}

          <Route path="/track-order" element={<TrackOrder />} />

          {/* 404 */}

          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>

      <Footer />

      <WhatsAppButton />
    </>
  );
}

// ==========================================
// MAIN APP
// ==========================================

export default function App() {
  return (
    <>
      <ScrollToTop />

      <Routes>
        {/* ADMIN */}

        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<div style={{ minHeight: "100vh", background: "#0b0d0a" }} />}>
              <AdminApp />
            </Suspense>
          }
        />

        {/* CUSTOMER WEBSITE */}

        <Route path="/*" element={<Storefront />} />
      </Routes>
    </>
  );
}
