import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  Link,
} from "react-router-dom";

import { useEffect } from "react";

import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";

import Hero from "./Pages/Hero.jsx";
import Home from "./Pages/Home.jsx";
import Bikes from "./Pages/Bikes.jsx";
import Cars from "./Pages/Cars.jsx";
import Cycles from "./Pages/Cycles.jsx";

import "./index.css";

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  }, [pathname]);

  return null;
}

function NotFound() {
  return (
    <main
      style={{
        minHeight: "75vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: "#080a08",
        color: "#fff",
        textAlign: "center",
        padding: "40px 20px",
      }}
    >
      <h1
        style={{
          fontSize: "clamp(60px, 12vw, 120px)",
          color: "#b7f34a",
        }}
      >
        404
      </h1>

      <h2>PAGE NOT FOUND</h2>

      <p style={{ margin: "15px 0 25px", color: "#999" }}>
        Looks like this road doesn't exist.
      </p>

      <Link
        to="/"
        style={{
          padding: "13px 24px",
          background: "#b7f34a",
          color: "#080a08",
          textDecoration: "none",
          fontWeight: "800",
          fontSize: "12px",
          letterSpacing: "1px",
        }}
      >
        BACK TO HOME
      </Link>
    </main>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />

      <Navbar />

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

        {/* BIKES */}

        <Route path="/bikes" element={<Bikes />} />

        {/* CARS */}

        <Route path="/cars" element={<Cars />} />

        {/* CYCLES */}

        <Route path="/cycles" element={<Cycles />} />

        {/* 404 */}

        <Route path="*" element={<NotFound />} />
      </Routes>

      <Footer />
    </BrowserRouter>
  );
}

export default App;
