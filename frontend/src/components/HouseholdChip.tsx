import { Link } from "react-router-dom";
import { useI18n } from "../i18n/useI18n";
import { useHousehold } from "../lib/householdStore";
import { UsersIcon } from "./icons";

/** Shown on the fridge, shopping list and meal plan while they are shared with a household. */
export function HouseholdChip() {
  const { t } = useI18n();
  const household = useHousehold();
  if (!household) return null;
  return (
    <Link to="/settings#household" className="chip inline-flex items-center gap-1.5 self-start hover:border-ink-900">
      <UsersIcon className="h-3.5 w-3.5" />
      {(household.members.length === 1 ? t.household.sharedWithOne : t.household.sharedWith).replace("{name}", household.name).replace("{count}", String(household.members.length))}
    </Link>
  );
}
