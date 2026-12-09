import { useI18n } from "../i18n/useI18n";
import { matchingAllergens, useMyAllergens } from "../lib/allergyStore";

/**
 * Red warning when a food or recipe contains one of the user's allergies (set on the settings page).
 * Renders nothing when there is no match. "Unknown" data is not a guarantee of safety, so it gets a softer note.
 */
export function AllergyWarning({ allergens, known = true, className = "" }: { allergens: string[]; known?: boolean; className?: string }) {
  const { t } = useI18n();
  const mine = useMyAllergens();
  const matches = matchingAllergens(allergens, mine);
  if (matches.length > 0) {
    return (
      <span role="note" className={`chip border-red-700/50 text-red-800 ${className}`}>
        ⚠ {t.settings.containsYour.replace("{list}", matches.map((key) => t.settings.allergenNames[key as keyof typeof t.settings.allergenNames] ?? key).join(", "))}
      </span>
    );
  }
  if (!known && mine.length > 0) {
    return <span className={`chip text-ink-600 ${className}`}>{t.settings.allergensUnknown}</span>;
  }
  return null;
}
