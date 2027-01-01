import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Headphones,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  ShoppingBag,
  SlidersHorizontal,
} from "lucide-react";
import { api } from "../lib/api";
import { catalogQuery, money } from "../lib/catalog";
import { useStore } from "../state";
import {
  ProductCard,
  ProductImage,
  ErrorNotice,
  Loading,
  EmptyState,
  Quantity,
  Pagination,
  useResource,
} from "../components";

const departments = [
  {
    name: "Electronics",
    title: "Plug into a better everyday",
    image: "tech",
    query: "Electronics",
  },
  {
    name: "Home & Living",
    title: "Little things. Lovely spaces.",
    image: "home",
    query: "Home",
  },
  {
    name: "Fashion",
    title: "Find your everyday style",
    image: "fashion",
    query: "Fashion",
  },
  {
    name: "Books",
    title: "Your next chapter starts here",
    image: "books",
    query: "Books",
  },
];
export function Home() {
  const { categories, user, setAssistantOpen } = useStore();
  const { data, error, loading, reload } = useResource(() =>
    api("/products?page=0&size=8&sort=id&direction=desc"),
  );
  const categoryLink = (name) => {
    const c = categories.find((c) =>
      c.name.toLowerCase().includes(name.toLowerCase()),
    );
    return c ? `/products?categoryId=${c.id}` : "/products";
  };
  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <div className="hero-kicker">
            <span /> SMALL FINDS. BIG POSSIBILITIES.
          </div>
          <h1>
            A fresh start.
            <br />
            An everyday upgrade.
          </h1>
          <p>
            From your first coffee to your favourite playlist.
            <br />
            Find the little things that make life better.
          </p>
          <Link to="/products" className="button hero-button">
            Find your next favourite <ArrowRight size={18} />
          </Link>
          <div className="hero-note">Thoughtful finds. All in one place.</div>
        </div>
        <div className="hero-photo">
          <img
            src="/images/hero.jpg"
            alt="A thoughtfully arranged everyday workspace"
          />
          <div className="hero-photo-label">
            <Headphones size={21} />
            <div>
              <small>MAKE ROOM FOR YOUR FAVOURITES</small>
              <strong>A little more you.</strong>
            </div>
          </div>
        </div>
        <div className="hero-dots">
          <span className="active" />
          <span />
          <span />
        </div>
      </section>
      <div className="home-content">
        <section className="department-grid" aria-label="Shop by department">
          {departments.map((d) => (
            <Link
              className="department-card"
              key={d.name}
              to={categoryLink(d.query)}
            >
              <h2>{d.name}</h2>
              <p>{d.title}</p>
              <div className="department-image">
                <img
                  src={`/images/${d.image}.jpg`}
                  alt={`${d.name} collection`}
                  loading="lazy"
                />
              </div>
              <span>
                Explore the collection <ArrowUpRight size={17} />
              </span>
            </Link>
          ))}
        </section>
        <section className="section-panel">
          <div className="section-heading">
            <div>
              <div className="eyebrow">A LITTLE INSPIRATION</div>
              <h2>Fresh finds for your everyday</h2>
            </div>
            <Link to="/products">
              Explore all products <ArrowRight size={16} />
            </Link>
          </div>
          <ErrorNotice error={error} onRetry={reload} />
          {loading ? (
            <div className="skeleton-grid">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="skeleton-card" />
              ))}
            </div>
          ) : data?.content?.length ? (
            <div className="product-grid home-products">
              {data.content.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            !error && (
              <EmptyState
                title="Good things are on their way"
                description="New products will appear here as they join the store."
              />
            )
          )}
        </section>
        <section className="discovery-banner">
          <div>
            <div className="eyebrow">YOUR SPACE. YOUR PACE.</div>
            <h2>
              Small details.
              <br />A whole new feeling.
            </h2>
            <p>Make your corner of the world feel more like you.</p>
            <Link to={categoryLink("Home")} className="text-link">
              Discover home & living <ArrowRight size={18} />
            </Link>
          </div>
          <img
            src="/images/home.jpg"
            alt="A calm, welcoming living space"
            loading="lazy"
          />
        </section>
        <section className="assistant-promo">
          <div className="sparkle-box">
            <Sparkles size={28} />
          </div>
          <div>
            <div className="eyebrow">A LITTLE HELP, WHEN YOU NEED IT</div>
            <h2>Your orders. Just ask.</h2>
            <p>Order updates and recent purchases, one conversation away.</p>
          </div>
          <button
            className="button button-outline"
            onClick={() => setAssistantOpen(true)}
          >
            Meet your assistant <ArrowRight size={17} />
          </button>
        </section>
        {!user && (
          <section className="signin-strip">
            <h3>Make yourself at home</h3>
            <p>
              Sign in to keep track of your orders and your next great find.
            </p>
            <Link className="button button-yellow" to="/login">
              Sign in
            </Link>
            <small>
              New here? <Link to="/register">Create your account</Link>
            </small>
          </section>
        )}
      </div>
    </>
  );
}

export function Catalog() {
  const [params, setParams] = useSearchParams();
  const { categories } = useStore();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const keyword = params.get("keyword") || "",
    categoryId = params.get("categoryId") || "";
  const page = Math.max(0, Number(params.get("page")) || 0);
  const sortOption = params.get("order") || "newest";
  const sortOptions = {
    newest: ["id", "desc"],
    priceAsc: ["price", "asc"],
    priceDesc: ["price", "desc"],
    name: ["name", "asc"],
  };
  const [sort, direction] = sortOptions[sortOption] || sortOptions.newest;
  const { data, error, loading, reload } = useResource(
    () =>
      api(
        `/products?${catalogQuery({ keyword, categoryId, page, sort, direction })}`,
      ),
    [keyword, categoryId, page, sort, direction],
  );
  const selectedCategory = categories.find((c) => String(c.id) === categoryId);
  function change(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    if (key === "categoryId") next.delete("keyword");
    setParams(next);
  }
  return (
    <div className="page-container">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <ChevronRight size={13} />
        <span>
          {keyword
            ? "Search results"
            : selectedCategory?.name || "All products"}
        </span>
      </div>
      <div className="catalog-heading">
        <div>
          <div className="eyebrow">FIND YOUR NEXT FAVOURITE</div>
          <h1>
            {keyword
              ? `Results for “${keyword}”`
              : selectedCategory?.name || "Explore the store"}
          </h1>
          <p>
            {loading
              ? "Finding products…"
              : `${data?.totalElements || 0} products to discover`}
          </p>
        </div>
        <label className="sort-select">
          Sort by{" "}
          <select
            aria-label="Sort products"
            value={sortOption}
            onChange={(e) => change("order", e.target.value)}
          >
            <option value="newest">Newest arrivals</option>
            <option value="priceAsc">Price: low to high</option>
            <option value="priceDesc">Price: high to low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </label>
      </div>
      <button
        className="mobile-filter button button-outline"
        onClick={() => setFiltersOpen(!filtersOpen)}
      >
        <SlidersHorizontal size={17} /> Departments
      </button>
      <div className="catalog-layout">
        <aside className={`catalog-sidebar ${filtersOpen ? "open" : ""}`}>
          <h3>Shop by department</h3>
          <button
            className={!categoryId && !keyword ? "selected" : ""}
            onClick={() => {
              setParams({});
              setFiltersOpen(false);
            }}
          >
            All products <ChevronRight size={14} />
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              className={categoryId === String(c.id) ? "selected" : ""}
              onClick={() => {
                change("categoryId", c.id);
                setFiltersOpen(false);
              }}
            >
              {c.name}
              <ChevronRight size={14} />
            </button>
          ))}
          <div className="sidebar-note">
            <ShoppingBag size={28} />
            <h4>Find your kind of everyday</h4>
            <p>
              Browse a little.
              <br />
              Discover something you love.
            </p>
          </div>
        </aside>
        <section className="catalog-results">
          <ErrorNotice error={error} onRetry={reload} />
          {loading ? (
            <Loading />
          ) : data?.content?.length ? (
            <>
              <div className="product-grid">
                {data.content.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <Pagination
                page={page}
                totalPages={data.totalPages}
                onChange={(p) => {
                  change("page", String(p));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </>
          ) : (
            !error && (
              <EmptyState
                icon={Search}
                title="No finds just yet"
                description="Try a different search or explore another department."
              />
            )
          )}
        </section>
      </div>
    </div>
  );
}

export function Product() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useStore();
  const [quantity, setQuantity] = useState(1);
  useEffect(() => setQuantity(1), [id]);
  const {
    data: product,
    error,
    loading,
    reload,
  } = useResource(() => api(`/products/${id}`), [id]);
  if (loading) return <Loading text="Opening your find…" />;
  if (error)
    return (
      <div className="page-container">
        <ErrorNotice error={error} onRetry={reload} />
        <Link to="/products">Back to products</Link>
      </div>
    );
  return (
    <div className="page-container">
      <div className="breadcrumbs">
        <Link to="/products">All products</Link>
        <ChevronRight size={13} />
        <Link to={`/products?categoryId=${product.categoryId}`}>
          {product.categoryName}
        </Link>
        <ChevronRight size={13} />
        <span>{product.name}</span>
      </div>
      <div className="product-detail">
        <div className="detail-gallery">
          <ProductImage product={product} />
          <small>
            Illustrative image · See description for product details
          </small>
        </div>
        <div className="detail-copy">
          <Link
            className="text-link"
            to={`/products?categoryId=${product.categoryId}`}
          >
            Explore {product.categoryName}
          </Link>
          <h1>{product.name}</h1>
          <p className="detail-description">
            {product.description ||
              "A thoughtful addition to your everyday essentials."}
          </p>
          <hr />
          <div className="detail-price">{money(product.price)}</div>
          <p className={`stock ${product.stockQuantity ? "" : "out"}`}>
            {product.stockQuantity
              ? `${product.stockQuantity} available in stock`
              : "Currently unavailable"}
          </p>
          <div className="product-benefits">
            <div>
              <ShieldCheck size={24} />
              <span>
                Account-protected
                <br />
                checkout
              </span>
            </div>
            <div>
              <PackageCheck size={24} />
              <span>
                Track your
                <br />
                order status
              </span>
            </div>
          </div>
          <h3>About this item</h3>
          <p>
            {product.description ||
              "Product details will be added by the store."}
          </p>
        </div>
        <aside className="purchase-box">
          <div className="detail-price">{money(product.price)}</div>
          <p>Ready for your everyday.</p>
          {product.stockQuantity > 0 ? (
            <>
              <span className="stock">In stock</span>
              <label>Quantity</label>
              <Quantity
                value={quantity}
                max={product.stockQuantity}
                onChange={setQuantity}
              />
              <button
                className="button button-yellow"
                onClick={() => addToCart(product, quantity)}
              >
                Add to cart
              </button>
              <button
                className="button button-orange"
                onClick={() => {
                  addToCart(product, quantity);
                  navigate("/cart");
                }}
              >
                Buy now
              </button>
            </>
          ) : (
            <button className="button" disabled>
              Out of stock
            </button>
          )}
          <small>
            <ShieldCheck size={14} /> Your order, in your account
          </small>
        </aside>
      </div>
    </div>
  );
}
