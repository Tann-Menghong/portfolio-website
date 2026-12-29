import "./helpers/database";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb, schema } from "@/db";
import { createSection, type Section } from "@/lib/content/sections";
import { parseSite } from "@/lib/content/site";
import { EMPTY_SEO } from "@/lib/content/values";
import { toCsv } from "@/lib/csv";
import { answersAsText, checkAnswers, inputName, question, type Question } from "@/lib/forms";
import { gistOf, senderOf } from "@/lib/messages";
import { sendForm } from "@/server/actions/contact";
import { notifyOwner } from "@/server/email";
import { LIMITS } from "@/server/limits";
import { findForm, listForms, listMessages, messagesAsCsv } from "@/server/forms";

let visitor = "";
const sendMail = vi.hoisted(() => vi.fn());
vi.mock("nodemailer", () => ({ createTransport: () => ({ sendMail }) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": visitor }) }));
vi.mock("next/server", () => ({ after: (work: () => unknown) => work() }));

const { messages, pages } = schema;
const ask = (kind: Question["kind"], values: Partial<Question> = {}) => question.parse({ id: kind, kind, label: kind, ...values });
const check = (item: Question, ...given: string[]) => {
  const { answers, problems } = checkAnswers([item], () => given);
  return problems[item.id] ?? answers[0].value;
};

describe("checking answers", () => {
  it("wants something for every question that needs an answer", () => {
    const required = [ask("name", { required: true }), ask("checks", { options: "a\nb", required: true }), ask("agree", { required: true }), ask("text")];
    const { problems } = checkAnswers(required, () => ["  "].slice(1));
    expect(problems).toEqual({ name: "missing", checks: "missing", agree: "missing" });
    expect(check(ask("text", { required: true }), "   ")).toBe("missing");
  });

  it("checks what each kind of answer looks like", () => {
    expect(check(ask("email"), " mara@example.com ")).toBe("mara@example.com");
    expect(check(ask("email"), "mara@")).toBe("invalid");
    expect(check(ask("number"), "12.5")).toBe("12.5");
    expect(check(ask("number"), "twelve")).toBe("invalid");
    expect(check(ask("date"), "2027-02-28")).toBe("2027-02-28");
    expect(check(ask("date"), "2027-02-31")).toBe("invalid");
    expect(check(ask("date"), "tomorrow")).toBe("invalid");
    expect(check(ask("agree"), "yes")).toBe("Yes");
    expect(check(ask("long"), "one\r\ntwo")).toBe("one\ntwo");
  });

  it("completes a web address, and refuses one that could run code", () => {
    expect(check(ask("url"), "example.com/work")).toBe("https://example.com/work");
    expect(check(ask("url"), "http://example.com")).toBe("http://example.com");
    expect(check(ask("url"), "")).toBe("");
    expect(check(ask("url"), "javascript:alert(1)")).toBe("invalid");
    expect(check(ask("url"), "not an address")).toBe("invalid");
  });

  it("only accepts what there is to choose from", () => {
    const options = "Small\n Large \n\nSmall";
    expect(check(ask("select", { options }), "Large")).toBe("Large");
    expect(check(ask("radio", { options }), "Huge")).toBe("invalid");
    expect(check(ask("checks", { options }), "Large", "Huge", "Small")).toBe("Small\nLarge");
  });

  it("skips headings, and questions with nothing to choose from", () => {
    const { answers, problems } = checkAnswers([ask("title", { required: true }), ask("select", { required: true })], () => []);
    expect({ answers, problems }).toEqual({ answers: [], problems: {} });
  });

  it("takes the sender from the first name and email address asked for", () => {
    const questions = [ask("name", { id: "a" }), ask("email", { id: "b" }), ask("name", { id: "c" })];
    expect(checkAnswers(questions, ({ id }) => [{ a: "Mara", b: "mara@example.com", c: "Someone else" }[id]!]).from).toEqual({ name: "Mara", email: "mara@example.com" });
  });

  it("says what someone agreed to", () => {
    const link = { label: "privacy policy", href: "/privacy", newTab: false };
    expect(checkAnswers([ask("agree", { label: "I agree to the", link })], () => ["yes"]).answers[0].label).toBe("I agree to the privacy policy");
  });

  it("writes answers as text, without the empty ones", () => {
    const answers = [
      { id: "1", label: "Budget", value: "$5,000" },
      { id: "2", label: "When?", value: "In May" },
      { id: "3", label: "Phone", value: "" },
      { id: "4", label: "Needs", value: "A\nB" },
    ];
    expect(answersAsText(answers)).toBe("Budget: $5,000\n\nWhen? In May\n\nNeeds\nA\nB");
  });
});

describe("a spreadsheet of messages", () => {
  it("puts quotes where they are needed", () => {
    expect(toCsv([["a", "b, c"], ['say "hi"', "two\nlines"]])).toBe('\uFEFFa,"b, c"\r\n"say ""hi""","two\nlines"\r\n');
  });

  it("never lets a visitor’s answer run as a formula", () => {
    for (const value of ["=1+1", "@SUM(A1)", "+cmd|' /C calc'!A0", "-2+3+cmd", "\t=1+1"]) expect(toCsv([[value]])).toContain(`'${value}`);
    // Numbers and phone numbers stay as they are.
    for (const value of ["-12.50", "+1 (555) 010-0200", "12"]) expect(toCsv([[value]])).toBe(`\uFEFF${value}\r\n`);
  });
});

describe("in the inbox", () => {
  it("says who a message is from and what it’s about", () => {
    const plain = { name: "Mara", email: "mara@example.com", subject: "", body: "Hello", form: "", answers: null };
    expect(senderOf(plain)).toBe("Mara");
    expect(gistOf(plain)).toBe("Hello");
    expect(gistOf({ ...plain, subject: "Workshop" })).toBe("Workshop");
    const answers = [
      { id: "1", label: "Name", value: "Mara" },
      { id: "2", label: "Needs", value: "A\nB" },
      { id: "3", label: "Phone", value: "" },
    ];
    expect(gistOf({ ...plain, form: "Brief", answers })).toBe("Brief: A, B");
    expect(senderOf({ name: "", email: "" })).toBe("Someone");
  });
});

describe("telling the owner by email", () => {
  const site = parseSite({ identity: { email: "owner@example.com" } });
  const mailed = async (message: Partial<Parameters<typeof notifyOwner>[1]>) => {
    sendMail.mockClear();
    vi.stubEnv("SMTP_URL", "smtp://localhost");
    await notifyOwner(site, { name: "", email: "", subject: "", message: "Budget: $5,000", ...message });
    vi.unstubAllEnvs();
    return sendMail.mock.calls[0][0];
  };

  it("names the form, and answers go to whoever filled it in", async () => {
    expect(await mailed({ form: "Brief", name: "Mara", email: "mara@example.com" })).toMatchObject({
      to: "owner@example.com",
      subject: "Brief: new answers from Mara",
      text: "Budget: $5,000\n\nSent through “Brief” on your portfolio. Reply to this email to answer them.",
      replyTo: { name: "Mara", address: "mara@example.com" },
    });
    expect(await mailed({ name: "Mara", email: "mara@example.com", message: "Hello" })).toMatchObject({
      subject: "New message from Mara",
      text: "Hello\n\nMara\nmara@example.com\n\nSent through the contact form on your portfolio. Reply to this email to answer them.",
    });
  });

  it("doesn’t offer a reply to a form without an email address", async () => {
    const mail = await mailed({ form: "Guest list" });
    expect(mail.subject).toBe("Guest list: new answers from someone");
    expect(mail.text).toBe("Budget: $5,000\n\nSent through “Guest list” on your portfolio.");
    expect(mail.replyTo).toBeUndefined();
  });
});

describe("sending a form", () => {
  const form = (props: object, extra: object = {}) => ({ ...createSection("form", props), ...extra });
  const publish = async (sections: Section[], status: "draft" | "published" = "published") => {
    const db = await getDb();
    const now = new Date();
    const id = `page-${Math.random()}`;
    await db.insert(pages).values({ id, slug: id, title: "Page", status, sections, seo: EMPTY_SEO, createdAt: now, updatedAt: now });
  };
  const send = (id: string, values: Record<string, string | string[]>) => {
    const data = new FormData();
    data.set("form", id);
    for (const [key, value] of Object.entries(values)) for (const one of [value].flat()) data.append(key === "company-website" ? key : inputName({ id: key }), one);
    return sendForm({ status: "idle" }, data);
  };

  const questions = [
    ask("name", { id: "who", label: "Your name", required: true }),
    ask("email", { id: "mail", label: "Your email" }),
    ask("checks", { id: "what", label: "What do you need?", options: "Design\nCode" }),
  ];
  let brief: Section;

  beforeEach(async () => {
    visitor = String(Math.random());
    const db = await getDb();
    await db.delete(messages);
    brief = form({ name: "Brief", questions });
    await publish([createSection("text"), brief]);
  });

  it("finds forms by their section, on public pages only", async () => {
    expect(await findForm(brief.id)).toEqual({ name: "Brief", questions });
    const [draft, hidden, unnamed] = [form({}), form({}, { hidden: true }), form({ name: "", heading: "Say\nhello" })];
    await publish([draft], "draft");
    await publish([hidden, unnamed]);
    expect(await findForm(draft.id)).toBeNull();
    expect(await findForm(hidden.id)).toBeNull();
    expect((await findForm(unnamed.id))?.name).toBe("Say hello");
    expect(await findForm("nowhere")).toBeNull();
    expect(await findForm("%")).toBeNull();
    expect(await findForm([brief.id])).toBeNull();
  });

  it("keeps every answer, in the owner’s own words", async () => {
    // Labels and options come from the page, whatever the visitor's browser sends.
    const state = await send(brief.id, { who: "Mara", mail: "mara@example.com", what: ["Code", "Something else"], extra: "x" });
    expect(state.status).toBe("sent");
    const [message] = await listMessages(false);
    expect(message).toMatchObject({ name: "Mara", email: "mara@example.com", form: "Brief", formId: brief.id, status: "new" });
    expect(message.answers).toEqual([
      { id: "who", label: "Your name", value: "Mara" },
      { id: "mail", label: "Your email", value: "mara@example.com" },
      { id: "what", label: "What do you need?", value: "Code" },
    ]);
    expect(message.body).toBe("Your name: Mara\n\nYour email: mara@example.com\n\nWhat do you need? Code");
  });

  it("sends back what was typed when something is wrong", async () => {
    const state = await send(brief.id, { who: "", mail: "mara@", what: ["Design"] });
    expect(state).toEqual({ status: "check", problems: { who: "missing", mail: "invalid" }, values: { who: [""], mail: ["mara@"], what: ["Design"] } });
    expect(await listMessages(false)).toEqual([]);
  });

  it("stores nothing for bots, and nothing when nothing was filled in", async () => {
    expect((await send(brief.id, { who: "Bot", "company-website": "https://example.com" })).status).toBe("sent");
    const open = form({ questions: [ask("text")] });
    await publish([open]);
    expect((await send(open.id, { text: " " })).status).toBe("check");
    expect((await send("nowhere", { who: "Mara" })).status).toBe("failed");
    expect(await listMessages(false)).toEqual([]);
  });

  it("stops after too many from one place", async () => {
    const results: string[] = [];
    for (let i = 0; i <= LIMITS.form.max; i++) results.push((await send(brief.id, { who: "Mara" })).status);
    expect(results.filter((status) => status === "sent")).toHaveLength(LIMITS.form.max);
    expect(results.at(-1)).toBe("limited");
  });

  it("filters and downloads by form", async () => {
    const db = await getDb();
    await send(brief.id, { who: "Mara", what: ["Design", "Code"] });
    await db.insert(messages).values({ id: "m", name: "Ira", email: "ira@example.com", subject: "Hi", body: "Hello, there", createdAt: new Date(0) });
    expect(await listForms()).toEqual([
      { id: brief.id, name: "Brief" },
      { id: "contact", name: "Contact form" },
    ]);
    expect((await listMessages(false, "contact")).map(({ name }) => name)).toEqual(["Ira"]);
    expect((await listMessages(false, brief.id)).map(({ name }) => name)).toEqual(["Mara"]);
    expect(await listMessages(true)).toEqual([]);

    const [head, row] = (await messagesAsCsv(false, brief.id)).slice(1).split("\r\n");
    expect(head).toBe("Date,Your name,Your email,What do you need?");
    expect(row).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2},Mara,,"Design\nCode"$/);
    expect(await messagesAsCsv(false, "contact")).toContain('1970-01-01 00:00,Contact form,Ira,ira@example.com,Hi,"Hello, there"');

    // A question that was removed since keeps its column, and a new name shows in the filter.
    await db.update(messages).set({ form: "Old name", createdAt: new Date(1) }).where(eq(messages.formId, brief.id));
    await db.insert(messages).values({ id: "n", name: "Bo", email: "", body: "", formId: brief.id, form: "New name", answers: [{ id: "size", label: "Size", value: "L" }], createdAt: new Date(2) });
    expect(await listForms()).toContainEqual({ id: brief.id, name: "New name" });
    expect((await messagesAsCsv(false, brief.id)).slice(1).split("\r\n")[0]).toBe("Date,Size,Your name,Your email,What do you need?");
  });
});
