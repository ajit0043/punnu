import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth";
import { Logo } from "../components/Logo";

export default function Login() {
  const { user, ready, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!ready) return <div className="boot">Loading Project Hub…</div>;
  if (user) return <Navigate to="/" replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-screen">
      <section className="login-hero">
        <div className="side-brand">
          <Logo size={56} />
          <div>
            <strong>Project Hub</strong>
            <small>Super Admin Panel</small>
          </div>
        </div>
        <h1>The platform starts with the super admin.</h1>
        <p>Create tenants, plans, users, and billing from one place. Each company then works inside its own tenant.</p>
        <ul className="login-points">
          <li>One hub for every tenant</li>
          <li>Roles that follow the person</li>
          <li>Projects, billing, and documents in one workspace</li>
        </ul>
      </section>
      <section className="login-panel">
        <form className="login-card" onSubmit={submit}>
          <p className="eyebrow">Super Admin</p>
          <h2>Sign in</h2>
          <p className="login-lead">Use your platform account to open the hub.</p>
          <label className="login-field">
            <span>Email</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" required />
          </label>
          <div className="login-field">
            <label htmlFor="login-password">Password</label>
            <span className="login-secret">
              <input id="login-password" type={show ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
              <button type="button" className="ghost" onClick={() => setShow((value) => !value)}>{show ? "Hide" : "Show"}</button>
            </span>
          </div>
          {error ? <p className="form-error">{error}</p> : null}
          <button className="primary login-submit" type="submit" disabled={busy}>{busy ? "Signing in…" : "Enter dashboard"}</button>
        </form>
      </section>
    </div>
  );
}
