import "server-only";
import { createTransport } from "nodemailer";
import type { Site } from "@/lib/content/site";

/** Email is optional. Without SMTP_URL, messages still arrive in the admin inbox. */
export const emailConfigured = () => Boolean(process.env.SMTP_URL);

export function notificationAddress(site: Site): string {
  return site.advanced.notifyEmail || site.identity.email;
}

/** `form` is the name of a form with the owner's own questions, which may not ask who someone is. */
type Incoming = { name: string; email: string; subject: string; message: string; form?: string };

async function send(to: string, subject: string, text: string, replyTo?: { name: string; address: string }) {
  const transport = createTransport(process.env.SMTP_URL);
  await transport.sendMail({ from: process.env.MAIL_FROM || to, to, subject, text, replyTo });
}

export async function notifyOwner(site: Site, { name, email, subject, message, form }: Incoming): Promise<void> {
  const to = notificationAddress(site);
  if (!emailConfigured() || !to) return;
  const who = name || email || "someone";
  const end = `Sent through ${form ? `“${form}”` : "the contact form"} on your portfolio.${email ? " Reply to this email to answer them." : ""}`;
  try {
    await send(
      to,
      form ? `${form}: new answers from ${who}` : subject ? `${subject} (from ${who})` : `New message from ${who}`,
      form ? `${message}\n\n${end}` : `${message}\n\n${name}\n${email}\n\n${end}`,
      email ? { name, address: email } : undefined,
    );
  } catch (error) {
    // The message is already saved, so a mail problem must not reach the visitor.
    console.error("Could not send the notification about a new message:", error);
  }
}

export async function sendTestEmail(to: string): Promise<void> {
  await send(to, "Your portfolio can send email", "This is a test. Messages from your forms will arrive at this address.");
}
