"use client";

// Replaces the root layout when it fails, so it carries its own document
// and inline styles (global CSS is not loaded here).
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error !== null && "digest" in error ? String((error as { digest: unknown }).digest) : null;
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#F4F8FC", color: "#14234B" }}>
        <title>Something went wrong | Tekzow Academy</title>
        <main role="alert" style={{ maxWidth: 440, margin: "15vh auto", padding: "0 16px", textAlign: "center" }}>
          <h1 style={{ fontSize: 22 }}>Something went wrong</h1>
          <p style={{ fontSize: 14, color: "#4b587c" }}>Tekzow Academy couldn&apos;t load. Please try again in a moment.</p>
          {digest ? <p style={{ fontSize: 12, fontFamily: "monospace" }}>Reference: {digest}</p> : null}
          <button
            onClick={() => retry()}
            style={{ marginTop: 16, padding: "10px 18px", borderRadius: 8, border: 0, background: "#14234B", color: "#fff", fontSize: 14, cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
