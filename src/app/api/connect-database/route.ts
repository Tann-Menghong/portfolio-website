import { databaseLocation } from "@/db/location";

export const dynamic = "force-dynamic";

/**
 * What every address shows on a host without a disk until a database is connected.
 * next.config.ts sends visitors here, so nothing on this page may need the database.
 */
export function GET() {
  if (databaseLocation()) return new Response("Not found", { status: 404 });
  return new Response(page(process.env.VERCEL ? VERCEL_STEPS : OTHER_STEPS), {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

const VERCEL_STEPS = `
  <ol>
    <li>Open <a href="https://vercel.com/marketplace/tursocloud">Turso Cloud in the Vercel Marketplace</a> and choose Install. There’s a free plan.</li>
    <li>Name the database, create it, and connect it to this project.</li>
    <li>Deploy the project again. This page then turns into your setup page.</li>
  </ol>
  <p>Already have a libSQL database? Set <code>DATABASE_URL</code> and <code>DATABASE_AUTH_TOKEN</code> for this project instead.</p>`;

const OTHER_STEPS = `
  <ol>
    <li>Create a libSQL database, for example at <a href="https://turso.tech">turso.tech</a>, which has a free plan.</li>
    <li>Set <code>DATABASE_URL</code> and <code>DATABASE_AUTH_TOKEN</code> in this site’s environment variables.</li>
    <li>Deploy the site again. This page then turns into your setup page.</li>
  </ol>`;

const page = (steps: string) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Connect a database</title>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; font: 17px/1.55 system-ui, sans-serif; }
  main { max-width: 35rem; padding: 2rem 1.5rem; }
  h1 { margin: 0 0 .75rem; font-size: 1.9rem; line-height: 1.15; }
  p { margin: 0 0 1.25rem; }
  ol { margin: 0 0 1.5rem; padding-inline-start: 1.4rem; }
  li { margin-block: .5rem; padding-inline-start: .25rem; }
  code { font-size: .9em; }
</style>
</head>
<body>
<main>
  <h1>One step left: connect a database</h1>
  <p>Your portfolio is online, but it has nowhere to keep your pages and pictures yet. This host has no permanent disk, so the site needs a hosted database.</p>${steps}
</main>
</body>
</html>`;
