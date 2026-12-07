import { useState } from "react";
import { Link } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { ApiError } from "../api/http";
import { summaryApi } from "../api/summaryApi";
import { useI18n } from "../i18n/useI18n";
import type { AnalysisResult } from "../types/analysis";

export default function SummaryPage() {
  const { t, language } = useI18n();
  const s = t.summary;
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setBusy(true);
    setError(null);
    try {
      setResult(await summaryApi.run(language));
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppShell title={s.title} subtitle={s.subtitle}>
      <div className="mb-4">
        <Link to="/dashboard" className="text-sm font-medium text-brand-800 hover:underline">
          ← {s.back}
        </Link>
      </div>

      <section className="card p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-ink-600">{s.intro}</p>
          <button
            type="button"
            onClick={create}
            disabled={busy}
            className="btn-primary shrink-0"
          >
            {busy ? s.running : s.button}
          </button>
        </div>

        {error && <p role="alert" className="alert-error mt-4">{error}</p>}

        {result && result.loggedDays === 0 && <p className="mt-4 text-sm text-ink-600">{s.noData}</p>}

        {result && result.loggedDays > 0 && (
          <div className="mt-5 rounded-xl bg-ink-100 p-5 border border-line-strong">
            <p className="text-xs text-ink-500">
              {s.basedOn.replace("{count}", String(result.loggedDays))} · {new Date(result.generatedAt).toLocaleString()}
            </p>
            <div className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-800">{result.text}</div>
            <p className="mt-4 text-xs text-ink-500">{s.disclaimer}</p>
          </div>
        )}
      </section>
    </AppShell>
  );
}
