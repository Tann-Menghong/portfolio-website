"use server";

import { inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { messages } from "@/db/schema";
import { asOwner, type Result } from "@/server/auth";
import { refreshAdmin } from "@/server/publish";

const some = (ids: string[]) => inArray(messages.id, ids.map(String).slice(0, 200));

export async function setMessages(ids: string[], status: "new" | "read" | "archived"): Promise<Result> {
  return asOwner(async () => {
    if (!["new", "read", "archived"].includes(status) || !ids.length) return null;
    await (await getDb()).update(messages).set({ status }).where(some(ids));
    refreshAdmin();
    return null;
  });
}

export async function deleteMessages(ids: string[]): Promise<Result> {
  return asOwner(async () => {
    if (ids.length) await (await getDb()).delete(messages).where(some(ids));
    refreshAdmin();
    return null;
  });
}
