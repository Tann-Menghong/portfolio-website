"use client";

import { useEffect } from "react";

/** The last resort, when even the layout fails, for example if the database can't be reached. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100dvh", display: "grid", placeItems: "center", font: "17px/1.55 system-ui, sans-serif" }}>
        <main style={{ maxWidth: "34rem", padding: "2rem" }}>
          <h1 style={{ fontSize: "1.9rem", lineHeight: 1.15, margin: "0 0 0.75rem" }}>The site isn&apos;t responding</h1>
          <p style={{ margin: "0 0 1.5rem" }}>
            This is usually brief. If it&apos;s your site, the reason is in the server log. Most often it can&apos;t reach its database.
          </p>
          <button type="button" onClick={() => retry()} style={{ font: "inherit", fontWeight: 600, padding: "0.7em 1.3em", cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
