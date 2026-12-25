"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { media } from "@/db/schema";
import { asOwner, type Result } from "@/server/auth";
import { findUses, removeMedia } from "@/server/media";

export async function updateMedia(id: string, change: { name: string; alt: string }): Promise<Result> {
  return asOwner(async () => {
    const db = await getDb();
    await db
      .update(media)
      .set({ name: change.name.trim().slice(0, 160) || "Untitled", alt: change.alt.trim().slice(0, 500) })
      .where(eq(media.id, id));
    return null;
  });
}

export async function getUses(id: string): Promise<Result<{ label: string; href: string }[]>> {
  return asOwner(() => findUses(id));
}

export async function deleteMedia(ids: string[]): Promise<Result> {
  return asOwner(async () => {
    await removeMedia(ids.map(String).slice(0, 500));
    return null;
  });
}
