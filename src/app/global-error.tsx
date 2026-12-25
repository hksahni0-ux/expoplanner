"use client"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html>
      <body style={{ margin: 0, fontFamily: "sans-serif", background: "#f4f6fb" }}>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ background: "white", borderRadius: 16, padding: 32, maxWidth: 480, width: "100%", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}>
            <h2 style={{ color: "#dc2626", marginTop: 0 }}>Application Error</h2>
            <pre style={{ fontSize: 12, background: "#f9fafb", padding: 12, borderRadius: 8, overflowX: "auto", whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
              {error.message}
            </pre>
            <button onClick={reset} style={{ marginTop: 16, padding: "8px 16px", background: "#2E7AF0", color: "white", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600 }}>
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
