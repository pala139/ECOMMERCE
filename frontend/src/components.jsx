import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronDown,
  MapPin,
  Menu,
  Package,
  Search,
  ShoppingCart,
  Sparkles,
  X,
  AlertCircle,
  Plus,
  Minus,
  LogOut,
  UserRound,
  LayoutDashboard,
  ChevronRight,
} from "lucide-react";
import { useStore } from "./state";
import { money, productImage } from "./lib/catalog";

export function Logo({ light = false }) {
  return (
    <Link
      to="/"
      className={`logo ${light ? "light" : ""}`}
      aria-label="ApnaCart home"
    >
      apna<span>cart</span>
      <small>.in</small>
      <i />
    </Link>
  );
}
export function Header() {
  const { user, cart, categories, logout, setAssistantOpen } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [search, setSearch] = useState("");
  const [menu, setMenu] = useState(false);
  const [category, setCategory] = useState("");
  useEffect(() => {
    setSearch(params.get("keyword") || "");
    setCategory(params.get("categoryId") || "");
    setMenu(false);
  }, [location.pathname, location.search]);
  useEffect(() => {
    const key = (event) => {
      if (event.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const trap = (event) => {
      if (event.key !== "Tab") return;
      const controls = [
        ...document.querySelectorAll(".menu-drawer a, .menu-drawer button"),
      ];
      const first = controls[0],
        last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", trap);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", trap);
      previousFocus?.focus();
    };
  }, [menu]);
  function submit(event) {
    event.preventDefault();
    const query = new URLSearchParams();
    if (search.trim()) query.set("keyword", search.trim());
    else if (category) query.set("categoryId", category);
    navigate(`/products?${query}`);
  }
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="header">
        <div className="header-main">
          <Logo light />
          <Link
            to={user ? "/profile" : "/login"}
            className="delivery header-link"
          >
            <MapPin size={21} />
            <span>
              <small>Deliver to {user?.name?.split(" ")[0] || "you"}</small>
              <strong>{user?.city || "Choose your address"}</strong>
            </span>
          </Link>
          <form className="search-bar" onSubmit={submit} role="search">
            <label className="sr-only" htmlFor="search-category">
              Browse category when search is empty
            </label>
            <select
              id="search-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="store-search">
              Search products
            </label>
            <input
              id="store-search"
              placeholder="Search ApnaCart.in"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button aria-label="Search">
              <Search size={24} />
            </button>
          </form>
          <span className="locale">
            <span>🇮🇳</span> EN
          </span>
          <Link
            to={user ? "/profile" : "/login"}
            className="header-link account-link"
          >
            <small>Hello, {user?.name?.split(" ")[0] || "sign in"}</small>
            <strong>
              Account <ChevronDown size={12} />
            </strong>
          </Link>
          <Link to="/orders" className="header-link orders-link">
            <small>Your purchases</small>
            <strong>Orders</strong>
          </Link>
          <Link
            to="/cart"
            className="cart-link"
            aria-label={`Cart, ${cart.reduce((n, p) => n + p.quantity, 0)} items`}
          >
            <span className="cart-icon">
              <ShoppingCart size={32} />
              <b>{cart.reduce((n, p) => n + p.quantity, 0)}</b>
            </span>
            <strong>Cart</strong>
          </Link>
        </div>
        <nav className="nav-bar" aria-label="Main navigation">
          <button className="all-menu" onClick={() => setMenu(true)}>
            <Menu size={20} /> All
          </button>
          <NavLink to="/products">Shop all</NavLink>
          {categories.slice(0, 5).map((c) => (
            <Link key={c.id} to={`/products?categoryId=${c.id}`}>
              {c.name}
            </Link>
          ))}
          <Link to="/orders">Your orders</Link>
          <button
            className="nav-assistant"
            onClick={() => setAssistantOpen(true)}
          >
            <Sparkles size={15} /> Meet your shopping assistant{" "}
            <ArrowRight size={15} />
          </button>
        </nav>
      </header>
      {menu && (
        <div className="drawer-backdrop" onClick={() => setMenu(false)}>
          <aside
            className="menu-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Browse store"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-title">
              <UserRound />
              <strong>Hello, {user?.name?.split(" ")[0] || "welcome"}</strong>
              <button
                autoFocus
                aria-label="Close menu"
                onClick={() => setMenu(false)}
              >
                <X />
              </button>
            </div>
            <h3>Shop by department</h3>
            <Link to="/products">
              All products <ChevronRight size={16} />
            </Link>
            {categories.map((c) => (
              <Link key={c.id} to={`/products?categoryId=${c.id}`}>
                {c.name}
                <ChevronRight size={16} />
              </Link>
            ))}
            <hr />
            <h3>Your ApnaCart</h3>
            <Link to="/profile">
              <UserRound size={18} /> Your account
            </Link>
            <Link to="/orders">
              <Package size={18} /> Your orders
            </Link>
            {user?.role === "ADMIN" && (
              <Link to="/admin">
                <LayoutDashboard size={18} /> Manage store
              </Link>
            )}
            {user ? (
              <button
                onClick={() => {
                  logout();
                  setMenu(false);
                }}
              >
                <LogOut size={18} /> Sign out
              </button>
            ) : (
              <Link to="/login">Sign in</Link>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
export function Footer() {
  return (
    <footer>
      <button
        className="back-top"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      >
        Back to top
      </button>
      <div className="footer-body">
        <div>
          <Logo light />
          <p>
            A little of everything.
            <br />
            All for you.
          </p>
        </div>
        <div>
          <h4>Make yourself at home</h4>
          <Link to="/products">Explore the store</Link>
          <Link to="/cart">Your shopping cart</Link>
        </div>
        <div>
          <h4>Your account</h4>
          <Link to="/profile">Profile & address</Link>
          <Link to="/orders">Track your orders</Link>
        </div>
        <div>
          <h4>A simpler way to shop</h4>
          <p>
            Discover your next everyday favourite.
            <br />
            Made for browsing, built around you.
          </p>
        </div>
      </div>
      <div className="footer-bottom">
        © {new Date().getFullYear()} ApnaCart{" "}
        <span>
          Independent portfolio storefront · Not affiliated with Amazon
        </span>
      </div>
    </footer>
  );
}
export function ProductImage({ product, ...props }) {
  return (
    <img
      src={productImage(product)}
      alt={`${product.name} — illustrative image`}
      loading="lazy"
      onError={(e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = "/favicon.svg";
      }}
      {...props}
    />
  );
}
export function ProductCard({ product }) {
  const { addToCart } = useStore();
  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`} className="product-image">
        <ProductImage product={product} />
        <span className="product-tag">
          {product.categoryName || "Everyday finds"}
        </span>
      </Link>
      <div className="product-info">
        <Link to={`/products/${product.id}`} className="product-name">
          {product.name}
        </Link>
        <p className="product-description">
          {product.description || "A new addition to your everyday."}
        </p>
        <div className="product-price">{money(product.price)}</div>
        <div className={`stock ${product.stockQuantity ? "" : "out"}`}>
          {product.stockQuantity ? (
            <>
              <span /> In stock
            </>
          ) : (
            "Currently unavailable"
          )}
        </div>
        <button
          className="button button-yellow compact"
          onClick={() => addToCart(product)}
          disabled={!product.stockQuantity}
        >
          <Plus size={15} /> Add to cart
        </button>
      </div>
    </article>
  );
}
export function ErrorNotice({ error, onRetry }) {
  return error ? (
    <div className="error-notice" role="alert">
      <AlertCircle size={19} />
      <span>{typeof error === "string" ? error : error.message}</span>
      {onRetry && <button onClick={onRetry}>Try again</button>}
    </div>
  ) : null;
}
export function Loading({ text = "Finding your next favourite…" }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" />
      {text}
    </div>
  );
}
export function EmptyState({
  title,
  description,
  action = "Explore the store",
  to = "/products",
  icon: Icon = Package,
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon size={34} />
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
      <Link className="button button-yellow" to={to}>
        {action}
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}
export function Quantity({ value, max, onChange }) {
  return (
    <div className="quantity">
      <button
        aria-label="Decrease quantity"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
      >
        <Minus size={14} />
      </button>
      <span>{value}</span>
      <button
        aria-label="Increase quantity"
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
      >
        <Plus size={14} />
      </button>
    </div>
  );
}
export function Field({ label, id, ...props }) {
  return (
    <label className="field" htmlFor={id || props.name}>
      <span>{label}</span>
      <input id={id || props.name} {...props} />
    </label>
  );
}
export function PageTitle({ eyebrow, title, children }) {
  return (
    <div className="page-title">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
      </div>
      {children}
    </div>
  );
}
export function Toast() {
  const { toast } = useStore();
  return toast ? (
    <div className="toast" role="status">
      <Check size={18} />
      {toast}
    </div>
  ) : null;
}
export function Pagination({ page, totalPages, onChange }) {
  if (totalPages < 2) return null;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button disabled={page === 0} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span>
        Page {page + 1} of {totalPages}
      </span>
      <button
        disabled={page + 1 >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </nav>
  );
}
export function useResource(load, deps = []) {
  const [data, setData] = useState(null),
    [error, setError] = useState(null),
    [loading, setLoading] = useState(true),
    [revision, setRevision] = useState(0);
  const loader = useRef(load);
  loader.current = load;
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    loader
      .current()
      .then((value) => {
        if (active) setData(value);
      })
      .catch((e) => {
        if (active) setError(e);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [...deps, revision]);
  return {
    data,
    error,
    loading,
    reload: () => setRevision((n) => n + 1),
    setData,
  };
}
