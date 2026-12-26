import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { settings } from "@/db/schema";
import { parseLooks, type Look } from "@/lib/theme/looks";

export const LOOKS_KEY = "looks";

export async function getLooks(): Promise<Look[]> {
  const db = await getDb();
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, LOOKS_KEY));
  return parseLooks(row?.value);
}
