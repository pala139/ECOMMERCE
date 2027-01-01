import React, { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { StoreProvider, useStore } from "./state";
import { Header, Footer, Toast, EmptyState } from "./components";
import { Home, Catalog, Product } from "./pages/Shop";
import { Auth, Profile, Protected } from "./pages/Account";
import { Cart, Checkout } from "./pages/Cart";
import { Orders, OrderDetail } from "./pages/Orders";
import { Admin } from "./pages/Admin";
import { Assistant } from "./Assistant";
import "./styles.css";

function App() {
  const location = useLocation();
  const { user } = useStore();
  const authPage = ["/login", "/register"].includes(location.pathname);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <>
      {!authPage && <Header />}
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Catalog />} />
          <Route path="/products/:id" element={<Product />} />
          <Route path="/login" element={<Auth key="login" />} />
          <Route
            path="/register"
            element={<Auth key="register" mode="register" />}
          />
          <Route path="/cart" element={<Cart />} />
          <Route
            path="/checkout"
            element={
              <Protected>
                <Checkout />
              </Protected>
            }
          />
          <Route
            path="/profile"
            element={
              <Protected>
                <Profile />
              </Protected>
            }
          />
          <Route
            path="/orders"
            element={
              <Protected>
                <Orders />
              </Protected>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <Protected>
                <OrderDetail />
              </Protected>
            }
          />
          <Route
            path="/admin"
            element={
              <Protected>
                <Admin />
              </Protected>
            }
          />
          <Route
            path="*"
            element={
              <EmptyState
                title="Looks like you took a little detour"
                description="Let’s find your way back to the store."
                to="/"
                action="Back to home"
              />
            }
          />
        </Routes>
      </main>
      {!authPage && (
        <>
          <Footer />
          <Assistant key={user?.id || "guest"} />
        </>
      )}
      <Toast />
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <StoreProvider>
      <App />
    </StoreProvider>
  </BrowserRouter>,
);
