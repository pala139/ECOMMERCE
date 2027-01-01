import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Package,
  Sparkles,
} from "lucide-react";
import { api } from "../lib/api";
import { date, money, statusLabels } from "../lib/catalog";
import { useStore } from "../state";
import {
  ErrorNotice,
  Loading,
  EmptyState,
  PageTitle,
  Pagination,
  ProductImage,
  useResource,
} from "../components";

export function Orders() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(0, Number(params.get("page")) || 0);
  const { data, error, loading, reload } = useResource(
    () => api(`/orders?page=${page}&size=10`, { auth: true }),
    [page],
  );
  return (
    <div className="page-container orders-page">
      <PageTitle eyebrow="ALL YOUR FINDS, IN ONE PLACE" title="Your orders">
        <Link to="/products" className="text-link">
          Keep exploring <ArrowRight size={16} />
        </Link>
      </PageTitle>
      <ErrorNotice error={error} onRetry={reload} />
      {loading ? (
        <Loading text="Finding your orders…" />
      ) : data?.content?.length ? (
        <>
          <p className="muted">{data.totalElements} orders</p>
          <div className="orders-list">
            {data.content.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={data.totalPages}
            onChange={(p) => setParams({ page: p })}
          />
        </>
      ) : (
        !error && (
          <EmptyState
            title="Your story starts with your first order"
            description="Your purchases and order updates will live right here."
          />
        )
      )}
    </div>
  );
}
function OrderCard({ order }) {
  return (
    <article className="order-card">
      <div className="order-card-meta">
        <div>
          <small>ORDER PLACED</small>
          <span>{date(order.createdAt)}</span>
        </div>
        <div>
          <small>TOTAL</small>
          <span>{money(order.totalAmount)}</span>
        </div>
        <div className="order-number">
          <small>ORDER #{order.id}</small>
          <Link to={`/orders/${order.id}`}>
            View order details <ArrowRight size={13} />
          </Link>
        </div>
      </div>
      <div className="order-card-body">
        <div className={`status-badge ${order.status.toLowerCase()}`}>
          {statusLabels[order.status]}
        </div>
        {order.items.map((item) => (
          <div className="order-product" key={item.id}>
            <Link to={`/products/${item.productId}`}>
              <ProductImage product={{ name: item.productName }} />
            </Link>
            <div>
              <Link to={`/products/${item.productId}`}>{item.productName}</Link>
              <p className="muted">
                Quantity: {item.quantity} · {money(item.priceAtPurchase)} each
              </p>
            </div>
            <strong>{money(item.subtotal)}</strong>
          </div>
        ))}
      </div>
    </article>
  );
}
export function OrderDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { setAssistantOpen } = useStore();
  const {
    data: order,
    error,
    loading,
    reload,
  } = useResource(() => api(`/orders/${id}`, { auth: true }), [id]);
  if (loading) return <Loading text="Opening your order…" />;
  if (error)
    return (
      <div className="page-container">
        <ErrorNotice error={error} onRetry={reload} />
        <Link to="/orders">Back to your orders</Link>
      </div>
    );
  const steps = ["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED"];
  const current = steps.indexOf(order.status);
  return (
    <div className="page-container orders-page">
      <div className="breadcrumbs">
        <Link to="/orders">Your orders</Link>
        <span>/</span>
        <span>Order #{order.id}</span>
      </div>
      {params.has("placed") && (
        <div className="success-notice">
          <CheckCircle2 size={28} />
          <div>
            <strong>It’s yours. Your order has been placed!</strong>
            <p>You can follow its progress right here.</p>
          </div>
        </div>
      )}
      <PageTitle
        eyebrow={`PLACED ON ${date(order.createdAt).toUpperCase()}`}
        title={`Order #${order.id}`}
      >
        <button
          className="button button-outline"
          onClick={() => setAssistantOpen(true)}
        >
          <Sparkles size={17} /> Ask about this order
        </button>
      </PageTitle>
      <section className="white-panel order-progress">
        {order.status === "CANCELLED" ? (
          <div className="status-badge cancelled">Order cancelled</div>
        ) : (
          <div className="progress-steps">
            {steps.map((status, index) => (
              <div key={status} className={index <= current ? "complete" : ""}>
                <span>
                  {index <= current ? <Check size={18} /> : index + 1}
                </span>
                <strong>{statusLabels[status]}</strong>
              </div>
            ))}
          </div>
        )}
        <p className="muted">
          Status updates appear here as your order progresses.
        </p>
      </section>
      <div className="checkout-layout">
        <OrderCard order={order} />
        <aside className="white-panel">
          <h3>Delivery address</h3>
          <p className="address">
            {order.shippingAddress}
            <br />
            {order.shippingCity}, {order.shippingState}
            <br />
            {order.shippingZipCode}
          </p>
          <hr />
          <h3>Order total</h3>
          <div className="detail-price">{money(order.totalAmount)}</div>
          <p className="muted">No payment was collected by this store.</p>
        </aside>
      </div>
    </div>
  );
}
