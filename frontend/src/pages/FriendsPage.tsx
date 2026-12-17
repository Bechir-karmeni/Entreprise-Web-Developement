import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AppShell } from "../components/AppShell";
import { PageSkeleton } from "../components/PageSkeleton";
import { useToast } from "../components/Toaster";
import { ApiError } from "../api/http";
import { friendsApi, type FriendsOverview } from "../api/socialApi";
import { useI18n } from "../i18n/useI18n";
import { Avatar } from "../components/Avatar";
import { decodeAvatar } from "../lib/avatar";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** List pattern: this week's XP leaderboard among friends, with requests and "add a friend" above it. */
export default function FriendsPage() {
  const { t } = useI18n();
  const f = t.friends;
  const levels = t.gamification.levels as Record<string, string>;
  const toast = useToast();
  const [data, setData] = useState<FriendsOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  const load = useCallback(() => {
    friendsApi
      .overview()
      .then((loaded) => {
        setData(loaded);
        setError(null);
      })
      .catch((failure: unknown) => setError(failure instanceof ApiError ? failure.message : t.common.genericError));
  }, [t.common.genericError]);

  useEffect(load, [load]);

  async function send(event: FormEvent) {
    event.preventDefault();
    const address = email.trim();
    if (!EMAIL.test(address)) {
      setEmailError(f.emailInvalid);
      return;
    }
    setSending(true);
    try {
      await friendsApi.request(address);
      setEmail("");
      toast({ message: f.sent });
      load();
    } catch (failure) {
      setEmailError(failure instanceof ApiError ? failure.message : t.common.genericError);
    } finally {
      setSending(false);
    }
  }

  async function act(action: Promise<void>, message: string) {
    try {
      await action;
      toast({ message });
      setConfirmRemove(null);
      load();
    } catch (failure) {
      toast({ message: failure instanceof ApiError ? failure.message : t.common.genericError });
    }
  }

  const friendCount = data ? data.leaderboard.length - 1 : 0;

  return (
    <AppShell title={f.title} subtitle={f.subtitle}>
      <section className="card p-6">
        <form onSubmit={send} noValidate className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1 basis-64">
            <label htmlFor="friend-email" className="label">{f.addLabel}</label>
            <input
              id="friend-email"
              type="email"
              value={email}
              autoComplete="off"
              onChange={(event) => {
                setEmail(event.target.value);
                if (emailError) setEmailError(null);
              }}
              onBlur={() => email.trim() && !EMAIL.test(email.trim()) && setEmailError(f.emailInvalid)}
              aria-invalid={emailError !== null}
              aria-describedby="friend-email-hint"
              className="input mt-1"
            />
          </div>
          <button type="submit" disabled={sending} className="btn-primary">{f.send}</button>
        </form>
        <p id="friend-email-hint" className={`mt-2 text-sm ${emailError ? "text-red-700" : "text-ink-600"}`}>
          {emailError ?? f.privacy}
        </p>
      </section>

      {error && <p role="alert" className="alert-error">{error}</p>}
      {!data && !error && <PageSkeleton />}

      {data && data.incoming.length > 0 && (
        <section className="card">
          <h2 className="border-b border-line px-6 pb-3 pt-5 font-serif text-xl font-normal">
            {f.requests.replace("{count}", String(data.incoming.length))}
          </h2>
          <ul className="divide-y divide-line">
            {data.incoming.map((request) => (
              <li key={request.id} className="flex flex-wrap items-center gap-3 px-6 py-3">
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{request.firstName}</span>{" "}
                  <span className="break-all text-sm text-ink-600">{request.email}</span>
                </span>
                <button type="button" className="btn-primary btn-sm min-h-11 md:min-h-9" onClick={() => act(friendsApi.accept(request.id), f.accepted.replace("{name}", request.firstName))}>
                  {f.accept}
                </button>
                <button type="button" className="btn-secondary btn-sm min-h-11 md:min-h-9" onClick={() => act(friendsApi.remove(request.id), f.declined)}>
                  {f.decline}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && (
        <section className="card overflow-hidden">
          <div className="flex items-end justify-between border-b border-line px-6 pb-3 pt-5">
            <div>
              <p className="eyebrow">{f.weekLabel}</p>
              <h2 className="mt-1 font-serif text-xl font-normal">{f.leaderboard}</h2>
            </div>
            <span className="font-mono text-xs text-ink-600">{f.friendCount.replace("{count}", String(friendCount))}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs text-ink-600">
                  <th scope="col" className="w-12 px-6 py-2 font-medium">#</th>
                  <th scope="col" className="py-2 pr-3 font-medium">{f.name}</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">{f.xp}</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium max-sm:hidden">{f.streak}</th>
                  <th scope="col" className="py-2 pr-3 font-medium max-sm:hidden">{f.level}</th>
                  <th scope="col" className="py-2 pr-6"><span className="sr-only">{f.actions}</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.leaderboard.map((entry, index) => (
                  <tr key={entry.friendshipId ?? "me"} className={entry.you ? "bg-ink-50" : undefined}>
                    <td className="px-6 py-3 font-mono">{index + 1}</td>
                    <td className="py-3 pr-3">
                      <span className="flex items-center gap-2">
                        <Avatar config={decodeAvatar(entry.avatar, entry.firstName)} size={32} className="rounded-full" />
                        <span className="font-medium">{entry.firstName}</span>
                        {entry.you && <span className="chip">{f.you}</span>}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-right font-mono">{entry.weekXp}</td>
                    <td className="py-3 pr-3 text-right font-mono max-sm:hidden">{f.days.replace("{count}", String(entry.streak))}</td>
                    <td className="py-3 pr-3 max-sm:hidden">{entry.level} · {levels[entry.levelName] ?? entry.levelName}</td>
                    <td className="py-3 pr-6 text-right">
                      {entry.friendshipId && (confirmRemove === entry.friendshipId ? (
                        <span className="inline-flex flex-wrap justify-end gap-2">
                          <button type="button" className="btn-sm min-h-11 rounded-sm bg-red-700 px-3 text-white md:min-h-9"
                            onClick={() => act(friendsApi.remove(entry.friendshipId!), f.removed)}>
                            {f.removeNamed.replace("{name}", entry.firstName)}
                          </button>
                          <button type="button" className="btn-secondary btn-sm min-h-11 md:min-h-9" onClick={() => setConfirmRemove(null)}>{f.keep}</button>
                        </span>
                      ) : (
                        <button type="button" className="min-h-11 text-sm text-ink-600 underline underline-offset-4 hover:text-ink-900 md:min-h-9"
                          onClick={() => setConfirmRemove(entry.friendshipId)}>
                          {f.remove}
                        </button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {friendCount === 0 && <p className="border-t border-line px-6 py-4 text-sm text-ink-600">{f.empty}</p>}
          <p className="border-t border-line px-6 py-3 text-xs text-ink-500">{f.fair}</p>
        </section>
      )}
    </AppShell>
  );
}
