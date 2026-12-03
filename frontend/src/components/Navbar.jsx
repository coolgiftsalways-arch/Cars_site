import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import {
  ArrowUpRight,
  Menu,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";

import "../Style/Navbar.css";
import { useCart } from "../context/CartContext";

gsap.registerPlugin(ScrollTrigger);

const links = [
  { label: "HOME", href: "/" },
  { label: "BIKES", href: "/bikes" },
  { label: "CARS", href: "/cars" },
  { label: "CYCLES", href: "/cycles" },
];

// Which link is highlighted for the current page.
function activeFor(location) {
  if (location.pathname === "/") return "HOME";
  const page = { "/bikes": "BIKES", "/cars": "CARS", "/cycles": "CYCLES" }[location.pathname];
  if (page) return page;
  const vehicle = new URLSearchParams(location.search).get("vehicle");
  return { bike: "BIKES", car: "CARS", cycle: "CYCLES" }[vehicle] || "";
}

export default function Navbar() {
  const navRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { count } = useCart();
  const activeLink = activeFor(location);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      // Navbar entrance animation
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
        }
      );

      // Glass effect when scrolling
      ScrollTrigger.create({
        start: 55,
        end: 999999,

        onUpdate: (self) => {
          navRef.current?.classList.toggle(
            "is-scrolled",
            self.scroll() > 55
          );
        },

        onRefresh: (self) => {
          navRef.current?.classList.toggle(
            "is-scrolled",
            self.scroll() > 55
          );
        },
      });
    }, navRef);

    return () => ctx.revert();
  }, []);

  // Close mobile menu
  const closeMenu = () => {
    setMenuOpen(false);
  };

  const handleNavigation = () => {
    closeMenu();
  };

  return (
    <header
      ref={navRef}
      className="ag-navbar-wrapper"
    >
      <nav
        className="ag-navbar-inner"
        aria-label="Main navigation"
      >

        {/* BRAND LOGO */}

        <Link
          to="/"
          className="ag-brand"
          onClick={handleNavigation}
          aria-label="AutoGadgete home"
        >
          <span className="ag-brand-symbol">
            <i />
            <i />
            <i />
          </span>

          <span>
            AUTO
            <span className="ag-brand-accent">
              GADGETE
            </span>
            <b>.</b>
          </span>
        </Link>

        {/* NAVIGATION LINKS */}

        <div
          className={`ag-nav-links ${
            menuOpen ? "is-open" : ""
          }`}
        >
          {links.map((link, index) => (
            <Link
              key={link.label}
              to={link.href}
              className={
                activeLink === link.label ? "active" : ""
              }
              onClick={handleNavigation}
            >
              <small>
                0{index + 1}
              </small>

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
            <Search
              size={19}
              strokeWidth={1.7}
            />
          </button>

          {/* SHOP COLLECTION */}

          <Link
            className="ag-shop-link"
            to="/shop"
            onClick={closeMenu}
          >
            <span>SHOP COLLECTION</span>

            <ArrowUpRight
              size={16}
              strokeWidth={2}
            />
          </Link>

          {/* SHOPPING BAG */}

          <Link
            className="ag-bag-link"
            to="/cart"
            onClick={closeMenu}
            aria-label={`Shopping bag, ${count} item${count === 1 ? "" : "s"}`}
          >
            <ShoppingBag
              size={19}
              strokeWidth={1.7}
            />

            <span>{count}</span>
          </Link>

          {/* MOBILE MENU */}

          <button
            className="ag-menu-toggle"
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
          >
            {menuOpen ? (
              <X size={23} />
            ) : (
              <Menu size={23} />
            )}
          </button>

        </div>
      </nav>
    </header>
  );
}
