"use server";

import { after } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { messages } from "@/db/schema";
import { newId } from "@/lib/id";
import { getSite } from "@/server/content";
import { notifyOwner } from "@/server/email";
import { allow, clientAddress } from "@/server/limits";

const FIELDS = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.email().max(200),
  subject: z.string().trim().max(200),
  message: z.string().trim().min(1).max(8000),
});

export type ContactState = {
  status: "idle" | "sent" | "missing" | "limited" | "failed";
  values?: { name: string; email: string; subject: string; message: string };
};

/** Public: the contact form. Stores the message, then emails the owner if email is set up. */
export async function sendMessage(_: ContactState, form: FormData): Promise<ContactState> {
  const read = (key: string) => String(form.get(key) ?? "").slice(0, 10_000);
  const values = { name: read("name"), email: read("email").trim(), subject: read("subject"), message: read("message") };

  // People never see this field. Bots fill it in, and get told what they want to hear.
  if (read("company-website")) return { status: "sent" };

  const parsed = FIELDS.safeParse(values);
  if (!parsed.success) return { status: "missing", values };
  try {
    if (!(await allow("contact", await clientAddress()))) return { status: "limited", values };
    const { message, ...rest } = parsed.data;
    const db = await getDb();
    await db.insert(messages).values({ id: newId(), ...rest, body: message, createdAt: new Date() });
    const site = await getSite();
    after(() => notifyOwner(site, parsed.data));
    return { status: "sent" };
  } catch (error) {
    console.error("Contact form:", error);
    return { status: "failed", values };
  }
}
