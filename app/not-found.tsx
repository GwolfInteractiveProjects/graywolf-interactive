import "./globals.css";

/** paths outside the pages (a missing file, say); page 404s render inside app/[lang] */
export default function NotFound() {
  return (
    <html lang="tr">
      <body style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#050506", color: "#f4f4f2" }}>
        <main style={{ textAlign: "center", fontFamily: "system-ui, sans-serif" }}>
          <h1 style={{ fontSize: "1.25rem", fontWeight: 500 }}>404</h1>
          <p>
            <a href="/" style={{ color: "inherit" }}>
              G-Wolf Interactive
            </a>
          </p>
        </main>
      </body>
    </html>
  );
}
