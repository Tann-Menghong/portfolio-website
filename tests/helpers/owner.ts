import "./database";
import { vi } from "vitest";
import { getDb, schema } from "@/db";
import { startSession } from "@/server/auth";

const jar = vi.hoisted(() => new Map<string, string>());

vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
}));

/** Signs in to the test site, so the admin's own actions can be tried. */
export async function signIn(): Promise<void> {
  const db = await getDb();
  await db
    .insert(schema.users)
    .values({ id: "owner", email: "owner@example.com", passwordHash: "", createdAt: new Date(), updatedAt: new Date() })
    .onConflictDoNothing();
  await startSession("owner");
}

export const signOut = () => jar.clear();
