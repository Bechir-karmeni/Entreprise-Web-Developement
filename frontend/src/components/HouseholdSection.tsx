import { useState, type FormEvent } from "react";
import { ApiError } from "../api/http";
import { householdApi, type Household } from "../api/socialApi";
import { useI18n } from "../i18n/useI18n";
import { setHousehold, useHousehold } from "../lib/householdStore";
import { useToast } from "./Toaster";
import { Avatar } from "./Avatar";
import { decodeAvatar } from "../lib/avatar";

/** Settings section: create or join a household, share its code, see members, leave. */
export function HouseholdSection() {
  const { t } = useI18n();
  const h = t.household;
  const toast = useToast();
  const household = useHousehold();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  async function run(action: () => Promise<Household | void>, message: string) {
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      setHousehold(result ?? null);
      setConfirmLeave(false);
      toast({ message });
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  function create(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      setError(h.nameRequired);
      return;
    }
    run(() => householdApi.create(name.trim()), h.created);
  }

  function join(event: FormEvent) {
    event.preventDefault();
    if (!code.trim()) {
      setError(h.codeRequired);
      return;
    }
    run(() => householdApi.join(code.trim()), h.joined);
  }

  async function copyCode(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast({ message: h.copied });
    } catch {
      toast({ message: value });
    }
  }

  return (
    <section id="household" className="card p-6">
      <p className="eyebrow">{h.label}</p>
      <h2 className="mt-1 font-serif text-xl font-normal">{household ? household.name : h.title}</h2>
      <p className="mt-1 max-w-2xl text-sm text-ink-600">{h.text}</p>

      {household === undefined && <p className="mt-4 text-sm text-ink-600">{t.common.loading}</p>}

      {household === null && (
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <form onSubmit={create} noValidate className="rounded-lg border border-line-strong p-4">
            <label htmlFor="household-name" className="label">{h.createLabel}</label>
            <input id="household-name" value={name} maxLength={60} placeholder={h.namePlaceholder}
              onChange={(event) => setName(event.target.value)} className="input mt-1" />
            <button type="submit" disabled={busy} className="btn-primary mt-3">{h.create}</button>
          </form>
          <form onSubmit={join} noValidate className="rounded-lg border border-line-strong p-4">
            <label htmlFor="household-code" className="label">{h.joinLabel}</label>
            <input id="household-code" value={code} maxLength={12} autoComplete="off" placeholder="ABCD-2345"
              onChange={(event) => setCode(event.target.value)} className="input mt-1 font-mono uppercase" />
            <button type="submit" disabled={busy} className="btn-secondary mt-3">{h.join}</button>
          </form>
        </div>
      )}

      {household && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line-strong p-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-ink-600">{h.codeLabel}</p>
              <p className="font-mono text-xl tracking-widest">{household.inviteCode.slice(0, 4)}-{household.inviteCode.slice(4)}</p>
            </div>
            <button type="button" className="btn-secondary btn-sm min-h-11 md:min-h-9" onClick={() => copyCode(household.inviteCode)}>{h.copy}</button>
            {household.owner && (
              <button type="button" disabled={busy} className="btn-secondary btn-sm min-h-11 md:min-h-9" onClick={() => run(householdApi.newCode, h.newCodeDone)}>
                {h.newCode}
              </button>
            )}
          </div>
          <ul className="divide-y divide-line rounded-lg border border-line-strong" aria-label={h.members}>
            {household.members.map((member) => (
              <li key={member.userId} className="flex flex-wrap items-center gap-2 px-4 py-2 text-sm">
                <span className="flex flex-1 items-center gap-2">
                  <Avatar config={decodeAvatar(member.avatar, member.firstName)} size={28} className="rounded-full" />
                  {member.firstName}
                  {member.you && <span className="chip ml-2">{h.you}</span>}
                  {member.owner && <span className="chip ml-2">{h.owner}</span>}
                </span>
                {household.owner && !member.you && (
                  <button type="button" disabled={busy} className="min-h-11 text-ink-600 underline underline-offset-4 hover:text-ink-900 md:min-h-8"
                    onClick={() => run(() => householdApi.removeMember(member.userId), h.removedMember.replace("{name}", member.firstName))}>
                    {h.removeMember}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {confirmLeave ? (
            <div className="space-y-2">
              <p className="text-sm">{household.owner ? h.endConfirm : h.leaveConfirm}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy} className="btn-primary bg-red-700 hover:bg-red-800" onClick={() => run(householdApi.leave, h.left)}>
                  {(household.owner ? h.endNamed : h.leaveNamed).replace("{name}", household.name)}
                </button>
                <button type="button" className="btn-secondary" onClick={() => setConfirmLeave(false)}>{h.stay}</button>
              </div>
            </div>
          ) : (
            <button type="button" className="btn-secondary" onClick={() => setConfirmLeave(true)}>
              {household.owner ? h.end : h.leave}
            </button>
          )}
        </div>
      )}
      {error && <p role="alert" className="alert-error mt-3">{error}</p>}
    </section>
  );
}
