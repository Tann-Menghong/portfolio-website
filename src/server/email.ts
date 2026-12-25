import "server-only";
import { createTransport } from "nodemailer";
import type { Site } from "@/lib/content/site";

/** Email is optional. Without SMTP_URL, messages still arrive in the admin inbox. */
export const emailConfigured = () => Boolean(process.env.SMTP_URL);

export function notificationAddress(site: Site): string {
  return site.advanced.notifyEmail || site.identity.email;
}

type Incoming = { name: string; email: string; subject: string; message: string };

async function send(to: string, subject: string, text: string, replyTo?: { name: string; address: string }) {
  const transport = createTransport(process.env.SMTP_URL);
  await transport.sendMail({ from: process.env.MAIL_FROM || to, to, subject, text, replyTo });
}

export async function notifyOwner(site: Site, message: Incoming): Promise<void> {
  const to = notificationAddress(site);
  if (!emailConfigured() || !to) return;
  try {
    await send(
      to,
      message.subject ? `${message.subject} (from ${message.name})` : `New message from ${message.name}`,
      `${message.message}\n\n${message.name}\n${message.email}\n\nSent through the contact form on your portfolio. Reply to this email to answer them.`,
      { name: message.name, address: message.email },
    );
  } catch (error) {
    // The message is already saved, so a mail problem must not reach the visitor.
    console.error("Could not send the contact form notification:", error);
  }
}

export async function sendTestEmail(to: string): Promise<void> {
  await send(to, "Your portfolio can send email", "This is a test. Contact form messages will arrive at this address.");
}
