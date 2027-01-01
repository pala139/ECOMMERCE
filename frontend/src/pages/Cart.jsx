import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  MapPin,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { useStore } from "../state";
import { api } from "../lib/api";
import { money } from "../lib/catalog";
import {
  EmptyState,
  ErrorNotice,
  Field,
  PageTitle,
  ProductImage,
  Quantity,
} from "../components";

export function Cart() {
  const { cart, setQuantity } = useStore();
  const count = cart.reduce((sum, item) => sum + item.quantity, 0),
    total =
      cart.reduce(
        (sum, item) =>
          sum + Math.round(Number(item.price) * 100) * item.quantity,
        0,
      ) / 100;
  return (
    <div className="page-container">
      <PageTitle eyebrow="YOUR NEXT EVERYDAY FAVOURITES" title="Shopping cart">
        <span className="muted">
          {count} {count === 1 ? "item" : "items"}
        </span>
      </PageTitle>
      {!cart.length ? (
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is waiting for a little inspiration"
          description="Find something you love, then make it yours."
        />
      ) : (
        <div className="checkout-layout">
          <section className="white-panel cart-items">
            {cart.map((item) => (
              <article className="cart-item" key={item.id}>
                <Link to={`/products/${item.id}`}>
                  <ProductImage product={item} />
                </Link>
                <div>
                  <Link to={`/products/${item.id}`} className="cart-item-name">
                    {item.name}
                  </Link>
                  <p className="muted">{item.categoryName}</p>
                  <span className="stock">Stock checked at checkout</span>
                  <div className="cart-controls">
                    <Quantity
                      value={item.quantity}
                      max={item.stockQuantity}
                      onChange={(q) => setQuantity(item, q)}
                    />
                    <button
                      className="text-link remove"
                      onClick={() => setQuantity(item, 0)}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>
                <strong>{money(Number(item.price) * item.quantity)}</strong>
              </article>
            ))}
            <div className="cart-subtotal">
              Subtotal ({count} items): <strong>{money(total)}</strong>
            </div>
          </section>
          <aside className="white-panel order-summary">
            <h2>Your order summary</h2>
            <div>
              <span>Subtotal ({count} items)</span>
              <strong>{money(total)}</strong>
            </div>
            <p className="muted">
              Current prices and stock are confirmed when you place your order.
            </p>
            <hr />
            <div className="summary-total">
              <span>Total</span>
              <strong>{money(total)}</strong>
            </div>
            <Link className="button button-yellow" to="/checkout">
              Proceed to checkout <ArrowRight size={16} />
            </Link>
            <small>
              <LockKeyhole size={14} /> Checkout through your account
            </small>
          </aside>
        </div>
      )}
    </div>
  );
}

const PENDING_KEY = "apnacart.checkout";
function pendingFor(user) {
  try {
    const p = JSON.parse(sessionStorage.getItem(PENDING_KEY) || "null");
    return p?.userId === user.id && p?.payload?.items?.length ? p : null;
  } catch {
    return null;
  }
}
export function Checkout() {
  const { cart, setCart, user } = useStore();
  const navigate = useNavigate();
  const [pending, setPending] = useState(() => pendingFor(user));
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [address, setAddress] = useState(
    () =>
      pendingFor(user)?.payload || {
        shippingAddress: user.address || "",
        shippingCity: user.city || "",
        shippingState: user.state || "",
        shippingZipCode: user.zipCode || "",
      },
  );
  const total =
    cart.reduce(
      (sum, item) => sum + Math.round(Number(item.price) * 100) * item.quantity,
      0,
    ) / 100;
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const attempt = pending || {
      userId: user.id,
      key: crypto.randomUUID(),
      payload: {
        items: cart.map((p) => ({ productId: p.id, quantity: p.quantity })),
        shippingAddress: address.shippingAddress,
        shippingCity: address.shippingCity,
        shippingState: address.shippingState,
        shippingZipCode: address.shippingZipCode,
      },
    };
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(attempt));
    setPending(attempt);
    try {
      const order = await api("/orders", {
        method: "POST",
        auth: true,
        headers: { "Idempotency-Key": attempt.key },
        body: attempt.payload,
      });
      sessionStorage.removeItem(PENDING_KEY);
      setCart([]);
      navigate(`/orders/${order.id}?placed=1`, { replace: true });
    } catch (e) {
      setError(e.message);
      if (e.status >= 400 && e.status < 500 && e.status !== 401) {
        sessionStorage.removeItem(PENDING_KEY);
        setPending(null);
      }
    } finally {
      setBusy(false);
    }
  }
  if (!cart.length && !pending)
    return (
      <div className="page-container">
        <EmptyState
          title="Start with something you love"
          description="Add a product to your cart before checking out."
        />
      </div>
    );
  return (
    <div className="page-container">
      <div className="breadcrumbs">
        <Link to="/cart">Shopping cart</Link>
        <span>/</span>
        <span>Checkout</span>
      </div>
      <PageTitle eyebrow="ONE LAST THING" title="Make it yours" />
      <div className="checkout-layout">
        <section className="white-panel">
          <h2>
            <MapPin size={22} /> Where should we send your order?
          </h2>
          <p className="muted">
            Your delivery address will be saved with this order.
          </p>
          <ErrorNotice error={error} />
          {pending && !busy && (
            <div className="info-notice">
              Your last attempt may have reached the store. Retry below with the
              same details to avoid a duplicate, or{" "}
              <Link to="/orders">check your orders</Link>.
            </div>
          )}
          <form id="checkout-form" onSubmit={submit}>
            <fieldset disabled={busy || !!pending} className="form-grid">
              <div className="span-two">
                <Field
                  label="Street address"
                  name="shippingAddress"
                  value={address.shippingAddress}
                  onChange={(e) =>
                    setAddress({ ...address, shippingAddress: e.target.value })
                  }
                  required
                  minLength={5}
                  maxLength={200}
                  autoComplete="street-address"
                />
              </div>
              <Field
                label="City"
                name="shippingCity"
                value={address.shippingCity}
                onChange={(e) =>
                  setAddress({ ...address, shippingCity: e.target.value })
                }
                required
                minLength={2}
                maxLength={100}
                autoComplete="address-level2"
              />
              <Field
                label="State"
                name="shippingState"
                value={address.shippingState}
                onChange={(e) =>
                  setAddress({ ...address, shippingState: e.target.value })
                }
                required
                minLength={2}
                maxLength={50}
                autoComplete="address-level1"
              />
              <Field
                label="PIN code"
                name="shippingZipCode"
                value={address.shippingZipCode}
                onChange={(e) =>
                  setAddress({ ...address, shippingZipCode: e.target.value })
                }
                required
                minLength={5}
                maxLength={10}
                autoComplete="postal-code"
              />
            </fieldset>
            <div className="info-notice">
              <LockKeyhole size={18} />
              <span>
                This places an order. No payment is collected by this store.
              </span>
            </div>
          </form>
        </section>
        <aside className="white-panel order-summary">
          <h2>Review your order</h2>
          {pending ? (
            <p className="muted">
              Retrying your previously submitted order with its original items
              and address. The store will return the existing order if it was
              already placed.
            </p>
          ) : (
            <>
              {cart.map((p) => (
                <div key={p.id}>
                  <span>
                    {p.name} × {p.quantity}
                  </span>
                  <strong>{money(Number(p.price) * p.quantity)}</strong>
                </div>
              ))}
              <hr />
              <div className="summary-total">
                <span>Estimated total</span>
                <strong>{money(total)}</strong>
              </div>
            </>
          )}
          <button
            type="submit"
            form="checkout-form"
            className="button button-yellow"
            disabled={busy}
          >
            {busy
              ? "Placing your order…"
              : pending
                ? "Retry order safely"
                : "Place your order"}
            {!busy && <ArrowRight size={16} />}
          </button>
          <small>
            Final prices and availability are confirmed by the store.
          </small>
        </aside>
      </div>
    </div>
  );
}
