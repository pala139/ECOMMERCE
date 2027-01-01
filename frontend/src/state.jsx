import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { api, TOKEN_KEY } from "./lib/api";
import { updateCart } from "./lib/catalog";

const StoreContext = createContext(null);
const CART_KEY = "apnacart.cart";
const readCart = () => {
  try {
    const data = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(data)
      ? data.filter(
          (p) =>
            Number.isInteger(p.id) &&
            p.quantity > 0 &&
            p.quantity <= 100000 &&
            Number.isFinite(Number(p.price)),
        )
      : [];
  } catch {
    return [];
  }
};

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(
    !!sessionStorage.getItem(TOKEN_KEY),
  );
  const [cart, setCart] = useState(readCart);
  const [categories, setCategories] = useState([]);
  const [toast, setToast] = useState("");
  const [assistantOpen, setAssistantOpen] = useState(false);
  const refreshCategories = useCallback(
    () =>
      api("/categories")
        .then(setCategories)
        .catch(() => {}),
    [],
  );
  const refreshProfile = useCallback(async () => {
    const data = await api("/users/profile", { auth: true });
    setUser(data);
    return data;
  }, []);
  useEffect(() => {
    refreshCategories();
    if (sessionStorage.getItem(TOKEN_KEY))
      refreshProfile()
        .catch(() => {
          sessionStorage.removeItem(TOKEN_KEY);
        })
        .finally(() => setAuthLoading(false));
    const expire = () => {
      sessionStorage.removeItem(TOKEN_KEY);
      setUser(null);
      setToast("Your session expired. Please sign in again.");
    };
    window.addEventListener("session-expired", expire);
    return () => window.removeEventListener("session-expired", expire);
  }, [refreshCategories, refreshProfile]);
  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function authenticate(mode, values) {
    const result = await api(`/auth/${mode}`, { method: "POST", body: values });
    sessionStorage.setItem(TOKEN_KEY, result.token);
    try {
      await refreshProfile();
    } catch (error) {
      sessionStorage.removeItem(TOKEN_KEY);
      throw error;
    }
  }
  function logout() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem("apnacart.checkout");
    setUser(null);
    setAssistantOpen(false);
    setToast("You’ve signed out.");
  }
  function addToCart(product, quantity = 1) {
    const current = cart.find((item) => item.id === product.id)?.quantity || 0;
    if (current >= product.stockQuantity) {
      setToast("You already have all available units in your cart.");
      return;
    }
    setCart((items) =>
      updateCart(
        items,
        product,
        (items.find((p) => p.id === product.id)?.quantity || 0) + quantity,
      ),
    );
    setToast(`${product.name} added to your cart`);
  }
  function setQuantity(product, quantity) {
    setCart((items) => updateCart(items, product, quantity));
  }
  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        authenticate,
        logout,
        refreshProfile,
        cart,
        setCart,
        addToCart,
        setQuantity,
        categories,
        refreshCategories,
        toast,
        setToast,
        assistantOpen,
        setAssistantOpen,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}
export const useStore = () => useContext(StoreContext);
