import { useEffect, useState, useCallback } from "react";

const API_URL = "http://10.10.9.227:5000/api/plans/all";
const SHORTCUT = "de";

export default function DebugPanel() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState(API_URL);

  // Toggle panel when user types "de" anywhere outside form fields
  useEffect(() => {
    let buffer = "";
    let timer: number | undefined;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (t && t.isContentEditable) return;
      if (e.key.length !== 1) return;
      buffer = (buffer + e.key.toLowerCase()).slice(-SHORTCUT.length);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => (buffer = ""), 800);
      if (buffer === SHORTCUT) {
        setOpen((o) => !o);
        buffer = "";
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, []);

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch(url, { method: "GET" });
      const text = await res.text();
      let parsed: unknown = text;
      try { parsed = JSON.parse(text); } catch { /* keep raw text */ }
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${typeof parsed === "string" ? parsed : JSON.stringify(parsed)}`);
      setData(parsed);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [url]);

  if (!open) return null;

  const count = Array.isArray(data)
    ? data.length
    : data && typeof data === "object" && Array.isArray((data as { plans?: unknown[] }).plans)
      ? (data as { plans: unknown[] }).plans.length
      : null;

  return (
    <div
      role="dialog"
      aria-label="Debug panel"
      style={{
        position: "fixed",
        right: 16,
        bottom: 16,
        width: "min(560px, 92vw)",
        maxHeight: "80vh",
        zIndex: 9999,
        background: "hsl(var(--background))",
        color: "hsl(var(--foreground))",
        border: "1px solid hsl(var(--border))",
        borderRadius: 12,
        boxShadow: "0 20px 60px -20px rgba(0,0,0,0.4)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        fontFamily: "ui-sans-serif, system-ui, sans-serif",
        fontSize: 13,
      }}
    >
      <div style={{ padding: "10px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid hsl(var(--border))" }}>
        <strong>Plans API · Debug</strong>
        <button
          onClick={() => setOpen(false)}
          style={{ background: "transparent", border: "none", cursor: "pointer", fontSize: 18, color: "inherit" }}
          aria-label="Close debug panel"
        >×</button>
      </div>
      <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8, borderBottom: "1px solid hsl(var(--border))" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ opacity: 0.7 }}>Endpoint</span>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            style={{
              padding: "6px 8px",
              border: "1px solid hsl(var(--border))",
              borderRadius: 6,
              background: "hsl(var(--background))",
              color: "inherit",
              fontFamily: "ui-monospace, monospace",
              fontSize: 12,
            }}
          />
        </label>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            onClick={fetchPlans}
            disabled={loading}
            style={{
              padding: "6px 12px",
              borderRadius: 6,
              border: "1px solid hsl(var(--primary))",
              background: "hsl(var(--primary))",
              color: "hsl(var(--primary-foreground))",
              cursor: loading ? "wait" : "pointer",
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {loading ? "Fetching…" : "Fetch plans"}
          </button>
          {count !== null && <span style={{ opacity: 0.7 }}>{count} item{count === 1 ? "" : "s"}</span>}
          <span style={{ marginLeft: "auto", opacity: 0.5, fontSize: 11 }}>Type "de" to toggle</span>
        </div>
        <p style={{ margin: 0, fontSize: 11, opacity: 0.6 }}>
          Note: <code>10.10.9.227</code> is a private IP — only reachable from devices on the same internal network. The browser must be able to reach it directly.
        </p>
      </div>
      <div style={{ overflow: "auto", padding: 12, flex: 1, background: "hsl(var(--muted) / 0.3)" }}>
        {error && (
          <pre style={{ margin: 0, color: "hsl(var(--destructive))", whiteSpace: "pre-wrap", fontFamily: "ui-monospace, monospace", fontSize: 12 }}>
            {error}
          </pre>
        )}
        {data !== null && !error && (
          <pre style={{ margin: 0, whiteSpace: "pre-wrap", fontFamily: "ui-monospace, monospace", fontSize: 12 }}>
            {JSON.stringify(data, null, 2)}
          </pre>
        )}
        {!error && data === null && !loading && (
          <div style={{ opacity: 0.6 }}>Click "Fetch plans" to call the API and inspect the raw response.</div>
        )}
      </div>
    </div>
  );
}