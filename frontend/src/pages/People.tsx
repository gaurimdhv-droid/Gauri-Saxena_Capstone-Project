import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { createPerson, listPeople, removePerson, type PersonSummary } from "../api/client";
import { formatCurrency } from "../lib/format";
import { ErrorBanner } from "../components/ErrorBanner";
import { EMAIL_PATTERN, EmailPreview } from "../components/EmailPreview";

export function People() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [people, setPeople] = useState<PersonSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The header's "+ Add People" button links here with ?add=1 to open this same existing
  // add-person form immediately, rather than landing on the plain list.
  const [adding, setAdding] = useState(searchParams.get("add") === "1");
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [relationship, setRelationship] = useState("");
  const [notes, setNotes] = useState("");
  const [keepFormal, setKeepFormal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  function load() {
    setError(null);
    listPeople()
      .then((res) => setPeople(res.people))
      .catch((err) => setError(err instanceof Error ? err.message : "Couldn't load people."));
  }

  useEffect(load, []);

  // The `useState` above only catches `?add=1` on first mount — clicking the header's "+ Add
  // People" link while already on this page (a very likely case, since the nav tab sits right
  // next to it) doesn't remount the component, so it wouldn't otherwise open the form. This
  // re-checks on every navigation and clears the param afterward so it doesn't linger in the URL.
  useEffect(() => {
    if (searchParams.get("add") !== "1") return;
    setAdding(true);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("add");
        return next;
      },
      { replace: true }
    );
  }, [searchParams, setSearchParams]);

  async function handleAdd() {
    setAddError(null);
    if (!name.trim()) {
      setAddError("Add their name — it's how the email greets them.");
      return;
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      setAddError("Add a valid email address — it's where their reminders are sent.");
      return;
    }
    setSaving(true);
    try {
      await createPerson({
        name: name.trim(),
        email: email.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        relationship: relationship.trim() || undefined,
        notes: notes.trim() || undefined,
        keepFormal,
      });
      setName("");
      setEmail("");
      setPhoneNumber("");
      setRelationship("");
      setNotes("");
      setKeepFormal(false);
      setAdding(false);
      load();
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Couldn't add this person.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(person: PersonSummary) {
    const unpaid =
      person.openDebts > 0
        ? `${person.openDebts} unpaid debt${person.openDebts === 1 ? "" : "s"} (${formatCurrency(person.totalOwed)}) and any`
        : "Any";
    if (
      !window.confirm(
        `Remove ${person.name}?\n\n${unpaid} other debts recorded for them, plus their reminder history, will be removed too. Your expenses stay as they are.`
      )
    ) {
      return;
    }
    setRemoveError(null);
    setRemovingId(person.id);
    try {
      await removePerson(person.id);
      setPeople((prev) => prev?.filter((p) => p.id !== person.id) ?? prev);
    } catch (err) {
      setRemoveError(err instanceof Error ? err.message : "Couldn't remove this person.");
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-ink">People</h1>
      </div>

      {adding && (
        <div className="mb-6 space-y-5 rounded-2xl border border-border bg-card p-5">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Add a person</h2>
            <p className="text-sm text-ink-soft">
              When someone owes you money, the app emails them a reminder on your behalf. It needs two things
              to send it, and a bit of context to get the tone right.
            </p>
          </div>

          <div className="space-y-3">
            <StepHeading number={1} title="Who are they, and where should the email go?" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Name *" value={name} onChange={setName} placeholder="Rahul" />
              <Field
                label="Email *"
                type="email"
                value={email}
                onChange={setEmail}
                placeholder="rahul@gmail.com"
              />
            </div>
            <EmailPreview personName={name} personEmail={email} />
          </div>

          <div className="space-y-3">
            <StepHeading number={2} title="Add context so the reminder sounds like you" />
            <p className="-mt-1 text-xs text-ink-faint">
              Optional, but the AI uses this to decide how cheeky or polite each reminder should be.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Relationship" value={relationship} onChange={setRelationship} placeholder="Friend, roommate, professor…" />
              <Field label="Phone number" value={phoneNumber} onChange={setPhoneNumber} placeholder="Optional — helps match UPI payments" />
            </div>
            <Field
              label="Describe them"
              value={notes}
              onChange={setNotes}
              placeholder="e.g. laid-back, jokes around a lot, always forgets to pay but means well"
            />
            <label className="flex items-start gap-2 text-sm text-ink">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={keepFormal}
                onChange={(e) => setKeepFormal(e.target.checked)}
              />
              <span>
                Keep reminders restrained/formal for this person
                <span className="block text-xs text-ink-faint">
                  Also auto-detected from Relationship (e.g. "professor", "boss") — turn this on to force it
                  regardless of what you type there.
                </span>
              </span>
            </label>
          </div>
          {addError && <ErrorBanner message={addError} />}
          <button
            onClick={handleAdd}
            disabled={saving}
            className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-paper disabled:opacity-40"
          >
            {saving ? "Saving…" : "Save person"}
          </button>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={load} />}
      {removeError && <div className="mb-4"><ErrorBanner message={removeError} /></div>}

      {people && people.length === 0 && !adding && (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-ink-soft">
          No people added yet. Add someone with their name and email to start sending reminders —{" "}
          <Link to="/how-to-use" className="font-medium text-ink underline">see how it works</Link>.
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
        {people?.map((person) => (
          <div key={person.id} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-3">
              <Link
                to={`/people/${person.id}`}
                className="flex flex-1 items-center justify-between gap-3 transition-colors hover:opacity-80"
              >
                <div>
                  <p className="font-medium text-ink">{person.name}</p>
                  <p className="text-sm text-ink-faint">
                    {person.email ?? "No email yet"} · {person.relationship ?? "—"}
                  </p>
                  {!person.email && (
                    <p className="mt-1 text-xs text-ink-faint">Add an email to send them reminders</p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-display text-lg font-bold text-ink">{formatCurrency(person.totalOwed)}</p>
                  <p className="text-xs text-ink-faint">currently owed</p>
                </div>
              </Link>
              <div className="flex shrink-0 flex-col items-stretch gap-1.5">
                <button
                  type="button"
                  onClick={() => handleRemove(person)}
                  disabled={removingId === person.id}
                  className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-ink-soft hover:border-[var(--color-danger)]/40 hover:text-[var(--color-danger)] disabled:opacity-40"
                >
                  {removingId === person.id ? "Removing…" : "Remove"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StepHeading({ number, title }: { number: number; title: string }) {
  return (
    <p className="flex items-center gap-2 text-sm font-semibold text-ink">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs text-paper">
        {number}
      </span>
      {title}
    </p>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-border bg-paper px-3 py-2 text-ink outline-none focus:border-ink"
      />
    </label>
  );
}
