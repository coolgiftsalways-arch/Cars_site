import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";
import { useAuth } from "../../context/AuthContext";
import { formatDate, rupees } from "../../utils/format";
import "../../Style/Shop.css";

function AuthForm() {
  const { signIn } = useAuth();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signIn(mode, mode === "login" ? { email: form.email, password: form.password } : form);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="sf-panel sf-auth">
      <div className="sf-tabs">
        <button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>
          Log in
        </button>
        <button type="button" className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>
          Create account
        </button>
      </div>
      <form className="sf-form" onSubmit={submit}>
        {mode === "register" && (
          <label>
            Name
            <input required autoComplete="name" value={form.name} onChange={set("name")} />
          </label>
        )}
        <label>
          Email
          <input required type="email" autoComplete="email" value={form.email} onChange={set("email")} />
        </label>
        {mode === "register" && (
          <label>
            Mobile (optional)
            <input type="tel" autoComplete="tel" value={form.phone} onChange={set("phone")} />
          </label>
        )}
        <label>
          Password
          <input
            required
            type="password"
            minLength={mode === "register" ? 8 : undefined}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            value={form.password}
            onChange={set("password")}
          />
        </label>
        {error && <p className="sf-alert">{error}</p>}
        <button className="sf-btn sf-btn-block" disabled={busy}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>
    </div>
  );
}

function MyOrders() {
  const [orders, setOrders] = useState(null);
  useEffect(() => {
    api("/orders/mine")
      .then((data) => setOrders(data.items))
      .catch(() => setOrders([]));
  }, []);

  if (!orders) return <div className="sf-skeleton" style={{ height: 120 }} />;
  if (!orders.length) return <p className="sf-muted">No orders yet. Orders you place while logged in show up here.</p>;

  return (
    <ul className="sf-orders">
      {orders.map((order) => (
        <li key={order.orderNumber} className="sf-panel">
          <div>
            <strong>{order.orderNumber}</strong>
            <span className="sf-muted">
              {formatDate(order.placedAt)} · {order.items.length} item{order.items.length === 1 ? "" : "s"} · {rupees(order.total)}
            </span>
          </div>
          <span className="sf-status">{order.statusLabel}</span>
          <Link to={`/track-order?order=${order.orderNumber}`} className="sf-link-inline">
            Details
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Account() {
  const { user, loading, signOut } = useAuth();

  return (
    <div className="sf-page">
      <header className="sf-page-head">
        <span className="sf-kicker">ACCOUNT</span>
        <h1 className="sf-title">{user ? `Hi, ${user.name.split(" ")[0]}` : "Welcome back"}</h1>
      </header>
      {loading ? (
        <div className="sf-skeleton" style={{ height: 200 }} />
      ) : user ? (
        <>
          <div className="sf-account-bar">
            <span className="sf-muted">{user.email}</span>
            {user.role === "admin" && (
              <Link to="/admin" className="sf-btn">
                Admin panel
              </Link>
            )}
            <button type="button" className="sf-btn sf-btn-ghost" onClick={signOut}>
              Log out
            </button>
          </div>
          <h2 className="sf-subtitle">Your orders</h2>
          <MyOrders />
        </>
      ) : (
        <AuthForm />
      )}
    </div>
  );
}
