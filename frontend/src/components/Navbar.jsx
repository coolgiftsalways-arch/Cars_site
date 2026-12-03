import { useLayoutEffect, useRef, useState } from "react";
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

gsap.registerPlugin(ScrollTrigger);

const links = [
  { label: "HOME", href: "#home" },
  { label: "BIKES", href: "#bikes" },
  { label: "CARS", href: "#cars" },
  { label: "CYCLES", href: "#cycles" },
];

export default function Navbar() {
  const navRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeLink, setActiveLink] = useState("HOME");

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

  // Update active navigation link
  const handleNavigation = (label) => {
    setActiveLink(label);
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

        <a
          href="#home"
          className="ag-brand"
          onClick={() => handleNavigation("HOME")}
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
        </a>

        {/* NAVIGATION LINKS */}

        <div
          className={`ag-nav-links ${
            menuOpen ? "is-open" : ""
          }`}
        >
          {links.map((link, index) => (
            <a
              key={link.label}
              href={link.href}
              className={
                activeLink === link.label ? "active" : ""
              }
              onClick={() => handleNavigation(link.label)}
            >
              <small>
                0{index + 1}
              </small>

              {link.label}
            </a>
          ))}
        </div>

        {/* RIGHT SIDE ACTIONS */}

        <div className="ag-nav-actions">

          {/* SEARCH */}

          <button
            className="ag-nav-icon"
            type="button"
            aria-label="Search"
          >
            <Search
              size={19}
              strokeWidth={1.7}
            />
          </button>

          {/* SHOP COLLECTION */}

          <a
            className="ag-shop-link"
            href="#explore"
            onClick={closeMenu}
          >
            <span>SHOP COLLECTION</span>

            <ArrowUpRight
              size={16}
              strokeWidth={2}
            />
          </a>

          {/* SHOPPING BAG */}

          <a
            className="ag-bag-link"
            href="#cart"
            aria-label="Shopping bag"
          >
            <ShoppingBag
              size={19}
              strokeWidth={1.7}
            />

            <span>0</span>
          </a>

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
