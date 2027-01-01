const API_BASE = import.meta.env.VITE_API_BASE || "/api";
export const TOKEN_KEY = "apnacart.session";

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

export async function api(
  path,
  { method = "GET", body, auth = false, headers = {}, signal } = {},
) {
  const token = sessionStorage.getItem(TOKEN_KEY);
  if (auth && !token) throw new ApiError("Please sign in to continue.", 401);
  let response;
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
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "We couldn’t reach the store. Check your connection and try again.",
    );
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
            : "Something went wrong. Please try again.";
    throw new ApiError(data?.message || fallback, response.status);
  }
  return data;
}
