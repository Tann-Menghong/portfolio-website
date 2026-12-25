import "./helpers/database";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { getDb, schema } from "@/db";
import { newId } from "@/lib/id";
import { hashPassword, verifyPassword } from "@/server/passwords";

const reset = (env: Record<string, string> = {}) =>
  promisify(execFile)(process.execPath, ["scripts/reset-admin.mjs"], { env: { ...process.env, ...env } });

describe("resetting the password", () => {
  it("explains what to do when there’s nothing to reset", async () => {
    await expect(reset({ DATABASE_URL: "file:./nowhere/none.db" })).rejects.toThrow("no database at ./nowhere/none.db");
    await getDb();
    await expect(reset()).rejects.toThrow("no account yet");
  });

  it("prints a password that works and signs everyone out", async () => {
    const db = await getDb();
    const now = new Date();
    const owner = { id: newId(), email: "owner@example.com", passwordHash: await hashPassword("forgotten"), createdAt: now, updatedAt: now };
    await db.insert(schema.users).values(owner);
    await db.insert(schema.sessions).values({ id: "device", userId: owner.id, createdAt: now, expiresAt: new Date(now.getTime() + 1e6) });
    await db.insert(schema.attempts).values([
      { key: "loginAccount:x", count: 99, resetAt: now },
      { key: "contact:x", count: 1, resetAt: now },
    ]);

    const { stdout } = await reset();
    const password = /Password:\s+(\S+)/.exec(stdout)?.[1] ?? "";
    expect(stdout).toContain("owner@example.com");
    expect(password.length).toBeGreaterThanOrEqual(10);

    const [user] = await db.select().from(schema.users);
    expect(await verifyPassword(password, user.passwordHash)).toBe(true);
    expect(await verifyPassword("forgotten", user.passwordHash)).toBe(false);
    expect(await db.select().from(schema.sessions)).toEqual([]);
    expect((await db.select().from(schema.attempts)).map((row) => row.key)).toEqual(["contact:x"]);
  });
});
