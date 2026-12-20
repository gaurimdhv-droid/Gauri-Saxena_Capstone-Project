import { useState, type FormEvent } from "react";
import { useSettings, type FontSize } from "../context/SettingsContext";
import { useAuth } from "../context/AuthContext";
import { ErrorBanner } from "../components/ErrorBanner";
import { EMAIL_PATTERN } from "../components/EmailPreview";

const FONT_SIZE_OPTIONS: Array<{ value: FontSize; label: string }> = [
  { value: "default", label: "Default" },
  { value: "large", label: "Large" },
];

export function Settings() {
  const { theme, setTheme, fontSize, setFontSize } = useSettings();
  const { user, logout } = useAuth();

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-display mb-6 text-2xl font-bold text-ink">Settings</h1>

      <div className="space-y-4">
        <YourEmailCard />

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Dark Mode</h2>
              <p className="mt-1 text-sm text-ink-faint">Applies across the entire app.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={theme === "dark"}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                theme === "dark" ? "bg-ink" : "bg-ink/15"
              }`}
            >
              <span
                className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-black shadow transition-transform ${
                  theme === "dark" ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold text-ink">Font Size</h2>
          <p className="mt-1 text-sm text-ink-faint">Make the app's text larger, everywhere.</p>
          <div className="mt-3 inline-flex rounded-full border border-border p-1">
            {FONT_SIZE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setFontSize(option.value)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  fontSize === option.value ? "bg-ink text-paper" : "text-ink-soft hover:bg-ink/5"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h2 className="mb-3 text-sm font-semibold text-ink">Account</h2>
          {user?.recoveryCode && (
            <div className="mb-4">
              <p className="text-sm text-ink-soft">Recovery code</p>
              <p className="mt-1 font-display text-lg font-semibold tracking-wide text-ink">
                {user.recoveryCode}
              </p>
              <p className="mt-1 text-xs text-ink-faint">
                The only way back into this account from another browser or device — there's no
                username or password. Keep it somewhere safe.
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={logout}
            className="rounded-full border border-border px-5 py-2 text-sm font-medium text-ink-soft hover:border-[var(--color-danger)]/40 hover:text-[var(--color-danger)]"
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}

/** The user's own email. Replies and copies go here unless the server sets REPLY_COPY_EMAIL (user.replyCopyEmail). */
function YourEmailCard() {
  const { user, updateEmail } = useAuth();
  const [email, setEmail] = useState(user?.email ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setSaved(false);
    if (!EMAIL_PATTERN.test(email.trim())) {
      setError("That doesn't look like a valid email address.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateEmail(email.trim());
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save your email.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form id="your-email" onSubmit={handleSave} className="rounded-2xl border border-border bg-card p-5">
      <h2 className="text-sm font-semibold text-ink">Your email</h2>
      <p className="mt-1 text-sm text-ink-faint">
        {user?.replyCopyEmail && user.replyCopyEmail !== user.email
          ? `Right now, copies of your reminders and your friends' replies go to ${user.replyCopyEmail}, not to this address.`
          : "You get a copy of every reminder you send here, and when a friend replies, the reply comes here too."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setSaved(false);
          }}
          placeholder="you@gmail.com"
          className="min-w-0 flex-1 rounded-lg border border-border bg-paper px-3 py-2 text-ink outline-none focus:border-ink"
        />
        <button
          type="submit"
          disabled={saving || email.trim() === (user?.email ?? "")}
          className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-paper disabled:opacity-40"
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
      {saved && <p className="mt-2 text-sm text-[var(--color-success)]">Saved.</p>}
      {error && (
        <div className="mt-2">
          <ErrorBanner message={error} />
        </div>
      )}
    </form>
  );
}
