import type { Metadata } from "next";

export const metadata: Metadata = { title: "You're offline", robots: { index: false, follow: false } };

/**
 * Shown by the service worker when a page can't load without a connection.
 * Inline styles so it still looks right if the stylesheet isn't cached.
 */
export default function OfflinePage() {
  return (
    <main
      id="main"
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "64px 16px",
        textAlign: "center",
        background: "#F4F8FC",
        color: "#111E46",
        fontFamily: "var(--font-inter), system-ui, sans-serif",
      }}
    >
      <div
        aria-hidden="true"
        style={{
          width: 56,
          height: 56,
          borderRadius: 14,
          background: "#1AC7FB",
          color: "#111E46",
          display: "grid",
          placeItems: "center",
          fontWeight: 700,
          fontSize: 28,
        }}
      >
        T
      </div>
      <h1 style={{ marginTop: 20, fontSize: 24, fontWeight: 600 }}>You&apos;re offline</h1>
      <p style={{ marginTop: 8, maxWidth: 360, fontSize: 14, color: "#4b587c" }}>
        Tekzow Academy needs an internet connection to load your courses. Check your connection, then try again.
      </p>
      <a
        href="/dashboard"
        style={{
          marginTop: 24,
          padding: "10px 18px",
          borderRadius: 8,
          background: "#111E46",
          color: "#fff",
          fontSize: 14,
          fontWeight: 500,
          textDecoration: "none",
        }}
      >
        Try again
      </a>
    </main>
  );
}
