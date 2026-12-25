/**
 * Where the data lives, or null when this host needs a database and has none yet.
 * Turso's connection to Vercel sets the TURSO_ names, so a database added there
 * works without copying anything.
 */
export function databaseLocation(): { url: string; authToken?: string } | null {
  const url = (process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL)?.trim();
  if (url) return { url, authToken: process.env.DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN };
  // These hosts throw their disk away, so a database file would lose everything.
  if (process.env.VERCEL || process.env.NETLIFY) return null;
  return { url: "file:./data/portfolio.db" };
}
