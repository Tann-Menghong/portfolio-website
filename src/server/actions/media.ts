"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { media } from "@/db/schema";
import { asOwner, type Result } from "@/server/auth";
import { countUsed, findUses, removeMedia } from "@/server/media";

/** Returns both texts as stored. */
export async function updateMedia(id: string, change: { name: string; alt: string }): Promise<Result<{ name: string; alt: string }>> {
  return asOwner(async () => {
    const clean = { name: change.name.trim().slice(0, 160) || "Untitled", alt: change.alt.trim().slice(0, 500) };
    await (await getDb()).update(media).set(clean).where(eq(media.id, id));
    return clean;
  });
}

export async function getUses(id: string): Promise<Result<{ label: string; href: string }[]>> {
  return asOwner(() => findUses(id));
}

const several = (ids: string[]) => ids.map(String).slice(0, 500);

export async function countUses(ids: string[]): Promise<Result<number>> {
  return asOwner(() => countUsed(several(ids)));
}

export async function deleteMedia(ids: string[]): Promise<Result> {
  return asOwner(async () => {
    await removeMedia(several(ids));
    return null;
  });
}
