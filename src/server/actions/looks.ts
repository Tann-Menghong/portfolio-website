"use server";

import { getDb } from "@/db";
import { settings } from "@/db/schema";
import { MAX_LOOKS, parseLook, type Look } from "@/lib/theme/looks";
import { asOwner, Problem, type Result } from "@/server/auth";
import { getLooks, LOOKS_KEY } from "@/server/looks";

/** Adds a look, or replaces the one with the same id. Returns the whole list. */
export async function putLook(input: Look): Promise<Result<Look[]>> {
  return asOwner(async () => {
    const look = parseLook(input);
    if (!look) throw new Problem("Give the look a name of up to 60 characters.");
    const looks = await getLooks();
    const at = looks.findIndex(({ id }) => id === look.id);
    if (at < 0 && looks.length >= MAX_LOOKS) throw new Problem(`You can keep up to ${MAX_LOOKS} looks. Delete one first.`);
    return store(at < 0 ? [...looks, look] : looks.with(at, look));
  });
}

export async function removeLook(id: string): Promise<Result<Look[]>> {
  return asOwner(async () => store((await getLooks()).filter((look) => look.id !== id)));
}

async function store(looks: Look[]): Promise<Look[]> {
  const db = await getDb();
  const updatedAt = new Date();
  await db
    .insert(settings)
    .values({ key: LOOKS_KEY, value: looks, updatedAt })
    .onConflictDoUpdate({ target: settings.key, set: { value: looks, updatedAt } });
  return looks;
}
