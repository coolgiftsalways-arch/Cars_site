import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

// Designed pages
import Hero from "./Pages/Hero";
import Home from "./Pages/Home";
import Bikes from "./Pages/Bikes";
import Cars from "./Pages/Cars";
import Cycles from "./Pages/Cycles";

// Shop flow (connected to the backend)
import Shop from "./Pages/Shop/Shop";
import ProductDetails from "./Pages/Shop/ProductDetails";
import Cart from "./Pages/Shop/Cart";
import Checkout from "./Pages/Shop/Checkout";
import Payment from "./Pages/Shop/Payment";
import OrderResult from "./Pages/Shop/OrderResult";
import TrackOrder from "./Pages/Shop/TrackOrder";
import Account from "./Pages/Shop/Account";
import NotFound from "./Pages/Shop/NotFound";

import AdminApp from "./Admin/AdminApp";

// Scroll to the top on page change, or to #section when the link has one.
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const target = hash && document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

function Storefront() {
  return (
    <>
      <Navbar />
      <div className="ag-site">
        <Routes>
          <Route
            path="/"
            element={
              <>
                <Hero />
                <Home />
              </>
            }
          />
          <Route path="/bikes" element={<Bikes />} />
          <Route path="/cars" element={<Cars />} />
          <Route path="/cycles" element={<Cycles />} />

          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:slug" element={<ProductDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/pay/:orderId" element={<Payment />} />
          <Route path="/order-success" element={<OrderResult success />} />
          <Route path="/order-failed" element={<OrderResult />} />
          <Route path="/track-order" element={<TrackOrder />} />
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/admin/*" element={<AdminApp />} />
        <Route path="/*" element={<Storefront />} />
      </Routes>
    </>
  );
}
