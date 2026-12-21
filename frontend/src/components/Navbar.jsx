import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { ArrowUpRight, Menu, Search, ShoppingBag, X } from "lucide-react";

import "../Style/Navbar.css";
import { useCart } from "../context/CartContext";

gsap.registerPlugin(ScrollTrigger);

// mobileOnly links show in the phone menu; the desktop bar keeps its four links.
const links = [
  { label: "HOME", href: "/" },
  { label: "BIKES", href: "/bikes", mobileOnly: true },
  { label: "CARS", href: "/cars", mobileOnly: true },
  { label: "CYCLES", href: "/cycles", mobileOnly: true },
  { label: "OUR GADGETS", href: "/shop" },
  { label: "ABOUT", href: "/about" },
  { label: "TRACK ORDER", href: "/track-order" },
];

// While paying, the "Shop collection" button only pulls people away from checkout.
const CHECKOUT_PATHS = /^\/(cart|checkout|pay\/)/;

// ACTIVE NAVIGATION
function activeFor(location) {
  const path = location.pathname;

  const page = {
    "/": "HOME",
    "/bikes": "BIKES",
    "/cars": "CARS",
    "/cycles": "CYCLES",
    "/shop": "OUR GADGETS",
    "/about": "ABOUT",
    "/track-order": "TRACK ORDER",
  }[path];

  if (page) return page;

  return "";
}

export default function Navbar() {
  const navRef = useRef(null);

  const location = useLocation();

  // The phone menu stays open only on the page where it was opened, so any
  // navigation (links, back button) closes it.
  const routeKey = location.pathname + location.search;
  const [menuOpenOn, setMenuOpenOn] = useState(null);
  const menuOpen = menuOpenOn === routeKey;
  const navigate = useNavigate();

  const { count } = useCart();

  const activeLink = activeFor(location);

  // GSAP NAVBAR ANIMATION
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".ag-navbar-inner",
        {
          y: -34,
          opacity: 0,
          filter: "blur(8px)",
        },
        {
          y: 0,
          opacity: 1,
          filter: "blur(0px)",
          duration: 1,
          ease: "power4.out",
          delay: 0.15,
        },
      );

      ScrollTrigger.create({
        start: 55,
        end: 999999,

        onUpdate: (self) => {
          navRef.current?.classList.toggle("is-scrolled", self.scroll() > 55);
        },

        onRefresh: (self) => {
          navRef.current?.classList.toggle("is-scrolled", self.scroll() > 55);
        },
      });
    }, navRef);

    return () => ctx.revert();
  }, []);

  // CLOSE MENU
  const closeMenu = () => {
    setMenuOpenOn(null);
  };

  // The logo on the home page itself scrolls back to the top.
  const onLogoClick = () => {
    closeMenu();
    if (location.pathname === "/") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const inCheckout = CHECKOUT_PATHS.test(location.pathname);

  return (
    <header ref={navRef} className="ag-navbar-wrapper">
      <nav className="ag-navbar-inner" aria-label="Main navigation">
        {/* BRAND LOGO */}

        <Link
          to="/"
          className="ag-brand"
          onClick={onLogoClick}
          aria-label="AutoGadgete home"
        >
          <span className="ag-brand-symbol">
            <i />
            <i />
            <i />
          </span>

          <span>
            AUTO
            <span className="ag-brand-accent">GADGETE</span>
            <b>.</b>
          </span>
        </Link>

        {/* NAVIGATION LINKS */}

        <div className={`ag-nav-links ${menuOpen ? "is-open" : ""}`}>
          {links.map((link) => (
            <Link
              key={link.label}
              to={link.href}
              className={[activeLink === link.label && "active", link.mobileOnly && "is-mobile-only"]
                .filter(Boolean)
                .join(" ")}
              onClick={closeMenu}
            >
              <small aria-hidden="true" />
              {link.label}
            </Link>
          ))}
        </div>

        {/* RIGHT SIDE ACTIONS */}

        <div className="ag-nav-actions">
          {/* SEARCH */}

          <button
            className="ag-nav-icon"
            type="button"
            aria-label="Search"
            onClick={() => {
              closeMenu();
              navigate("/shop?focus=search");
            }}
          >
            <Search size={19} strokeWidth={1.7} />
          </button>

          {/* SHOP COLLECTION */}

          {!inCheckout && (
            <Link className="ag-shop-link" to="/shop" onClick={closeMenu}>
              <span>SHOP COLLECTION</span>
              <ArrowUpRight size={16} strokeWidth={2} />
            </Link>
          )}

          {/* SHOPPING BAG */}

          <Link
            className="ag-bag-link"
            to="/cart"
            onClick={closeMenu}
            aria-label={`Shopping bag, ${count} item${count === 1 ? "" : "s"}`}
          >
            <ShoppingBag size={19} strokeWidth={1.7} />
            <span>{count}</span>
          </Link>

          {/* MOBILE MENU */}

          <button
            className="ag-menu-toggle"
            type="button"
            onClick={() => setMenuOpenOn(menuOpen ? null : routeKey)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </nav>
    </header>
  );
}
