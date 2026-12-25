import "server-only";
import { and, desc, eq, notInArray } from "drizzle-orm";
import { getDb } from "@/db";
import { revisions } from "@/db/schema";
import { newId } from "@/lib/id";

const KEEP = 40;

type Subject = { entity: "page" | "design"; entityId: string };

const of = ({ entity, entityId }: Subject) => and(eq(revisions.entity, entity), eq(revisions.entityId, entityId));

/** Adds a saved version. The first time, the version it replaces is kept too, so there is always a way back. */
export async function remember(subject: Subject, before: { data: unknown; at: Date }, after: { data: unknown; at: Date }): Promise<void> {
  const db = await getDb();
  const existing = await db
    .select({ id: revisions.id })
    .from(revisions)
    .where(of(subject))
    .orderBy(desc(revisions.createdAt))
    .limit(KEEP - 1);
  const rows = [after, ...(existing.length ? [] : [before])].map(({ data, at }) => ({ id: newId(), ...subject, data, createdAt: at }));
  await db.batch([
    db.insert(revisions).values(rows),
    db.delete(revisions).where(and(of(subject), notInArray(revisions.id, [...rows, ...existing].map((r) => r.id)))),
  ]);
}

export async function listVersions(subject: Subject): Promise<{ id: string; at: number }[]> {
  const db = await getDb();
  const rows = await db
    .select({ id: revisions.id, at: revisions.createdAt })
    .from(revisions)
    .where(of(subject))
    .orderBy(desc(revisions.createdAt));
  return rows.map((row) => ({ id: row.id, at: row.at.getTime() }));
}

export async function readVersion(subject: Subject, id: string): Promise<unknown> {
  const db = await getDb();
  const [row] = await db.select({ data: revisions.data }).from(revisions).where(and(of(subject), eq(revisions.id, id)));
  return row?.data ?? null;
}
