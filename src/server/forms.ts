import "server-only";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { messages, pages } from "@/db/schema";
import { parseSections } from "@/lib/content/sections";
import { toCsv } from "@/lib/csv";
import type { Question } from "@/lib/forms";
import { getSite } from "./content";

/** A form on a public page, found by the id of its section. */
export async function findForm(id: unknown): Promise<{ name: string; questions: Question[] } | null> {
  if (typeof id !== "string" || !/^[\w-]{1,60}$/.test(id)) return null;
  const db = await getDb();
  const rows = await db
    .select({ sections: pages.sections })
    .from(pages)
    .where(and(eq(pages.status, "published"), sql`instr(${pages.sections}, ${id}) > 0`));
  for (const row of rows) {
    const section = parseSections(row.sections).find((candidate) => candidate.id === id);
    if (section?.type === "form" && !section.hidden) {
      const { name, heading, questions } = section.props;
      return { name: name.trim() || heading.trim().replace(/\s+/g, " ") || "Form", questions };
    }
  }
  return null;
}

/** The address calls messages from the contact section "contact". In the database they have no form at all. */
export const CONTACT_FORM = "contact";

const inBox = (archived: boolean, form: string) =>
  and(
    archived ? eq(messages.status, "archived") : ne(messages.status, "archived"),
    form ? eq(messages.formId, form === CONTACT_FORM ? "" : form) : undefined,
  );

/** Newest first. The inbox shows a few hundred at most; the spreadsheet has them all. */
export async function listMessages(archived: boolean, form = "") {
  const db = await getDb();
  const rows = await db.select().from(messages).where(inBox(archived, form)).orderBy(desc(messages.createdAt)).limit(300);
  return rows.map((row) => ({ ...row, createdAt: row.createdAt.getTime() }));
}

/** Every form that has been used, under its latest name. */
export async function listForms(): Promise<{ id: string; name: string }[]> {
  const db = await getDb();
  const rows = await db
    // With max(), SQLite takes the other columns from the same row.
    .select({ id: messages.formId, name: messages.form, latest: sql<number>`max(${messages.createdAt})` })
    .from(messages)
    .groupBy(messages.formId)
    .orderBy(desc(sql`max(${messages.createdAt})`));
  return rows.map(({ id, name }) => ({ id: id || CONTACT_FORM, name: id ? name : "Contact form" }));
}

/** Messages as a spreadsheet. For one form, every question gets a column of its own. */
export async function messagesAsCsv(archived: boolean, form = ""): Promise<string> {
  const db = await getDb();
  const [rows, { seo }] = await Promise.all([db.select().from(messages).where(inBox(archived, form)).orderBy(desc(messages.createdAt)), getSite()]);
  // Swedish dates look like 2027-03-31 14:05, which every spreadsheet understands.
  const time = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: seo.timeZone || "UTC" });

  if (form && form !== CONTACT_FORM) {
    const columns = new Map<string, string>();
    for (const { answers } of rows) for (const { id, label } of answers ?? []) if (!columns.has(id)) columns.set(id, label);
    return toCsv([
      ["Date", ...columns.values()],
      ...rows.map(({ createdAt, answers }) => {
        const given = new Map(answers?.map(({ id, value }) => [id, value]));
        return [time.format(createdAt), ...[...columns.keys()].map((id) => given.get(id) ?? "")];
      }),
    ]);
  }
  return toCsv([
    ["Date", "Form", "Name", "Email", "Subject", "Message"],
    ...rows.map((row) => [time.format(row.createdAt), row.form || "Contact form", row.name, row.email, row.subject, row.body]),
  ]);
}
