import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowUp, Sparkles, X, MessageCircle, ArrowRight } from "lucide-react";
import { useStore } from "./state";
import { api } from "./lib/api";

export function Assistant() {
  const { user, assistantOpen, setAssistantOpen } = useStore();
  const location = useLocation();
  const [messages, setMessages] = useState([]),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const bottom = useRef(null),
    controller = useRef(null),
    input = useRef(null);
  const orderId = location.pathname.match(/^\/orders\/(\d+)/)?.[1];
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [messages, busy]);
  useEffect(() => {
    if (assistantOpen) input.current?.focus();
  }, [assistantOpen]);
  useEffect(() => {
    const close = (e) => {
      if (e.key === "Escape") setAssistantOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [setAssistantOpen]);
  async function send(text) {
    text = text.trim();
    if (!text || busy || !user) return;
    setMessages((items) => [...items, { role: "user", text }]);
    setMessage("");
    setBusy(true);
    controller.current = new AbortController();
    try {
      const data = await api("/assistant/chat", {
        method: "POST",
        auth: true,
        body: { message: text },
        signal: controller.current.signal,
      });
      setMessages((items) => [
        ...items,
        { role: "assistant", text: data.reply },
      ]);
    } catch (e) {
      if (e.name !== "AbortError")
        setMessages((items) => [
          ...items,
          {
            role: "error",
            text:
              e.status === 503
                ? "Your assistant is taking a break. Please try again shortly."
                : e.message,
          },
        ]);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {!assistantOpen && (
        <button
          className="assistant-fab"
          onClick={() => setAssistantOpen(true)}
        >
          <Sparkles size={20} />
          <span>Ask Apna</span>
        </button>
      )}
      {assistantOpen && (
        <section className="assistant-panel" aria-label="Order assistant">
          <div className="assistant-header">
            <div className="assistant-avatar">
              <Sparkles size={21} />
            </div>
            <div>
              <strong>Ask Apna</strong>
              <small>A little help with your orders</small>
            </div>
            <button
              onClick={() => setAssistantOpen(false)}
              aria-label="Close assistant"
            >
              <X size={20} />
            </button>
          </div>
          {!user ? (
            <div className="assistant-login">
              <Sparkles size={34} />
              <h2>
                Your orders.
                <br />
                Just a conversation away.
              </h2>
              <p>Sign in so I can help you with your own orders.</p>
              <Link
                className="button button-yellow"
                to={`/login?next=${encodeURIComponent(location.pathname)}`}
                onClick={() => setAssistantOpen(false)}
              >
                Sign in <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <>
              <div className="assistant-messages" role="log" aria-live="polite">
                <div className="assistant-welcome">
                  <span className="eyebrow">
                    HELLO, {user.name.split(" ")[0].toUpperCase()}
                  </span>
                  <h3>What can I help you find?</h3>
                  <p>
                    I can check your order status, totals, or your five most
                    recent orders.
                  </p>
                  <div className="prompt-chips">
                    <button
                      disabled={busy}
                      onClick={() => send("List my recent orders.")}
                    >
                      Show my recent orders <ArrowRight size={13} />
                    </button>
                    {orderId && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          send(`What is the status of my order ${orderId}?`)
                        }
                      >
                        Check order #{orderId} <ArrowRight size={13} />
                      </button>
                    )}
                  </div>
                </div>
                {messages.map((m, i) => (
                  <div className={`chat-message ${m.role}`} key={i}>
                    {m.role === "assistant" && <Sparkles size={14} />}
                    <p>{m.text}</p>
                  </div>
                ))}
                {busy && (
                  <div className="chat-wait" role="status">
                    <span />
                    <span />
                    <span />
                    Checking your orders…
                  </div>
                )}
                <div ref={bottom} />
              </div>
              <div className="assistant-input-area">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    send(message);
                  }}
                >
                  <label className="sr-only" htmlFor="assistant-message">
                    Ask about your orders
                  </label>
                  <textarea
                    id="assistant-message"
                    ref={input}
                    placeholder="Ask about your orders…"
                    maxLength={1000}
                    rows={1}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        send(message);
                      }
                    }}
                  />
                  <button
                    disabled={busy || !message.trim()}
                    aria-label="Send message"
                  >
                    <ArrowUp size={19} />
                  </button>
                </form>
                <small>
                  Include an order ID for specific questions. Answers may be
                  imperfect; your order page is the source of truth.
                </small>
              </div>
            </>
          )}
        </section>
      )}
    </>
  );
}
