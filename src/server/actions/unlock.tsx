"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import type { ReactNode } from "react";
import { getDb } from "@/db";
import { pages, projects } from "@/db/schema";
import { allow, clientAddress, forgive } from "@/server/limits";
import { getLocks, letIn, mayOpen } from "@/server/locks";
import { verifyPassword } from "@/server/passwords";
import { pageContent, projectContent } from "@/server/views";

export type Lockable = "page" | "project";
export type Opened = null | { content: ReactNode } | { problem: "ask" | "wrong" | "limited" | "failed" };

async function find(kind: Lockable, id: string) {
  const db = await getDb();
  if (kind === "project") {
    const [project] = await db
      .select()
      .from(projects)
      .where(and(eq(projects.id, id), eq(projects.status, "published")))
      .limit(1);
    return project && { lock: project.lock, show: () => projectContent(project) };
  }
  const [page] = await db
    .select()
    .from(pages)
    .where(and(eq(pages.id, id), eq(pages.status, "published")))
    .limit(1);
  return page && { lock: page.lock, show: () => pageContent(page) };
}

/** The lock's password, if that is what was typed. Tries are counted per visitor and per password. */
async function check(lockId: string, typed: string): Promise<"right" | "wrong" | "limited"> {
  const address = await clientAddress();
  if (!(await allow("unlockAddress", address)) || !(await allow("unlockAny", lockId))) return "limited";
  const lock = (await getLocks()).find(({ id }) => id === lockId);
  if (!lock || !(await verifyPassword(typed, lock.hash))) return "wrong";
  await forgive("unlockAddress", address);
  await letIn(lock);
  return "right";
}

/**
 * Public: shows a page or project that asks for a password, to whoever types the right one, has
 * done so before, or runs the site. Without anything typed it only says whether to ask.
 */
export async function open(_: Opened, form: FormData): Promise<Opened> {
  try {
    const found = await find(form.get("kind") === "project" ? "project" : "page", String(form.get("id") ?? ""));
    if (!found) {
      // Taken down since this visitor opened it. The page they get now says so.
      refresh();
      return { problem: "failed" };
    }
    if (found.lock && !(await mayOpen(found.lock))) {
      // People copy passwords out of messages, spaces included.
      const typed = String(form.get("password") ?? "").trim().slice(0, 200);
      if (!typed) return { problem: "ask" };
      const result = await check(found.lock, typed);
      if (result !== "right") return { problem: result };
    }
    return { content: await found.show() };
  } catch (error) {
    console.error("Opening a page with a password:", error);
    return { problem: "failed" };
  }
}
