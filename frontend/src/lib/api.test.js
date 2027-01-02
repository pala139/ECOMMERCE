import test from "node:test";
import assert from "node:assert/strict";
import { api } from "./api.js";

test("cold-start reads retry, writes and client errors do not, and abort stops retries", async (t) => {
  t.mock.method(globalThis, "setTimeout", (fn) => {
    queueMicrotask(fn);
    return 1;
  });
  t.mock.method(globalThis, "clearTimeout", () => {});
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: { getItem: () => null } });
  let calls = 0;
  let responses = [];
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    const response = responses.shift();
    if (response instanceof Error) throw response;
    return response;
  });
  const json = () => Response.json({ content: [] });
  responses = [new Response("bad gateway", { status: 502 }), new Response("warming", { headers: { "content-type": "text/html" } }), json()];
  assert.deepEqual(await api("/products"), { content: [] });
  assert.equal(calls, 3);
  calls = 0;
  responses = [new Response("unavailable", { status: 503 })];
  await assert.rejects(api("/orders", { method: "POST", body: {} }), { status: 503 });
  assert.equal(calls, 1);
  calls = 0;
  responses = [Response.json({ message: "not found" }, { status: 404 })];
  await assert.rejects(api("/products/1"), { status: 404 });
  assert.equal(calls, 1);
  calls = 0;
  responses = [Response.json({ message: "Store temporarily unavailable" }, { status: 503 })];
  await assert.rejects(api("/products"), { status: 503, message: "Store temporarily unavailable" });
  assert.equal(calls, 1);
  calls = 0;
  responses = Array.from({ length: 5 }, () => new Response("bad gateway", { status: 502 }));
  await assert.rejects(api("/categories"), { status: 502 });
  assert.equal(calls, 5);
  calls = 0;
  responses = [new DOMException("Aborted", "AbortError")];
  await assert.rejects(api("/products"), { name: "AbortError" });
  assert.equal(calls, 1);
});
