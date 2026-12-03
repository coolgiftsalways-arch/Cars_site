import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import {
  ArrowDownRight,
  ArrowUpRight,
} from "lucide-react";

import "../Style/Hero.css";

gsap.registerPlugin(ScrollTrigger);

const vehicles = [
  {
    id: "01",
    name: "BIKES",
    image: "/Hero/bike.png",
    caption: "BUILT FOR THE BOLD",
  },
  {
    id: "02",
    name: "CARS",
    image: "/Hero/car.png",
    caption: "POWER MEETS PRECISION",
  },
  {
    id: "03",
    name: "CYCLES",
    image: "/Hero/cycle.png",
    caption: "FIND YOUR FREEDOM",
  },
];

export default function Hero() {
  const heroRef = useRef(null);
  const [activeVehicle, setActiveVehicle] = useState(0);

  const currentVehicle = vehicles[activeVehicle];

  // AUTOMATIC SLIDESHOW
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveVehicle((previous) => (previous + 1) % vehicles.length);
    }, 4500);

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
          "-=0.3"
        )
        .from(
          ".hero-copy, .hero-cta-row",
          {
            y: 20,
            opacity: 0,
            duration: 0.7,
            stagger: 0.12,
          },
          "-=0.4"
        )
        .from(
          ".hero-meta, .hero-index",
          {
            opacity: 0,
            duration: 0.7,
          },
          "-=0.3"
        );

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

  return (
    <main className="ag-page" ref={heroRef}>

      <section className="ag-hero" id="home">

        {/* BACKGROUND */}

        <div className="hero-backdrop">
          <img src="/Hero/hero-bg.png" alt="" />
          <div className="hero-shade" />
        </div>

        <div className="hero-grain" />

        <div className="hero-layout">

          {/* LEFT CONTENT */}

          <div className="hero-copy-column">

            <div className="hero-kicker">
              <span className="kicker-dot" />
              THE NEXT GEAR OF EVERYDAY
            </div>

            <h1 className="hero-title">

              <span className="hero-title-line">
                MOVE
              </span>

              <span className="hero-title-line title-outline">
                WITHOUT
              </span>

              <span className="hero-title-line">
                LIMITS<span className="title-period">.</span>
              </span>

            </h1>

            <p className="hero-copy">
              Discover distinctive accessories and performance
              essentials for the way you ride, drive and explore.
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

          </div>

          {/* RIGHT VEHICLE SLIDESHOW */}

          <div className="hero-art-column">

            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />

            <div
              className={`hero-visual ${currentVehicle.name.toLowerCase()}`}
              key={currentVehicle.id}
            >
              <img
                src={currentVehicle.image}
                alt={`Featured ${currentVehicle.name}`}
              />
            </div>

            <div className="hero-art-caption">
              <span>{currentVehicle.id} / 03</span>
              <i />
              <span>{currentVehicle.caption}</span>
            </div>

            <div className="hero-vertical-label">
              AUTOMOTIVE CULTURE — EST. 2026
            </div>

            {/* SLIDER INDICATORS */}

            <div className="hero-slider-dots">
              {vehicles.map((vehicle, index) => (
                <button
                  key={vehicle.id}
                  type="button"
                  aria-label={`Show ${vehicle.name}`}
                  className={activeVehicle === index ? "active" : ""}
                  onClick={() => setActiveVehicle(index)}
                />
              ))}
            </div>

          </div>

        </div>

        {/* BOTTOM DETAILS */}

        <div className="hero-bottomline">

          <span className="hero-meta">
            DESIGNED FOR THE JOURNEY AHEAD
          </span>

          <a href="#explore" className="hero-scroll">
            SCROLL TO EXPLORE
            <span>
              <ArrowDownRight size={15} />
            </span>
          </a>

          <span className="hero-index">
            INDIA / ONLINE
          </span>

        </div>

      </section>

    </main>
  );
}
