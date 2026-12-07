import { useEffect } from "react";
import { preferencesApi } from "../api/preferencesApi";
import { useAuth } from "../auth/useAuth";
import { useI18n } from "../i18n/useI18n";
import type { Language } from "../i18n/I18nContext";

const OPTIONS: Language[] = ["en", "de"];

/** The user whose saved language was already applied, so it is loaded once per login, not on every page. */
let appliedFor: string | null = null;

/** EN / DE switch. The choice is saved on the server for the signed-in user. */
export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();
  const { user } = useAuth();

  useEffect(() => {
    if (!user || appliedFor === user.id) return;
    appliedFor = user.id;
    preferencesApi
      .get()
      .then((preferences) => setLanguage(preferences.language))
      .catch(() => {
        appliedFor = null;
      });
  }, [user, setLanguage]);

  function choose(option: Language) {
    setLanguage(option);
    if (user) {
      preferencesApi.update({ language: option }).catch(() => {
        // The switch still works for this visit; it is saved again with the next change.
      });
    }
  }

  return (
    <div role="group" aria-label={t.common.language} className="segmented">
      {OPTIONS.map((option) => (
        <button key={option} type="button" aria-pressed={language === option} onClick={() => choose(option)} className="segmented-item uppercase">
          {option}
        </button>
      ))}
    </div>
  );
}
