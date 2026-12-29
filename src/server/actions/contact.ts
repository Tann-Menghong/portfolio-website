"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { messages } from "@/db/schema";
import { answersAsText, checkAnswers, inputName, type AnswerProblem } from "@/lib/forms";
import { newId } from "@/lib/id";
import { getSite } from "@/server/content";
import { notifyOwner } from "@/server/email";
import { findForm } from "@/server/forms";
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

export type FormState = {
  status: "idle" | "sent" | "check" | "limited" | "failed";
  /** By question. Sent back so nobody has to type anything twice. */
  values?: Record<string, string[]>;
  problems?: Record<string, AnswerProblem>;
};

/** Public: a form with the owner's own questions, which are looked up here rather than taken from the visitor. */
export async function sendForm(_: FormState, data: FormData): Promise<FormState> {
  if (data.get("company-website")) return { status: "sent" };
  const section = String(data.get("form") ?? "");
  let values: FormState["values"];
  try {
    const form = await findForm(section);
    if (!form) return { status: "failed" };
    const given = (item: { id: string }) =>
      data
        .getAll(inputName(item))
        .slice(0, 100)
        .map((value) => String(value).slice(0, 10_000));
    values = Object.fromEntries(form.questions.map((item) => [item.id, given(item)]));

    const { answers, problems, from } = checkAnswers(form.questions, given);
    if (Object.keys(problems).length) {
      // The questions may have changed since the page was opened. This brings in the new ones.
      refresh();
      return { status: "check", values, problems };
    }
    // Nothing filled in at all, on a form where everything is optional.
    if (!answers.some(({ value }) => value)) return { status: "check", values };
    if (!(await allow("form", await clientAddress()))) return { status: "limited", values };

    const body = answersAsText(answers);
    const db = await getDb();
    await db.insert(messages).values({ id: newId(), ...from, body, formId: section, form: form.name, answers, createdAt: new Date() });
    const site = await getSite();
    after(() => notifyOwner(site, { ...from, subject: "", message: body, form: form.name }));
    return { status: "sent" };
  } catch (error) {
    console.error("Form:", error);
    return { status: "failed", values };
  }
}
