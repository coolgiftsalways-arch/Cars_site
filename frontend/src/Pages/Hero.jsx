import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { ArrowDownRight, ArrowUpRight, Check, TreePine } from "lucide-react";

import useStoreConfig, { upiPercentOf } from "../hooks/useStoreConfig";

import "../Style/Hero.css";
import { FESTIVE, GREETING } from "../utils/festive";
import { Snowfall } from "../components/Festive";

gsap.registerPlugin(ScrollTrigger);

export default function Hero() {
  const heroRef = useRef(null);
  const [lightOn, setLightOn] = useState(false);

  // AUTOMATIC LIGHT ON/OFF EVERY 2 SECONDS
  useEffect(() => {
    const interval = setInterval(() => {
      setLightOn((previous) => !previous);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // HERO ENTRANCE ANIMATION
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const intro = gsap.timeline({
        defaults: { ease: "power4.out" },
      });

      intro
        .from(".hero-kicker", {
          y: 18,
          opacity: 0,
          duration: 0.7,
        })
        .from(
          ".hero-title-line",
          {
            yPercent: 110,
            opacity: 0,
            duration: 1,
            stagger: 0.12,
          },
          "-=0.3",
        )
        .from(
          ".hero-copy, .hero-cta-row",
          {
            y: 20,
            opacity: 0,
            duration: 0.7,
            stagger: 0.12,
          },
          "-=0.4",
        )
        .from(
          ".hero-meta, .hero-index",
          {
            opacity: 0,
            duration: 0.7,
          },
          "-=0.3",
        );

      gsap.from(".hero-visual", {
        scale: 0.75,
        opacity: 0,
        duration: 1.5,
        ease: "power3.out",
        delay: 0.3,
      });

      gsap.to(".hero-orbit.orbit-one", {
        rotate: 15,
        ease: "none",
        scrollTrigger: {
          trigger: ".ag-hero",
          start: "top top",
          end: "bottom top",
          scrub: 1,
        },
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  // Shopping offers under the buttons, from Admin → Settings.
  const config = useStoreConfig();
  const upiPercent = upiPercentOf(config);
  const shipping = config?.shipping;
  const offers = [
    upiPercent > 0 && `Extra ${upiPercent}% off with UPI`,
    shipping &&
      (shipping.fee === 0
        ? "Free delivery"
        : shipping.freeAbove > 0 && `Free delivery over ₹${shipping.freeAbove.toLocaleString("en-IN")}`),
    config?.payment?.cod?.enabled && "Cash on Delivery",
  ].filter(Boolean);

  return (
    <main className="ag-page" ref={heroRef}>
      <section className="ag-hero" id="home">
        {/* BACKGROUND */}

        <div className="hero-backdrop">
          <img src="/Hero/hero-bg.webp" alt="" />
          <div className="hero-shade" />
        </div>

        <div className="hero-grain" />

        {FESTIVE && <Snowfall />}

        <div className="hero-layout">
          {/* LEFT CONTENT */}

          <div className="hero-copy-column">
            {FESTIVE ? (
              <div className="hero-kicker is-festive">
                <TreePine aria-hidden="true" />
                {GREETING.toUpperCase()} <b aria-hidden="true">✦</b> GIFTS FOR EVERY RIDER
              </div>
            ) : (
              <div className="hero-kicker">
                <span className="kicker-dot" />
                THE NEXT GEAR OF EVERYDAY
              </div>
            )}

            <h1 className="hero-title">
              <span className="hero-title-line">MOVE</span>

              <span className="hero-title-line title-outline">WITHOUT</span>

              <span className="hero-title-line">
                LIMITS<span className="title-period">.</span>
              </span>
            </h1>

            <p className="hero-copy">
              Discover distinctive accessories and performance essentials for
              the way you ride, drive and explore.
            </p>

            <div className="hero-cta-row">
              <a href="#explore" className="hero-primary-cta">
                EXPLORE COLLECTION
                <ArrowUpRight size={17} />
              </a>

              <a href="#story" className="hero-text-cta">
                OUR POINT OF VIEW
                <ArrowDownRight size={16} />
              </a>
            </div>

            {offers.length > 0 && (
              <ul className="hero-offers">
                {offers.map((offer) => (
                  <li key={offer}>
                    <Check size={14} strokeWidth={3} />
                    {offer}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* RIGHT SIDE - ANGRY EYES LIGHT ON/OFF */}

          <div className="hero-art-column">
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />

            <div className="hero-visual featured-product">
              <img
                className={`hero-eye-image ${lightOn ? "eye-visible" : ""}`}
                src="/Hero/angry-eyes-on.webp"
                alt="Angry Eyes LED Light ON"
              />

              <img
                className={`hero-eye-image ${!lightOn ? "eye-visible" : ""}`}
                src="/Hero/angry-eyes-off.webp"
                alt="Angry Eyes LED Light OFF"
              />
            </div>

            <div className="hero-art-caption">
              <span>01 / 01</span>
              <i />
              <span>ANGRY EYES LED</span>
            </div>

            <div className="hero-vertical-label">
              AUTOMOTIVE CULTURE — EST. 2026
            </div>
          </div>
        </div>

        {/* BOTTOM DETAILS */}

        <div className="hero-bottomline">
          <span className="hero-meta">DESIGNED FOR THE JOURNEY AHEAD</span>

          <a href="#explore" className="hero-scroll">
            SCROLL TO EXPLORE
            <span>
              <ArrowDownRight size={15} />
            </span>
          </a>

          <span className="hero-index">INDIA / ONLINE</span>
        </div>
      </section>
    </main>
  );
}
