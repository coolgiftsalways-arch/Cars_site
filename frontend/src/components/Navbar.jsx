import { useLayoutEffect, useRef, useState, useEffect } from "react";

import { Link, useLocation } from "react-router-dom";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { ArrowUpRight, Menu, Search, ShoppingBag, X } from "lucide-react";

import "../Style/Navbar.css";

gsap.registerPlugin(ScrollTrigger);

// NAVIGATION LINKS
const links = [
  { label: "HOME", href: "/" },
  { label: "BIKES", href: "/bikes" },
  { label: "CARS", href: "/cars" },
  { label: "CYCLES", href: "/cycles" },
];

export default function Navbar() {
  const navRef = useRef(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeLink, setActiveLink] = useState("HOME");

  const location = useLocation();

  // AUTOMATIC ACTIVE NAVIGATION
  useEffect(() => {
    const currentPath = location.pathname;

    if (currentPath === "/bikes") {
      setActiveLink("BIKES");
    } else if (currentPath === "/cars") {
      setActiveLink("CARS");
    } else if (currentPath === "/cycles") {
      setActiveLink("CYCLES");
    } else {
      setActiveLink("HOME");
    }

    setMenuOpen(false);
  }, [location.pathname]);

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

  // CLOSE MOBILE MENU
  const closeMenu = () => {
    setMenuOpen(false);
  };

  // HANDLE NAVIGATION
  const handleNavigation = (label) => {
    setActiveLink(label);
    closeMenu();
  };

  // TOGGLE MOBILE MENU
  const toggleMenu = () => {
    setMenuOpen((previous) => !previous);
  };

  return (
    <header ref={navRef} className="ag-navbar-wrapper">
      <nav className="ag-navbar-inner" aria-label="Main navigation">
        {/* BRAND LOGO */}

        <Link
          to="/"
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
            <span className="ag-brand-accent">GADGETE</span>
            <b>.</b>
          </span>
        </Link>

        {/* NAVIGATION LINKS */}

        <div className={`ag-nav-links ${menuOpen ? "is-open" : ""}`}>
          {links.map((link, index) => (
            <Link
              key={link.label}
              to={link.href}
              className={activeLink === link.label ? "active" : ""}
              onClick={() => handleNavigation(link.label)}
            >
              <small>0{index + 1}</small>

              {link.label}
            </Link>
          ))}
        </div>

        {/* RIGHT SIDE ACTIONS */}

        <div className="ag-nav-actions">
          {/* SEARCH */}

          <button className="ag-nav-icon" type="button" aria-label="Search">
            <Search size={19} strokeWidth={1.7} />
          </button>

          {/* SHOP COLLECTION */}

          <Link className="ag-shop-link" to="/#explore" onClick={closeMenu}>
            <span>SHOP COLLECTION</span>

            <ArrowUpRight size={16} strokeWidth={2} />
          </Link>

          {/* SHOPPING BAG */}

          <Link
            className="ag-bag-link"
            to="/#cart"
            aria-label="Shopping bag"
            onClick={closeMenu}
          >
            <ShoppingBag size={19} strokeWidth={1.7} />

            <span>0</span>
          </Link>

          {/* MOBILE MENU BUTTON */}

          <button
            className="ag-menu-toggle"
            type="button"
            onClick={toggleMenu}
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
