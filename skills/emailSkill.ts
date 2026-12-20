/**
 * Email Skill — the only thing allowed to actually send. It never generates
 * or edits a message and never decides what to send; it emails exactly the
 * approved text it's given, to the email address saved on the person's
 * profile, via Resend (backend/tools/sendEmail.ts).
 */

import { sendEmail } from "../backend/tools/sendEmail.js";
import type { Person } from "../backend/database/database.js";

export class NoEmailAddressError extends Error {
  constructor(person: Person) {
    super(`${person.name} doesn't have an email address saved yet — add one on their profile, then try sending again.`);
    this.name = "NoEmailAddressError";
  }
}

export interface SendResult {
  success: boolean;
  message: string;
  messageId?: string;
}

export function hasEmail(person: Person): boolean {
  return Boolean(person.email?.trim());
}

export interface EmailFraming {
  subject: string;
  /** Who is asking — the app-user's own name, so the recipient knows who the email is really from. */
  senderName: string;
  /** REPLY_COPY_EMAIL, else the sender's account email: the friend's replies go here, and so does a blind copy. */
  replyTo: string | null;
}

export async function sendApprovedMessage(person: Person, message: string, framing: EmailFraming): Promise<SendResult> {
  if (!hasEmail(person)) {
    throw new NoEmailAddressError(person);
  }

  const result = await sendEmail({
    to: person.email!.trim(),
    subject: framing.subject,
    // The body is exactly the approved message, nothing added — who it's from is already in the
    // sender name and subject.
    message,
    fromName: `${framing.senderName} via Unhinged Debt Collector`,
    fromLocalPart: framing.senderName,
    replyTo: framing.replyTo ?? undefined,
    // The sender gets a blind copy, so they see exactly what their friend received.
    copyTo: framing.replyTo ?? undefined,
    confirm: true,
  });

  return { success: result.success, message: result.message, messageId: result.messageId };
}
