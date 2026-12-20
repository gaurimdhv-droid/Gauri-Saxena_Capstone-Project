import { z } from "zod";

export const sendEmailInputSchema = z.object({
  to: z.string().email().describe("Recipient email address"),
  subject: z.string().min(1).describe("Email subject line"),
  message: z.string().min(1).describe("Plain-text body of the email"),
  fromName: z
    .string()
    .optional()
    .describe("Display name shown as the sender, e.g. \"Gauri via Unhinged Debt Collector\""),
  replyTo: z.string().email().optional().describe("Where replies go — the app-user's own email"),
  copyTo: z
    .string()
    .email()
    .optional()
    .describe("Blind-copies the email here (the app-user's own inbox) so they see exactly what was sent"),
  fromLocalPart: z
    .string()
    .optional()
    .describe("Name to put before the @ of the sender address, e.g. \"gauri\" → gauri@yourdomain.com"),
  confirm: z
    .boolean()
    .describe("Safety check. Must be explicitly set to true or no email is sent."),
});

export type SendEmailInput = z.infer<typeof sendEmailInputSchema>;

export interface SendEmailResult {
  success: boolean;
  message: string;
  /** Resend's id for the sent email. */
  messageId?: string;
}

/** True once a Resend API key and a sender address are both configured. */
export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);
}

/** Removes the API key from a string so it can never leak into tool output, logs, or errors. */
function redactKey(key: string, text: string): string {
  return key ? text.split(key).join("[REDACTED]") : text;
}

/** "Gauri Saxena" → "gauri.saxena" — safe to put before the @ of an email address. */
function toLocalPart(name: string): string {
  return name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "")
    .slice(0, 40);
}

/**
 * Builds the sender from RESEND_FROM_EMAIL: swaps in the display name and, when a local part is
 * given, the part before the @ too ("hi@yourdomain.com" → "gauri@yourdomain.com"), so the person
 * can see who it's from straight from their inbox list. Resend lets any address on a verified
 * domain send; its test sender (onboarding@resend.dev) only works exactly as is, so it's left alone.
 */
function buildFrom(from: string, displayName?: string, localPart?: string): string {
  let address = from.match(/<([^>]+)>/)?.[1] ?? from.trim();
  const domain = address.split("@")[1] ?? "";
  const safeLocal = localPart ? toLocalPart(localPart) : "";
  if (safeLocal && domain && domain.toLowerCase() !== "resend.dev") address = `${safeLocal}@${domain}`;
  const safeName = displayName?.replace(/["<>\r\n]/g, "").trim();
  return safeName ? `"${safeName}" <${address}>` : `<${address}>`;
}

/**
 * Resend's test sender (onboarding@resend.dev) rejects the whole send if any recipient, BCC
 * included, isn't the Resend account's own email, so the copy is only added once a real domain is
 * verified. Also skipped when it would just send the same person a second copy.
 */
function shouldCopy(from: string, to: string, copyTo: string | undefined): copyTo is string {
  if (!copyTo || copyTo.trim().toLowerCase() === to.trim().toLowerCase()) return false;
  const address = from.match(/<([^>]+)>/)?.[1] ?? from.trim();
  return (address.split("@")[1] ?? "").toLowerCase() !== "resend.dev";
}

/**
 * Sends one plain-text email through Resend (https://resend.com/docs/api-reference/emails/send-email).
 * RESEND_FROM_EMAIL must be an address on a domain verified in Resend — or `onboarding@resend.dev`
 * for testing, which Resend only delivers to the email address of your own Resend account.
 */
export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const { to, subject, message, fromName, fromLocalPart, replyTo, copyTo, confirm } = sendEmailInputSchema.parse(input);

  if (!confirm) {
    return { success: false, message: "Aborted: confirm was false. No email was sent." };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from) {
    return {
      success: false,
      message: "Email isn't configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL in your .env file.",
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromName || fromLocalPart ? buildFrom(from, fromName, fromLocalPart) : from,
        to: [to],
        subject,
        text: message,
        ...(replyTo ? { reply_to: replyTo } : {}),
        ...(shouldCopy(from, to, copyTo) ? { bcc: [copyTo] } : {}),
      }),
    });

    const data = (await response.json().catch(() => null)) as { id?: string; message?: string } | null;

    if (!response.ok || !data?.id) {
      return {
        success: false,
        message: redactKey(apiKey, `Resend API error: ${data?.message ?? response.statusText}`),
      };
    }

    return { success: true, message: "Email sent successfully.", messageId: data.id };
  } catch (error) {
    const errorText = error instanceof Error ? error.message : String(error);
    return { success: false, message: redactKey(apiKey, `Failed to send email: ${errorText}`) };
  }
}
