import { z } from "zod";
import { bool, id, linkValue, oneOf, str } from "./content/values";

/** Forms with questions of the owner's own. What is asked lives in a page section; answers arrive in Messages. */

export const QUESTION_KINDS = {
  name: "Name",
  email: "Email address",
  text: "Short text",
  long: "Long text",
  phone: "Phone number",
  url: "Web address",
  number: "Number",
  date: "Date",
  radio: "Pick one, from a list",
  select: "Pick one, from a menu",
  checks: "Pick several",
  agree: "Agreement",
  title: "Heading between questions",
} as const;
export type QuestionKind = keyof typeof QUESTION_KINDS;

export const question = z.object({
  id: id(),
  kind: oneOf(Object.keys(QUESTION_KINDS) as [QuestionKind, ...QuestionKind[]], "text"),
  label: str(),
  help: str(),
  /** What there is to choose from, one per line. */
  options: str(),
  /** For an agreement: the page that says what someone agrees to. */
  link: linkValue,
  required: bool(false),
  half: bool(false),
});
export type Question = z.output<typeof question>;

export const offersChoice = (kind: unknown) => kind === "radio" || kind === "select" || kind === "checks";
export const optionsOf = ({ options }: Question) => [...new Set(options.split("\n").map((line) => line.trim()).filter(Boolean))];
export const labelOf = ({ label, kind }: Question) => label.trim() || QUESTION_KINDS[kind];

/** Leaves out questions nobody could answer yet, because there is nothing to choose from. */
export const askable = (questions: Question[]) => questions.filter((item) => !offersChoice(item.kind) || optionsOf(item).length > 0);

/** What an input for this question is called. */
export const inputName = ({ id }: Pick<Question, "id">) => `q-${id}`;

export type Answer = { id: string; label: string; value: string };
export type AnswerProblem = "missing" | "invalid";

const LONGEST = 8000;
const SHORT = 500;

function clean(item: Question, given: string[]): { value: string; valid: boolean } {
  const text = (given[0] ?? "").replace(/\r\n?/g, "\n").trim().slice(0, item.kind === "long" ? LONGEST : SHORT);
  const when = (valid: boolean, value = text) => ({ value, valid: !text || valid });
  switch (item.kind) {
    case "email":
      return when(z.email().safeParse(text).success);
    case "url": {
      // People leave out the first part, and browsers insist on it.
      const full = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;
      return text ? when(/^https?:\/\/[^\s/]+\.[^\s/]/i.test(full) && URL.canParse(full), full) : when(true);
    }
    case "number":
      return when(Number.isFinite(Number(text)));
    case "date":
      return when(z.iso.date().safeParse(text).success);
    case "radio":
    case "select":
      return when(optionsOf(item).includes(text));
    case "checks":
      return { value: optionsOf(item).filter((option) => given.includes(option)).join("\n"), valid: true };
    case "agree":
      return { value: given.length ? "Yes" : "", valid: true };
    default:
      return when(true);
  }
}

/** Checks what a visitor sent against the questions as they are stored, never as the visitor's browser says they are. */
export function checkAnswers(questions: Question[], read: (item: Question) => string[]) {
  const answers: Answer[] = [];
  const problems: Record<string, AnswerProblem> = {};
  /** The first name and email address asked for say who it's from. */
  const from = { name: "", email: "" };
  for (const item of askable(questions)) {
    if (item.kind === "title") continue;
    const { value, valid } = clean(item, read(item));
    if (item.required && !value) problems[item.id] = "missing";
    else if (!valid) problems[item.id] = "invalid";
    if (item.kind === "name" || item.kind === "email") from[item.kind] ||= value;
    const label = item.kind === "agree" ? `${labelOf(item)} ${item.link.label}`.trim() : labelOf(item);
    answers.push({ id: item.id, label, value });
  }
  return { answers, problems, from };
}

/** Answers as plain text, for email and for quoting in a reply. */
export const answersAsText = (answers: Answer[]) =>
  answers
    .filter(({ value }) => value)
    .map(({ label, value }) => (value.includes("\n") ? `${label}\n${value}` : `${/[?:.!]$/.test(label) ? label : `${label}:`} ${value}`))
    .join("\n\n");
