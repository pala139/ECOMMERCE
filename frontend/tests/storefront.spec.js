import { test, expect } from "@playwright/test";

const categories = [
  { id: 1, name: "Electronics" },
  { id: 2, name: "Home & Living" },
  { id: 3, name: "Fashion" },
  { id: 4, name: "Books" },
];
const products = [
  {
    id: 1,
    name: "Wireless Headphones",
    description: "Your favourite playlist, everywhere.",
    price: 2499,
    stockQuantity: 8,
    categoryId: 1,
    categoryName: "Electronics",
  },
  {
    id: 2,
    name: "Everyday Notebook",
    description: "Make room for your next idea.",
    price: 349,
    stockQuantity: 12,
    categoryId: 4,
    categoryName: "Books",
  },
];
const profile = {
  id: 7,
  name: "Test Customer",
  email: "customer@example.test",
  role: "CUSTOMER",
  address: "12 Green Street",
  city: "Hyderabad",
  state: "Telangana",
  zipCode: "500001",
};
const order = {
  id: 42,
  orderNumber: "ORD-test",
  status: "PENDING",
  totalAmount: 2499,
  createdAt: "2027-01-01T10:00:00",
  shippingAddress: "12 Green Street",
  shippingCity: "Hyderabad",
  shippingState: "Telangana",
  shippingZipCode: "500001",
  items: [
    {
      id: 1,
      productId: 1,
      productName: "Wireless Headphones",
      quantity: 1,
      priceAtPurchase: 2499,
      subtotal: 2499,
    },
  ],
};

async function setup(
  page,
  { signedIn = false, role = "CUSTOMER", checkoutFailure = false } = {},
) {
  const requests = [];
  let attempts = 0;
  let currentProfile = { ...profile, role };
  if (signedIn)
    await page.addInitScript(() =>
      sessionStorage.setItem("apnacart.session", "test-token"),
    );
  await page.route("**/api/**", async (route) => {
    const request = route.request(),
      url = new URL(request.url()),
      path = url.pathname.replace("/api", "");
    const method = request.method();
    const body = method !== "GET" ? request.postDataJSON() : null;
    requests.push({
      path,
      search: url.search,
      method,
      body,
      headers: request.headers(),
    });
    const respond = (json, status = 200) => route.fulfill({ status, json });
    if (path === "/categories")
      return respond(
        method === "POST" ? { id: 5, ...body } : categories,
        method === "POST" ? 201 : 200,
      );
    if (path === "/products" && method === "POST")
      return respond({ id: 3, ...body }, 201);
    if (path === "/products")
      return respond({
        content: products,
        page: 0,
        size: 12,
        totalElements: 2,
        totalPages: 1,
      });
    if (path.startsWith("/products/"))
      return respond(
        products.find((p) => String(p.id) === path.split("/").at(-1)) ||
          products[0],
      );
    if (path === "/auth/login" || path === "/auth/register")
      return respond({
        token: "test-token",
        email: profile.email,
        name: profile.name,
        userId: 7,
      });
    if (path === "/users/profile") {
      if (method === "PUT") currentProfile = { ...currentProfile, ...body };
      return respond(currentProfile);
    }
    if (path === "/orders" && method === "POST") {
      attempts++;
      if (checkoutFailure && attempts === 1)
        return route.abort("connectionfailed");
      return respond(order, 201);
    }
    if (path === "/orders")
      return respond({
        content: [order],
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
      });
    if (path.endsWith("/status"))
      return respond({ ...order, status: body.status });
    if (path.startsWith("/orders/")) return respond(order);
    if (path === "/assistant/chat")
      return respond({
        reply: "Your order 42 is pending. Your total is ₹2,499.",
      });
    return respond({ message: "Not found" }, 404);
  });
  return requests;
}

test("storefront renders products and has working search and category navigation", async ({
  page,
}) => {
  const requests = await setup(page);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "A fresh start. An everyday upgrade." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Wireless Headphones", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Search products", { exact: true }).fill("headphones");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Results for “headphones”" }),
  ).toBeVisible();
  expect(
    requests.some(
      (r) =>
        r.path === "/products" &&
        r.search.includes("keyword=headphones") &&
        !r.search.includes("categoryId"),
    ),
  ).toBeTruthy();
  await page
    .getByRole("button", { name: "Home & Living", exact: true })
    .click();
  await expect(page).toHaveURL(/categoryId=2/);
  expect(new URL(page.url()).searchParams.has("keyword")).toBeFalsy();
});

test("registration, profile changes and order history work through APIs", async ({
  page,
}) => {
  const requests = await setup(page);
  await page.goto("/register");
  await page.getByLabel("Your name").fill("Test Customer");
  await page.getByLabel("Email address").fill("customer@example.test");
  await page.getByLabel("Password", { exact: true }).fill("LocalTest@123");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(page).toHaveURL("/");
  await page.goto("/profile");
  await page.getByLabel("City", { exact: true }).fill("Bengaluru");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toContainText("updated");
  expect(
    requests.find((r) => r.path === "/users/profile" && r.method === "PUT")
      ?.body.city,
  ).toBe("Bengaluru");
  await page.goto("/orders");
  await page.getByRole("link", { name: "View order details" }).click();
  await expect(page.getByRole("heading", { name: "Order #42" })).toBeVisible();
});

test("cart checkout safely retries an ambiguous response with the same key", async ({
  page,
}) => {
  const requests = await setup(page, { signedIn: true, checkoutFailure: true });
  await page.goto("/products/1");
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.getByRole("link", { name: "Cart, 1 items" }).click();
  await page.getByRole("link", { name: "Proceed to checkout" }).click();
  await page
    .getByRole("button", { name: "Place your order", exact: true })
    .click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByLabel("Street address")).toBeDisabled();
  // A reload must preserve the attempt, not generate a second purchase.
  await page.reload();
  await page.getByRole("button", { name: "Retry order safely" }).click();
  await expect(page).toHaveURL(/orders\/42\?placed=1/);
  await expect(
    page.getByText("It’s yours. Your order has been placed!"),
  ).toBeVisible();
  const posts = requests.filter(
    (r) => r.path === "/orders" && r.method === "POST",
  );
  expect(posts).toHaveLength(2);
  expect(posts[0].headers["idempotency-key"]).toBe(
    posts[1].headers["idempotency-key"],
  );
  expect(posts[0].body).toEqual(posts[1].body);
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem("apnacart.cart")),
    ),
  ).toEqual([]);
});

test("admin can create a category and product and update an order", async ({
  page,
}) => {
  const requests = await setup(page, { signedIn: true, role: "ADMIN" });
  await page.goto("/admin");
  await page.getByRole("tab", { name: "Add a category" }).click();
  await page.getByLabel("Category name").fill("Stationery");
  await page.getByRole("button", { name: "Create category" }).click();
  await expect(page.getByRole("status")).toContainText("created");
  await page.getByRole("tab", { name: "Add a product" }).click();
  await page.getByLabel("Product name").fill("Studio Headphones");
  await page.getByLabel("Price (₹)").fill("3999");
  await page.getByLabel("Available quantity").fill("15");
  await page
    .getByRole("combobox", { name: "Category", exact: true })
    .selectOption("1");
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "View product →" }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Update an order" }).click();
  await page.getByLabel("Order ID").fill("42");
  await page.getByRole("button", { name: "Update status" }).click();
  await expect(page.getByText("Order #42: Confirmed")).toBeVisible();
  expect(
    requests.find((r) => r.path === "/products" && r.method === "POST")?.body
      .price,
  ).toBe(3999);
});

test("customer cannot see admin actions and can ask the assistant", async ({
  page,
}) => {
  await setup(page, { signedIn: true });
  await page.goto("/admin");
  await expect(
    page.getByText("This space is available to store administrators."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Ask Apna" }).click();
  await page
    .getByLabel("Ask about your orders")
    .fill("What is the status of order 42?");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("log")).toContainText(
    "Your order 42 is pending.",
  );
});

test("mobile storefront fits and navigation works", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Fresh finds for your everyday" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close menu" }).click();
  await page.screenshot({
    path: "test-results/mobile-home.png",
    fullPage: true,
  });
});

test("catalog failures are visible and can be retried", async ({ page }) => {
  await setup(page);
  let failures = true;
  await page.route("**/api/products?**", (route) =>
    failures
      ? route.fulfill({
          status: 503,
          json: { message: "Store temporarily unavailable" },
        })
      : route.fulfill({
          json: { content: products, page: 0, totalPages: 1, totalElements: 2 },
        }),
  );
  await page.goto("/products");
  await expect(page.getByRole("alert")).toContainText(
    "Store temporarily unavailable",
  );
  failures = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(
    page.getByRole("link", { name: "Wireless Headphones", exact: true }),
  ).toBeVisible();
});

test("an expired token returns the customer to sign-in", async ({ page }) => {
  await setup(page, { signedIn: true });
  await page.route("**/api/orders?**", (route) =>
    route.fulfill({ status: 401, json: { error: "Unauthorized" } }),
  );
  await page.goto("/orders");
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => sessionStorage.getItem("apnacart.session")),
  ).toBeNull();
});
