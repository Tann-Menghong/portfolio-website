"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { pages, projects } from "@/db/schema";
import { newId } from "@/lib/id";
import { SHORTEST_PASSWORD, type Lock } from "@/lib/locks";
import { asOwner, Problem, type Result } from "@/server/auth";
import { getLocks, writeLocks } from "@/server/locks";
import { hashPassword } from "@/server/passwords";
import { refreshSite } from "@/server/publish";

function checkName(name: string, others: Lock[]): string {
  const wanted = String(name).trim().slice(0, 60);
  if (!wanted) throw new Problem("Give it a name, so you can tell your passwords apart.");
  if (others.some((lock) => lock.name.toLowerCase() === wanted.toLowerCase())) throw new Problem(`You already have a password called “${wanted}”.`);
  return wanted;
}

function checkPassword(password: string): string {
  const wanted = String(password).trim().slice(0, 200);
  if (wanted.length < SHORTEST_PASSWORD) throw new Problem(`Use at least ${SHORTEST_PASSWORD} characters.`);
  return wanted;
}

export async function createLock(input: { name: string; password: string }): Promise<Result<{ id: string }>> {
  return asOwner(async () => {
    const locks = await getLocks();
    const lock = { id: newId(), name: checkName(input.name, locks), hash: await hashPassword(checkPassword(input.password)) };
    await writeLocks([...locks, lock]);
    refreshSite();
    return { id: lock.id };
  });
}

/** A new name, a new password, or both. */
export async function saveLock(input: { id: string; name: string; password: string }): Promise<Result> {
  return asOwner(async () => {
    const locks = await getLocks();
    const current = locks.find(({ id }) => id === input.id);
    if (!current) throw new Problem("This password no longer exists. It may have been deleted in another tab.");
    const name = checkName(input.name, locks.filter((lock) => lock !== current));
    const hash = input.password ? await hashPassword(checkPassword(input.password)) : current.hash;
    await writeLocks(locks.map((lock) => (lock === current ? { ...lock, name, hash } : lock)));
    refreshSite();
    return null;
  });
}

/** Only once nothing asks for it any more, so deleting a password never opens a page by accident. */
export async function deleteLock(id: string): Promise<Result> {
  return asOwner(async () => {
    const db = await getDb();
    const [onPages, onProjects] = await db.batch([
      db.select({ title: pages.title }).from(pages).where(eq(pages.lock, String(id))),
      db.select({ title: projects.title }).from(projects).where(eq(projects.lock, String(id))),
    ]);
    const [first, ...more] = [...onPages, ...onProjects];
    if (first) throw new Problem(`“${first.title}”${more.length ? ` and ${more.length} more still ask` : " still asks"} for this password. Change that there first.`);
    await writeLocks((await getLocks()).filter((lock) => lock.id !== id));
    refreshSite();
    return null;
  });
}
