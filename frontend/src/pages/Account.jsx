import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  UserRound,
} from "lucide-react";
import { useStore } from "../state";
import { api } from "../lib/api";
import { ErrorNotice, Field, Loading, Logo, PageTitle } from "../components";

export function Protected({ children }) {
  const { user, authLoading } = useStore();
  const location = useLocation();
  if (authLoading) return <Loading text="Opening your account…" />;
  if (!user)
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  return children;
}
export function Auth({ mode = "login" }) {
  const { authenticate, user } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const register = mode === "register";
  const rawNext = new URLSearchParams(location.search).get("next");
  const next =
    rawNext?.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";
  if (user) return <Navigate to={next} replace />;
  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await authenticate(mode, values);
      navigate(next, { replace: true });
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <Logo />
      <div className="auth-card">
        <div className="eyebrow">YOUR EVERYDAY STARTS HERE</div>
        <h1>{register ? "Create your account" : "Welcome back"}</h1>
        <p>
          {register
            ? "A little more discovery. A little more you."
            : "Sign in to your ApnaCart account."}
        </p>
        <ErrorNotice error={error} />
        <form onSubmit={submit}>
          {register && (
            <Field
              label="Your name"
              name="name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
            />
          )}
          <Field
            label="Email address"
            name="email"
            type="email"
            autoComplete="email"
            required
          />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            required
            minLength={register ? 8 : undefined}
            pattern={
              register
                ? "(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[@$!%*?&])[A-Za-z0-9@$!%*?&]+"
                : undefined
            }
          />
          {register && (
            <>
              <small className="form-hint">
                Use 8+ characters with uppercase, lowercase, a number and a
                symbol: @$!%*?&
              </small>
              <Field
                label="Phone number (optional)"
                name="phoneNumber"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                pattern="[0-9]{10}"
                maxLength={10}
              />
            </>
          )}
          <button disabled={busy} className="button button-yellow">
            {busy ? "Just a moment…" : register ? "Create account" : "Sign in"}
            <ArrowRight size={17} />
          </button>
        </form>
        <div className="auth-bottom">
          {register ? "Already part of the neighbourhood?" : "New to ApnaCart?"}
          <Link
            to={`${register ? "/login" : "/register"}?next=${encodeURIComponent(next)}`}
          >
            {register ? "Sign in" : "Create your account"}
          </Link>
        </div>
      </div>
      <Link className="back-store" to="/">
        ← Back to the store
      </Link>
    </div>
  );
}

export function Profile() {
  const { user, refreshProfile, logout, setToast } = useStore();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/users/profile", {
        method: "PUT",
        auth: true,
        body: Object.fromEntries(new FormData(e.currentTarget)),
      });
      await refreshProfile();
      setToast("Your profile has been updated.");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page-container account-page">
      <PageTitle eyebrow="YOUR LITTLE CORNER" title="Your account" />
      <div className="account-layout">
        <aside className="account-summary">
          <div className="avatar">{user.name?.charAt(0).toUpperCase()}</div>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
          <Link to="/orders">
            <Package size={18} /> Your orders <ArrowRight size={16} />
          </Link>
          {user.role === "ADMIN" && (
            <Link to="/admin">
              <LayoutDashboard size={18} /> Manage store{" "}
              <ArrowRight size={16} />
            </Link>
          )}
          <button
            onClick={() => {
              logout();
              navigate("/");
            }}
          >
            <LogOut size={18} /> Sign out
          </button>
        </aside>
        <section className="white-panel">
          <h2>
            <UserRound size={21} /> Profile & delivery address
          </h2>
          <p className="muted">Make your next checkout a little easier.</p>
          <ErrorNotice error={error} />
          <form onSubmit={submit} className="form-grid">
            <Field
              label="Full name"
              name="name"
              defaultValue={user.name}
              required
              minLength={2}
              maxLength={100}
              autoComplete="name"
            />
            <Field
              label="Phone number"
              name="phoneNumber"
              defaultValue={user.phoneNumber || ""}
              maxLength={20}
              type="tel"
              autoComplete="tel"
            />
            <div className="span-two">
              <Field
                label="Street address"
                name="address"
                defaultValue={user.address || ""}
                maxLength={200}
                autoComplete="street-address"
              />
            </div>
            <Field
              label="City"
              name="city"
              defaultValue={user.city || ""}
              maxLength={100}
              autoComplete="address-level2"
            />
            <Field
              label="State"
              name="state"
              defaultValue={user.state || ""}
              maxLength={50}
              autoComplete="address-level1"
            />
            <Field
              label="PIN code"
              name="zipCode"
              defaultValue={user.zipCode || ""}
              maxLength={10}
              autoComplete="postal-code"
            />
            <div className="form-actions span-two">
              <button className="button button-yellow" disabled={busy}>
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
