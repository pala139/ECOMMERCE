const API_BASE = import.meta.env?.VITE_API_BASE || "/api";
export const TOKEN_KEY = "apnacart.session";

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

// Render's free backend can wake more slowly than the storefront. Retry only
// safe reads; writes retain their existing explicit retry/idempotency behavior.
const READ_RETRY_DELAYS = [3000, 8000, 15000, 25000];
const GATEWAY_STATUS = new Set([502, 504]);
const TEMPORARY_STATUS = new Set([502, 503, 504]);

function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    function abort() {
      clearTimeout(timer);
      reject(signal.reason);
    }
    signal?.addEventListener("abort", abort, { once: true });
  });
}

export async function api(
  path,
  { method = "GET", body, auth = false, headers = {}, signal } = {},
) {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (auth && !token) throw new ApiError("Please sign in to continue.", 401);
  let response;
  const safeRead = method === "GET" && body === undefined;
  for (let attempt = 0; ; attempt++) {
    const canRetry = safeRead && attempt < READ_RETRY_DELAYS.length;
    try {
      response = await fetch(`${API_BASE}${path}`, {
        method,
        signal,
        headers: {
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
    } catch (error) {
      if (signal?.aborted || error.name === "AbortError") throw error;
      if (canRetry) {
        await delay(READ_RETRY_DELAYS[attempt], signal);
        continue;
      }
      throw new ApiError(
        "We couldn’t reach the store. Check your connection and try again.",
      );
    }
    // Render can serve an HTML wake-up page with a successful HTTP status.
    const contentType = response.headers.get("content-type") || "";
    const wakingPage = response.ok && contentType.includes("text/html");
    // A structured 503 is an application error (e.g. unavailable local AI),
    // not a proxy wake-up page. Preserve its existing error behavior.
    const proxyFailure = GATEWAY_STATUS.has(response.status) ||
      (response.status === 503 && !contentType.includes("json"));
    if (canRetry && (proxyFailure || wakingPage)) {
      await response.body?.cancel().catch(() => {});
      await delay(READ_RETRY_DELAYS[attempt], signal);
      continue;
    }
    if (wakingPage) {
      await response.body?.cancel().catch(() => {});
      throw new ApiError(
        "The store is waking up. Please try again shortly.", 503,
      );
    }
    break;
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && auth)
      window.dispatchEvent(new Event("session-expired"));
    const fallback =
      response.status === 403
        ? "This action is available to store administrators only."
        : response.status === 401
          ? "Please sign in again to continue."
          : response.status === 404
            ? "We couldn’t find what you’re looking for."
            : TEMPORARY_STATUS.has(response.status)
              ? "The store is temporarily unavailable. Please try again shortly."
              : "Something went wrong. Please try again.";
    throw new ApiError(data?.message || fallback, response.status);
  }
  return data;
}
