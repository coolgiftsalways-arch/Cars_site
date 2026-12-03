import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./Pages/Home";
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

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Storefront() {
  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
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
      </main>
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
