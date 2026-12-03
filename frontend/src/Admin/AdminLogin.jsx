import { useState } from "react";
import { useAuth } from "../context/AuthContext";

export default function AdminLogin() {
  const { user, signIn, signOut } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const signedIn = await signIn("login", { email, password });
      if (signedIn.role !== "admin") {
        signOut();
        setError("This account is not an admin. Use the ADMIN_EMAIL / ADMIN_PASSWORD from backend/.env.");
      }
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  return (
    <div className="ad-shell ad-center">
      <form className="ad-card ad-login" onSubmit={submit}>
        <div className="ad-brand">
          AUTO<span>GADGETE</span>
          <small>ADMIN</small>
        </div>
        {user && user.role !== "admin" && <p className="ad-alert">You're logged in as {user.email}, which is not an admin account.</p>}
        <label>
          Email
          <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="ad-alert">{error}</p>}
        <button className="ad-btn" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
