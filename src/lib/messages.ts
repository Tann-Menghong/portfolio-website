import type { Answer } from "./forms";

type Message = { name: string; email: string; subject: string; body: string; form: string; answers: Answer[] | null };

/** Not every form asks who someone is. */
export const senderOf = ({ name, email }: Pick<Message, "name" | "email">) => name || email || "Someone";

/** What a message is about, in one line. */
export function gistOf({ name, email, subject, body, form, answers }: Message): string {
  if (!answers) return subject || body;
  const said = answers.filter(({ value }) => value && value !== name && value !== email).map(({ value }) => value.replace(/\n/g, ", "));
  return `${form}: ${said.join(", ")}`;
}
