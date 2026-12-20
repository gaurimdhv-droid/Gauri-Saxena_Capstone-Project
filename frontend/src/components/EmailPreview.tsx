import { useAuth } from "../context/AuthContext";

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Shows what the person will actually receive — mirrors skills/emailSkill.ts: sender display name,
 * subject, and a body that is just the reminder itself.
 */
export function EmailPreview({ personName, personEmail }: { personName: string; personEmail: string }) {
  const { user } = useAuth();
  const sender = user?.name?.trim() || "You";
  const name = personName.trim() || "Rahul";
  const email = personEmail.trim() || "rahul@gmail.com";

  return (
    <div className="rounded-xl border border-dashed border-border bg-paper p-4 text-sm">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-faint">
        What {personName.trim() || "they"} will receive
      </p>
      <div className="space-y-0.5 text-xs text-ink-faint">
        <p>
          <span className="font-medium text-ink-soft">From:</span> {sender} via Unhinged Debt Collector
        </p>
        <p>
          <span className="font-medium text-ink-soft">To:</span> {email}
        </p>
        {user?.replyCopyEmail && (
          <p>
            <span className="font-medium text-ink-soft">Replies and your copy go to:</span> {user.replyCopyEmail}
          </p>
        )}
        <p>
          <span className="font-medium text-ink-soft">Subject:</span> {sender} has asked you to pay ₹850 for Dominos
        </p>
      </div>
      <div className="mt-3 space-y-2 border-t border-border pt-3 text-ink-soft">
        <p className="italic text-ink-faint">…just your reminder, in a tone that fits who {name} is…</p>
      </div>
    </div>
  );
}
