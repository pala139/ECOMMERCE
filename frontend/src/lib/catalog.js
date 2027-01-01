export const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
export const date = (value) =>
  value
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(new Date(value))
    : "—";

export function productImage(product) {
  const name =
    `${product.name || ""} ${product.categoryName || ""}`.toLowerCase();
  if (/headphone|earphone|earbud|audio/.test(name))
    return "/images/headphones.jpg";
  if (/book|read|novel/.test(name)) return "/images/books.jpg";
  if (/shoe|sneaker|footwear/.test(name)) return "/images/shoes.jpg";
  if (/watch/.test(name)) return "/images/watch.jpg";
  if (/shirt|fashion|cloth|wear/.test(name)) return "/images/fashion.jpg";
  if (/home|kitchen|lamp|decor|furniture/.test(name)) return "/images/home.jpg";
  if (/laptop|computer|electronic|tech/.test(name)) return "/images/tech.jpg";
  return "/images/essentials.jpg";
}

export function catalogQuery({
  keyword = "",
  categoryId = "",
  page = 0,
  sort = "id",
  direction = "desc",
}) {
  const query = new URLSearchParams({
    page: String(page),
    size: "12",
    sort,
    direction,
  });
  // The API accepts either keyword or categoryId, never both.
  if (keyword.trim()) query.set("keyword", keyword.trim());
  else if (categoryId) query.set("categoryId", String(categoryId));
  return query.toString();
}

export function updateCart(cart, product, quantity) {
  const next = cart.filter((item) => item.id !== product.id);
  const limit = Math.min(
    100000,
    Math.max(0, Number(product.stockQuantity) || 0),
  );
  const qty = Math.min(limit, Math.max(0, Math.floor(Number(quantity) || 0)));
  return qty
    ? [...next, { ...product, quantity: qty }].sort((a, b) => a.id - b.id)
    : next;
}

export const statusLabels = {
  PENDING: "Order placed",
  CONFIRMED: "Confirmed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};
export const nextStatuses = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};
