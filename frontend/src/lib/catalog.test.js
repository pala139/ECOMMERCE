import test from "node:test";
import assert from "node:assert/strict";
import { catalogQuery, updateCart } from "./catalog.js";

test("search never sends the mutually exclusive category filter", () => {
  const params = new URLSearchParams(
    catalogQuery({ keyword: " headphones ", categoryId: 3 }),
  );
  assert.equal(params.get("keyword"), "headphones");
  assert.equal(params.has("categoryId"), false);
});
test("category browsing uses the requested page", () => {
  const params = new URLSearchParams(catalogQuery({ categoryId: 3, page: 2 }));
  assert.equal(params.get("categoryId"), "3");
  assert.equal(params.get("page"), "2");
});
test("cart quantities respect available stock and remove zero quantities", () => {
  const product = { id: 1, price: 100, stockQuantity: 2 };
  const cart = updateCart([], product, 10);
  assert.equal(cart[0].quantity, 2);
  assert.deepEqual(updateCart(cart, product, 0), []);
  assert.deepEqual(updateCart([], { ...product, stockQuantity: 0 }, 1), []);
});
