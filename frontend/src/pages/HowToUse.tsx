import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { getHealth, type HealthStatus } from "../api/client";
import { EmailPreview } from "../components/EmailPreview";

export function HowToUse() {
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch(() => {});
  }, []);

  const interval = health?.reminderIntervalMinutes;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-bold text-ink">How to use</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Someone owes you money. You add them once, log the expense, and the app emails them a reminder written in
        your voice, then keeps following up until you confirm they've paid.
      </p>

      {health && !health.emailConfigured && (
        <div className="mt-4 rounded-xl border border-[var(--color-danger)]/30 bg-[var(--color-danger)]/5 p-4 text-sm text-ink">
          Email sending isn't set up on this server yet. Set <code>RESEND_API_KEY</code> and{" "}
          <code>RESEND_FROM_EMAIL</code> in the backend's <code>.env</code>. You can still try everything below,
          but nothing will be sent.
        </div>
      )}

      <ol className="mt-8 space-y-4">
        <Step number={1} title="Add the person who owes you">
          <p>
            Go to <Link to="/people?add=1" className="font-medium text-ink underline">+ Add People</Link>. Two things
            are required so the email can reach them:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Name</strong>: the email greets them by it ("Hi Rahul,").
            </li>
            <li>
              <strong>Email</strong>: where the reminder is sent.
            </li>
          </ul>
          <p>
            Then add <strong>context</strong>: their relationship to you (friend, roommate, professor) and a short
            description of them. The AI uses it to decide how cheeky or polite to be. Relationships like
            "professor" or "boss" automatically keep reminders formal.
          </p>
          <p>You only do this once per person. After that you just pick them from the list.</p>
        </Step>

        <Step number={2} title="Log the expense">
          <p>
            Click <Link to="/add-expense" className="font-medium text-ink underline">+ Add Expense</Link>. Type it in,
            or upload a bill, receipt, or UPI/Google Pay screenshot and let the app read it. Then pick who was there
            and tick which items each person shared. A bill without line items is split equally.
          </p>
        </Step>

        <Step number={3} title="Review the reminder">
          <p>
            The AI writes a reminder for each person based on who they are, what it was for, and any past reminders.
            Edit it, regenerate it, or pick a different tone before anything goes out. Nothing is sent until you
            click send.
          </p>
        </Step>

        <Step number={4} title="Send it by email">
          <p>
            Click send. They get an email from <strong>"Your name via Unhinged Debt Collector"</strong> that says
            who's asking and for what in the subject, and just your reminder in the body:
          </p>
          <EmailPreview personName="" personEmail="" />
        </Step>

        <Step number={5} title="Follow-ups happen automatically">
          <p>
            Once the first reminder is sent, the app keeps emailing follow-ups
            {interval ? ` every ${interval} minute${interval === 1 ? "" : "s"}` : " on a timer"}, getting more
            dramatic each time, until the debt is marked paid. People marked formal never get the angry tones.
          </p>
        </Step>

        <Step number={6} title="Confirm you got paid">
          <p>
            The app only sends reminders. It can't see your bank or UPI, so <strong>you</strong> confirm when the
            money arrives: open the expense (or the person's page) and click <strong>Mark as paid</strong>.
          </p>
          <p>Follow-ups stop straight away, and they get a short thank-you email.</p>
        </Step>
      </ol>

      <h2 className="mt-10 font-display text-lg font-bold text-ink">Troubleshooting</h2>
      <dl className="mt-3 space-y-4 text-sm">
        <Faq q={'"Doesn\'t have an email address saved yet"'}>
          Open the person from <Link to="/people" className="font-medium text-ink underline">People</Link>, click Edit,
          add their email, then send again.
        </Faq>
        <Faq q="The email never arrived">
          Ask them to check spam. If the server uses Resend's test sender (<code>onboarding@resend.dev</code>),
          Resend only delivers to the address on the Resend account itself. To email anyone else, verify a domain in
          Resend and use it for <code>RESEND_FROM_EMAIL</code>.
        </Faq>
        <Faq q="Where do replies go?">
          Normally to your own inbox, along with a copy of every reminder. If this app has one fixed reply address set
          up, both go there instead. The address in use is shown in the email preview. Your own email is in{" "}
          <Link to="/settings" className="font-medium text-ink underline">Settings</Link>.
        </Faq>
      </dl>
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-4 rounded-2xl border border-border bg-card p-5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent font-display text-sm font-bold text-white">
        {number}
      </span>
      <div className="min-w-0 flex-1 space-y-2 text-sm text-ink-soft">
        <h2 className="font-semibold text-ink">{title}</h2>
        {children}
      </div>
    </li>
  );
}

function Faq({ q, children }: { q: string; children: ReactNode }) {
  return (
    <div>
      <dt className="font-medium text-ink">{q}</dt>
      <dd className="mt-1 text-ink-soft">{children}</dd>
    </div>
  );
}
