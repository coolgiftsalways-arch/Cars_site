import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import Hero from "./Hero";
import ProductCard from "../components/ProductCard";
import { api } from "../api/client";
import "../Style/Shop.css";

const WORLDS = [
  { vehicle: "bike", title: "Bikes", copy: "Mounts, lights, locks and riding gear.", image: "/Hero/bike.png" },
  { vehicle: "car", title: "Cars", copy: "Dash cams, chargers and interior upgrades.", image: "/Hero/car.png" },
  { vehicle: "cycle", title: "Cycles", copy: "Lights, computers and everyday essentials.", image: "/Hero/cycle.png" },
];

export default function Home() {
  const [featured, setFeatured] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    api("/products", { query: { featured: "true", limit: 8 }, signal: controller.signal })
      .then(async (data) => {
        // No featured products yet? Show the newest ones instead.
        if (data.items.length) return setFeatured(data.items);
        const latest = await api("/products", { query: { limit: 8 }, signal: controller.signal });
        setFeatured(latest.items);
      })
      .catch((error) => error.name !== "AbortError" && setFeatured([]));
    return () => controller.abort();
  }, []);

  return (
    <>
      <Hero />

      <section className="sf-section" id="explore">
        <div className="sf-section-head">
          <div>
            <span className="sf-kicker">01 — SHOP BY RIDE</span>
            <h2 className="sf-title">Pick your world.</h2>
          </div>
        </div>
        <div className="sf-worlds">
          {WORLDS.map((world) => (
            <Link key={world.vehicle} to={`/shop?vehicle=${world.vehicle}`} className="sf-world">
              <img src={world.image} alt="" loading="lazy" />
              <div>
                <h3>{world.title}</h3>
                <p>{world.copy}</p>
              </div>
              <ArrowUpRight size={20} />
            </Link>
          ))}
        </div>
      </section>

      <section className="sf-section">
        <div className="sf-section-head">
          <div>
            <span className="sf-kicker">02 — FEATURED</span>
            <h2 className="sf-title">Gear we rate.</h2>
          </div>
          <Link to="/shop" className="sf-link">
            VIEW ALL <ArrowUpRight size={15} />
          </Link>
        </div>
        {featured === null ? (
          <div className="sf-grid">{Array.from({ length: 4 }, (_, i) => <div key={i} className="sf-card sf-skeleton" />)}</div>
        ) : featured.length ? (
          <div className="sf-grid">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <p className="sf-muted">Products will appear here once they are added in the admin panel.</p>
        )}
      </section>
    </>
  );
}
