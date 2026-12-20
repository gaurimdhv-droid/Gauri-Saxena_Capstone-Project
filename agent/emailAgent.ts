/**
 * Email Agent — the addressable interface debtCollectorAgent (Main Agent)
 * calls to actually send. Delegates to skills/emailSkill.ts, which emails
 * the person via Resend. Never generates or edits a message — it sends
 * exactly the approved text it's given.
 */

import { sendApprovedMessage, NoEmailAddressError, type EmailFraming, type SendResult } from "../skills/emailSkill.js";
import type { Person } from "../backend/database/database.js";

export { NoEmailAddressError };
export type { EmailFraming, SendResult };

export function sendMessage(person: Person, message: string, framing: EmailFraming): Promise<SendResult> {
  return sendApprovedMessage(person, message, framing);
}
