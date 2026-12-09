import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";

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

import AdminApp from "./Admin/AdminApp";

import "./index.css";

// ==========================================
// SCROLL TO TOP ON PAGE CHANGE
// ==========================================

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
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
  }, [pathname, hash]);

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

        <Route path="/admin/*" element={<AdminApp />} />

        {/* CUSTOMER WEBSITE */}

        <Route path="/*" element={<Storefront />} />
      </Routes>
    </>
  );
}
