import usePageMeta from "../hooks/usePageMeta";
import { useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import {
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Headphones,
  Sparkles,
  Gem,
  Heart,
  Package,
  ShoppingBag,
  MoveUpRight,
} from "lucide-react";

import "../Style/About.css";

gsap.registerPlugin(ScrollTrigger);

const features = [
  {
    number: "01",
    icon: <ShieldCheck />,
    title: "QUALITY FIRST",
    description:
      "We focus on products that combine quality, functionality and reliability.",
  },
  {
    number: "02",
    icon: <Gem />,
    title: "SMART VALUE",
    description:
      "Discover practical gadgets and accessories at prices that make sense.",
  },
  {
    number: "03",
    icon: <Zap />,
    title: "INNOVATION",
    description:
      "Explore useful technology designed to make everyday experiences better.",
  },
  {
    number: "04",
    icon: <Heart />,
    title: "CUSTOMER FIRST",
    description:
      "Your shopping experience matters. We aim to make every interaction simple.",
  },
];

const categories = [
  {
    number: "01",
    title: "SMART TECHNOLOGY",
    description: "Discover gadgets that bring convenience into everyday life.",
    icon: <Sparkles />,
  },
  {
    number: "02",
    title: "LED & LIGHTING",
    description: "Make your surroundings stand out with modern lighting.",
    icon: <Zap />,
  },
  {
    number: "03",
    title: "EVERYDAY ACCESSORIES",
    description: "Useful accessories designed for your daily needs.",
    icon: <Package />,
  },
];

export default function About() {
  usePageMeta("About Us", "About AutoGadgete: smart gadgets, LED lights and everyday accessories for riders and drivers in India.");
  const pageRef = useRef(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      // HERO ANIMATION
      const hero = gsap.timeline({
        defaults: {
          ease: "power4.out",
        },
      });

      hero
        .from(".about-eyebrow", {
          y: 25,
          opacity: 0,
          duration: 0.8,
        })
        .from(
          ".about-heading",
          {
            y: 80,
            opacity: 0,
            duration: 1,
          },
          "-=0.5",
        )
        .from(
          ".about-description",
          {
            y: 30,
            opacity: 0,
            duration: 0.8,
          },
          "-=0.6",
        )
        .from(
          ".about-hero-visual",
          {
            scale: 0.9,
            opacity: 0,
            duration: 1.3,
          },
          "-=0.8",
        );

      // SCROLL REVEALS
      gsap.utils.toArray(".about-reveal").forEach((element) => {
        gsap.fromTo(
          element,
          {
            y: 65,
            opacity: 0,
          },
          {
            y: 0,
            opacity: 1,
            duration: 1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: element,
              start: "top 88%",
              once: true,
            },
          },
        );
      });

      // FEATURE CARDS
      gsap.from(".about-feature-card", {
        y: 60,
        opacity: 0,
        stagger: 0.15,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".about-features-grid",
          start: "top 85%",
          once: true,
        },
      });

      // CATEGORY CARDS
      gsap.from(".about-category-card", {
        y: 50,
        opacity: 0,
        stagger: 0.2,
        duration: 0.9,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".about-categories-grid",
          start: "top 85%",
          once: true,
        },
      });
    }, pageRef);

    return () => ctx.revert();
  }, []);

  return (
    <main className="about-page" ref={pageRef}>
      {/* =================================
          HERO SECTION
      ================================= */}

      <section className="about-hero">
        <div className="about-hero-grid" />

        <div className="about-hero-content">
          <div className="about-eyebrow">
            <span className="about-eyebrow-line" />
            ABOUT AUTOGADGETE
            <span className="about-eyebrow-number">/ 01</span>
          </div>

          <h1 className="about-heading">
            TECHNOLOGY
            <br />
            THAT MOVES
            <br />
            <span>WITH YOU.</span>
          </h1>

          <p className="about-description">
            Your destination for smart gadgets, innovative accessories and
            everyday technology. Discover products that make life more exciting,
            convenient and connected.
          </p>

          <div className="about-hero-actions">
            <a href="#our-story" className="about-primary-btn">
              DISCOVER OUR STORY
              <ArrowUpRight size={18} />
            </a>

            <Link to="/shop" className="about-secondary-btn">
              EXPLORE PRODUCTS
            </Link>
          </div>
        </div>

        {/* HERO IMAGE */}

        <div className="about-hero-visual">
          <div className="about-image-glow" />

          <img
            src="/about-hero.webp"
            alt="AutoGadgete collection of innovative LED and smart gadgets"
            className="about-hero-image"
          />

          <div className="about-image-label">
            <span className="about-live-dot" />
            INNOVATION IN EVERY DETAIL
          </div>

          <span className="about-visual-index">AG / 001</span>
        </div>

        <div className="about-scroll-indicator">
          <span />
          SCROLL TO EXPLORE
        </div>
      </section>

      {/* =================================
          BRAND HIGHLIGHTS
      ================================= */}

      <section className="about-highlights">
        <div className="about-highlight-item">
          <ShieldCheck />
          <div>
            <h3>QUALITY FOCUSED</h3>
            <p>Products selected with care</p>
          </div>
        </div>

        <div className="about-highlight-item">
          <Sparkles />
          <div>
            <h3>SMART GADGETS</h3>
            <p>Technology for everyday life</p>
          </div>
        </div>

        <div className="about-highlight-item">
          <ShoppingBag />
          <div>
            <h3>EASY SHOPPING</h3>
            <p>A simple shopping experience</p>
          </div>
        </div>

        <div className="about-highlight-item">
          <Headphones />
          <div>
            <h3>CUSTOMER SUPPORT</h3>
            <p>Here to help when you need us</p>
          </div>
        </div>
      </section>

      {/* =================================
          OUR STORY
      ================================= */}

      <section className="about-story" id="our-story">
        <div className="about-story-left about-reveal">
          <div className="about-section-label">
            <span>OUR STORY</span>
            <span>/ 02</span>
          </div>

          <h2>
            MORE THAN
            <br />
            JUST <span>GADGETS.</span>
          </h2>

          <div className="about-story-line" />

          <p>
            AutoGadgete is built around one simple idea: bringing useful,
            exciting and innovative gadgets closer to everyone.
          </p>

          <p>
            We believe technology should make everyday life easier, more
            convenient and more interesting. That's why our collection focuses
            on products that combine functionality, style and value.
          </p>

          <Link to="/shop" className="about-text-link">
            EXPLORE OUR COLLECTION
            <MoveUpRight size={17} />
          </Link>
        </div>

        <div className="about-story-right about-reveal">
          <div className="about-story-image-wrapper">
            <img
              src="/about-hero.webp"
              alt="Innovative gadgets and technology from AutoGadgete"
              loading="lazy"
              className="about-story-image"
            />

            <div className="about-story-image-overlay" />

            <div className="about-story-image-text">
              <span>THE FUTURE IS</span>
              <h3>IN YOUR HANDS.</h3>
            </div>
          </div>

          <div className="about-story-caption">
            <span>AUTOGADGETE / OUR VISION</span>
            <span>EST. 2026</span>
          </div>
        </div>
      </section>

      {/* =================================
          WHAT WE BELIEVE
      ================================= */}

      <section className="about-beliefs">
        <div className="about-section-header about-reveal">
          <div>
            <div className="about-section-label">OUR PHILOSOPHY / 03</div>

            <h2>
              WHAT WE <span>BELIEVE.</span>
            </h2>
          </div>

          <p>
            Great technology isn't just about what it does. It's about how it
            improves the way we live.
          </p>
        </div>

        <div className="about-features-grid">
          {features.map((feature) => (
            <article className="about-feature-card" key={feature.number}>
              <div className="about-feature-top">
                <span>{feature.number} / 04</span>
                <span className="about-feature-icon">{feature.icon}</span>
              </div>

              <h3>{feature.title}</h3>

              <p>{feature.description}</p>

              <div className="about-feature-bottom">
                <span />
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* =================================
          PRODUCT CATEGORIES
      ================================= */}

      <section className="about-categories">
        <div className="about-category-heading about-reveal">
          <div>
            <div className="about-section-label">WHAT WE OFFER / 04</div>

            <h2>
              MADE FOR
              <br />
              <span>EVERYDAY LIFE.</span>
            </h2>
          </div>

          <Link to="/shop" className="about-category-link">
            VIEW ALL PRODUCTS
            <ArrowUpRight size={18} />
          </Link>
        </div>

        <div className="about-categories-grid">
          {categories.map((category) => (
            <Link
              to="/shop"
              className="about-category-card"
              key={category.number}
            >
              <div className="about-category-top">
                <span>{category.number}</span>
                <ArrowUpRight size={20} />
              </div>

              <div className="about-category-icon">{category.icon}</div>

              <h3>{category.title}</h3>

              <p>{category.description}</p>

              <span className="about-category-bottom">DISCOVER MORE</span>
            </Link>
          ))}
        </div>
      </section>

      {/* =================================
          FINAL CTA
      ================================= */}

      <section className="about-cta">
        <div className="about-cta-glow" />

        <div className="about-cta-content about-reveal">
          <div className="about-section-label">YOUR NEXT DISCOVERY / 05</div>

          <h2>
            READY TO
            <br />
            <span>EXPLORE MORE?</span>
          </h2>

          <p>
            Find gadgets that match your lifestyle. Discover something new with
            AutoGadgete.
          </p>

          <Link to="/shop" className="about-primary-btn">
            SHOP NOW
            <ArrowUpRight size={19} />
          </Link>
        </div>

        <div className="about-cta-decoration">
          AUTO
          <br />
          GADGETE.
        </div>
      </section>
    </main>
  );
}
