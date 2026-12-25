/*
 * Forgot your password? Run `npm run admin:reset` in the folder the site runs in.
 * It prints a new password and signs out every device. Nothing else changes.
 */
import { randomBytes, randomInt, scryptSync } from "node:crypto";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";

// `require` finds the same files the server uses, inside the Docker image too.
const require = createRequire(import.meta.url);
const { loadEnvConfig } = require("@next/env");
const { createClient } = require("@libsql/client");

loadEnvConfig(process.cwd(), false, { info: () => {}, error: console.error });

// The same choice as src/db/location.ts.
const url = (process.env.DATABASE_URL || process.env.TURSO_DATABASE_URL)?.trim() || "file:./data/portfolio.db";
const authToken = process.env.DATABASE_AUTH_TOKEN || process.env.TURSO_AUTH_TOKEN;
const file = url.startsWith("file:") ? url.slice("file:".length) : null;

function stop(message) {
  console.error(`\n  ${message}\n`);
  process.exit(1);
}

if (file && !existsSync(file)) stop(`There’s no database at ${file}. Run this in the folder the site runs in.`);

const db = createClient({ url, authToken });
const found = await db.execute("select id, email from users limit 1").catch(() => ({ rows: [] }));
const [owner] = found.rows;
if (!owner) stop("This site has no account yet. Open /admin/setup in your browser to create it.");

// No letters or digits that are easy to mix up when read aloud or copied by hand.
const LETTERS = "abcdefghjkmnpqrstuvwxyz23456789";
const password = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join("")).join("-");

// The same format as src/server/passwords.ts.
const [N, r, p] = [32768, 8, 1];
const salt = randomBytes(16);
const key = scryptSync(password, salt, 32, { N, r, p, maxmem: 128 * 1024 * 1024 });
const hash = ["scrypt", N, r, p, salt.toString("base64url"), key.toString("base64url")].join("$");

await db.batch(
  [
    { sql: "update users set password_hash = ?, updated_at = ? where id = ?", args: [hash, Date.now(), owner.id] },
    { sql: "delete from sessions where user_id = ?", args: [owner.id] },
    "delete from attempts where key like 'login%'",
  ],
  "write",
);
db.close();

console.log(`
  Email:     ${owner.email}
  Password:  ${password}

  Sign in at /admin/login, then choose your own password under Settings, Account.
`);
