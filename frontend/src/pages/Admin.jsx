import { useState } from "react";
import { Link } from "react-router-dom";
import { FolderPlus, PackagePlus, RefreshCw, ShieldCheck } from "lucide-react";
import { useStore } from "../state";
import { api } from "../lib/api";
import { money, statusLabels, nextStatuses } from "../lib/catalog";
import { EmptyState, ErrorNotice, Field, PageTitle } from "../components";

export function Admin() {
  const { user, categories, refreshCategories, setToast } = useStore();
  const [tab, setTab] = useState("product"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [result, setResult] = useState(null);
  if (user.role !== "ADMIN")
    return (
      <div className="page-container">
        <EmptyState
          icon={ShieldCheck}
          title="Store management"
          description="This space is available to store administrators."
        />
      </div>
    );
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError("");
    setResult(null);
    try {
      if (tab === "category") {
        const data = await api("/categories", {
          method: "POST",
          auth: true,
          body: values,
        });
        await refreshCategories();
        setToast(`${data.name} category created`);
        form.reset();
      } else if (tab === "product") {
        const data = await api("/products", {
          method: "POST",
          auth: true,
          body: {
            ...values,
            price: Number(values.price),
            stockQuantity: Number(values.stockQuantity),
            categoryId: Number(values.categoryId),
          },
        });
        setResult(data);
        setToast("Product added to the store.");
        form.reset();
      } else {
        const data = await api(`/orders/${values.id}/status`, {
          method: "PUT",
          auth: true,
          body: { status: values.status },
        });
        setResult(data);
        setToast("Order status updated.");
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page-container admin-page">
      <PageTitle eyebrow="BEHIND THE COUNTER" title="Manage your store">
        <span className="admin-badge">
          <ShieldCheck size={16} /> Administrator
        </span>
      </PageTitle>
      <div className="admin-tabs" role="tablist">
        {[
          ["product", "Add a product", PackagePlus],
          ["category", "Add a category", FolderPlus],
          ["status", "Update an order", RefreshCw],
        ].map(([key, label, Icon]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            onClick={() => {
              setTab(key);
              setError("");
              setResult(null);
            }}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </div>
      <section className="white-panel admin-form">
        <h2>
          {tab === "product"
            ? "Something new for the shelves"
            : tab === "category"
              ? "Give your collection a home"
              : "Keep your customer in the loop"}
        </h2>
        <p className="muted">
          {tab === "product"
            ? "Create a product with its price, stock and department."
            : tab === "category"
              ? "Organise your products into a new department."
              : "Enter the order ID and choose its next status."}
        </p>
        <ErrorNotice error={error} />
        <form key={tab} className="form-grid" onSubmit={submit}>
          {tab === "product" ? (
            <>
              <div className="span-two">
                <Field
                  label="Product name"
                  name="name"
                  required
                  minLength={2}
                  maxLength={200}
                />
              </div>
              <label className="field span-two">
                <span>Description</span>
                <textarea name="description" maxLength={1000} rows={3} />
              </label>
              <Field
                label="Price (₹)"
                name="price"
                type="number"
                min="0.01"
                max="999999999.99"
                step="0.01"
                required
              />
              <Field
                label="Available quantity"
                name="stockQuantity"
                type="number"
                min="0"
                max="100000"
                step="1"
                required
              />
              <label className="field span-two">
                <span>Category</span>
                <select name="categoryId" defaultValue="" required>
                  <option value="" disabled>
                    Choose a category
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              {!categories.length && (
                <p className="muted span-two">
                  Create a category first, then add your product.
                </p>
              )}
            </>
          ) : tab === "category" ? (
            <>
              <div className="span-two">
                <Field
                  label="Category name"
                  name="name"
                  required
                  maxLength={100}
                />
              </div>
              <label className="field span-two">
                <span>Description</span>
                <textarea name="description" rows={3} maxLength={255} />
              </label>
            </>
          ) : (
            <>
              <Field
                label="Order ID"
                name="id"
                type="number"
                min="1"
                step="1"
                required
              />
              <label className="field">
                <span>New status</span>
                <select name="status" defaultValue="CONFIRMED">
                  {["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"].map(
                    (s) => (
                      <option key={s} value={s}>
                        {statusLabels[s]}
                      </option>
                    ),
                  )}
                </select>
              </label>
              <div className="info-notice span-two">
                Orders move from placed → confirmed → shipped → delivered.
                Cancellation is available before shipping and restores stock.
              </div>
            </>
          )}
          <div className="form-actions span-two">
            <button
              className="button button-yellow"
              disabled={busy || (tab === "product" && !categories.length)}
            >
              {busy
                ? "Saving…"
                : tab === "status"
                  ? "Update status"
                  : tab === "product"
                    ? "Add product"
                    : "Create category"}
            </button>
          </div>
        </form>
        {result && (
          <div className="success-notice">
            {tab === "product" ? (
              <span>
                <strong>{result.name}</strong> is live.{" "}
                <Link to={`/products/${result.id}`}>View product →</Link>
              </span>
            ) : (
              <div>
                <strong>
                  Order #{result.id}: {statusLabels[result.status]}
                </strong>
                <p>Total: {money(result.totalAmount)}</p>
                <small>
                  {nextStatuses[result.status]?.length
                    ? `Next available statuses: ${nextStatuses[result.status].map((s) => statusLabels[s]).join(", ")}`
                    : "This order is complete. No further status changes are available."}
                </small>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
