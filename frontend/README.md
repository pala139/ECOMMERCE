# ApnaCart storefront

A responsive React storefront with an Amazon-inspired shopping layout and distinct
ApnaCart branding. It connects to the Spring Boot APIs in this repository.

## Start

With Docker Desktop running, from the repository root:

```sh
docker compose up --build -d
```

Open **http://localhost:3001**. The API remains at **http://localhost:8080**.
Keep the Windows Ollama application running to use the order assistant.

For frontend development with an already running backend:

```sh
cd frontend
npm ci
npm run dev
```

The dev server uses port 3001. Stop the Docker frontend first if it occupies that port:
`docker compose stop frontend`. Vite proxies `/api` to localhost:8080. Set `API_TARGET`
to change that target. The production Nginx container proxies `/api` to the `api`
Compose service. Deep links such as `/orders/1` work on refresh.

## Supported flows

- Homepage, paginated catalog, keyword search, category browsing and sorting.
- Product detail, stock-aware cart quantities and browser-persisted cart.
- Registration, login, profile and delivery address updates, logout and expired sessions.
- Checkout, order history and individual order details.
- Admin category/product creation and order status updates.
- Read-only authenticated order assistant.

The UI gets the user's role from `/users/profile`. Admin visibility is a convenience;
Spring Security still enforces all permissions. Promote your own registered local
account through the existing SQL procedure in the root README.

JWTs are stored in **sessionStorage** and attached only to protected API requests.
Cart data is stored in **localStorage**. Shipping details for an unresolved checkout
are stored in **sessionStorage** until a confirmed response or logout. Retrying an
ambiguous checkout reuses the original idempotency key and payload, including after
a page reload. The backend remains authoritative for pricing, ownership and stock.

## Scope

No payment, review, wishlist, promotion or delivery-estimate APIs exist, so the UI
does not fabricate these features. The cart is browser-local because the backend
does not expose cart endpoints. Search and category filters are mutually exclusive
in the existing API; choosing a department clears the keyword.

Product photos are **illustrative**, selected by name/category, because product
records do not contain image URLs. The product detail page labels them accordingly.
Actual product photography would require extending the product data model.
The chat panel displays messages within the current session, but each model request
is independent. Include an order ID in each specific question.

## Optional sample catalog

`demo-catalog.sql` inserts 16 sample products and any missing departments. It does
not overwrite existing data and can be run again without duplicating names.
From PowerShell at the repository root:

```powershell
Get-Content frontend/demo-catalog.sql -Raw | docker compose exec -T mysql sh -c 'MYSQL_PWD=$MYSQL_PASSWORD exec mysql -u $MYSQL_USER $MYSQL_DATABASE'
```

If category caching is enabled, allow its two-minute TTL to expire after direct SQL
inserts. This seed is deliberately separate from Flyway production migrations.

## Verification

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Browser tests use intercepted API responses for repeatability and never modify the
real database. They cover login/registration, profile, catalog filtering, checkout
retry identity across reload, orders, admin operations, assistant, errors and mobile
layout. Real backend smoke checks should be run separately.

## Visual assets

Illustrative photos are stored locally under `public/images`, sourced from Unsplash:

| File | Source photo |
| --- | --- |
| hero.jpg | https://images.unsplash.com/photo-1498049794561-7780e7231661 |
| headphones.jpg | https://images.unsplash.com/photo-1546435770-a3e426bf472b |
| tech.jpg | https://images.unsplash.com/photo-1496181133206-80ce9b88a853 |
| home.jpg | https://images.unsplash.com/photo-1600210492486-724fe5c67fb0 |
| fashion.jpg | https://images.unsplash.com/photo-1445205170230-053b83016050 |
| books.jpg | https://images.unsplash.com/photo-1495446815901-a7297e633e8d |
| shoes.jpg | https://images.unsplash.com/photo-1542291026-7eec264c27ff |
| watch.jpg | https://images.unsplash.com/photo-1524805444758-089113d48a6d |
| essentials.jpg | https://images.unsplash.com/photo-1514228742587-6b1558fcca3d |

DM Sans and Manrope load from Google Fonts with system fallbacks. Icons use Lucide.
ApnaCart is an independent portfolio storefront, not affiliated with Amazon.
