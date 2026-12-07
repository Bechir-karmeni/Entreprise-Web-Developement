import { useState } from "react";
import { ApiError } from "../api/http";
import { copilotApi } from "../api/copilotApi";
import { useI18n } from "../i18n/useI18n";
import type { AnalysisResult } from "../types/analysis";

/** The Nutritional Intelligence Copilot: asks Gemini for personal macro guidance from the last 14 days. */
export function MacroCopilotCard() {
  const { t, language } = useI18n();
  const d = t.dashboard;
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ask() {
    setBusy(true);
    setError(null);
    try {
      setResult(await copilotApi.macros(language));
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-4 rounded-2xl bg-gradient-to-r from-brand-50 to-sky-50 p-6 ring-1 ring-ink-200/70">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-semibold">{d.copilotTitle}</p>
          <p className="mt-1 text-sm text-ink-600">{d.copilotText}</p>
        </div>
        <button
          type="button"
          onClick={ask}
          disabled={busy}
          className="btn-primary self-start sm:self-auto"
        >
          {busy ? d.copilotRunning : d.askAi}
        </button>
      </div>

      {error && <p role="alert" className="alert-error mt-4">{error}</p>}

      {result && result.loggedDays === 0 && <p className="mt-4 text-sm text-ink-600">{d.copilotNoData}</p>}

      {result && result.loggedDays > 0 && (
        <div className="mt-4 rounded-xl bg-white p-5 ring-1 ring-ink-200">
          <p className="text-xs text-ink-500">{d.copilotBasedOn.replace("{count}", String(result.loggedDays))}</p>
          <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-800">{result.text}</div>
          <p className="mt-4 text-xs text-ink-500">{d.copilotDisclaimer}</p>
        </div>
      )}
    </section>
  );
}
