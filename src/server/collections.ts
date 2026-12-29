import "server-only";
import { filledIn, readValue, readValues, type EntryField, type Values } from "@/lib/content/collections";
import { chooseEntries } from "@/lib/content/entry-lists";
import { stripHtml, truncate } from "@/lib/text";
import type { RenderContext } from "@/site/context";
import { getListPaths, nextOf } from "./content";
import { cleanRich, renderRich } from "./rich";

const richOnly = (fields: EntryField[]) => fields.filter((field) => field.kind === "rich");

/** Turns whatever a form or a backup sent into values that are complete, valid and safe to show. */
export function cleanValues(fields: EntryField[], raw: Values): Values {
  const values = readValues(fields, raw);
  for (const { id } of richOnly(fields)) values[id] = cleanRich(readValue("rich", values[id]));
  return values;
}

/** The formatted texts of an entry, ready for its page. */
export const renderTexts = (fields: EntryField[], values: Values): Record<string, string> =>
  Object.fromEntries(richOnly(fields).map(({ id }) => [id, renderRich(readValue("rich", values[id]))]));

/** An entry's own opening words, for search results when nobody wrote a description. */
export function entrySummary(fields: EntryField[], values: Values): string {
  const texts = filledIn(fields, values).filter((item) => item.kind === "long" || item.kind === "rich");
  const first = texts.find((item) => item.kind === "long") ?? texts[0];
  return first ? truncate(stripHtml(String(first.value)), 200) : "";
}

/** What surrounds an entry on its page: the way back to the list, and the one that comes after it there. */
export async function around(entry: { id: string }, collection: { id: string }, ctx: RenderContext) {
  const { path, order, only } = (await getListPaths()).collection(collection.id);
  const own = ctx.catalog.collections.find(({ id }) => id === collection.id);
  if (!own) return { listHref: path, next: null };
  const { today } = ctx.catalog;
  const { language } = ctx.site.seo;
  // An upcoming event leads to the next upcoming one. One that has left the list still leads somewhere.
  const [listed, all] = [only, ""].map((only) => chooseEntries({ order, only, limit: 0 }, own, { today, language }));
  return { listHref: path, next: nextOf(listed.some(({ id }) => id === entry.id) ? listed : all, entry.id) };
}
