import { useCallback, useState } from "react";
import { preferencesApi } from "../api/preferencesApi";
import { todayApi } from "../api/todayApi";
import { useFoodLogChanged } from "../lib/foodEvents";
import { localDateIso } from "../lib/foodLog";
import { toLunchSuggestion, type LunchSuggestion } from "../lib/lunchSuggestion";
import { LunchSuggestionPopup } from "./LunchSuggestionPopup";

/**
 * Shows a lunch suggestion after breakfast is logged today and lunch is still empty.
 * The server decides whether there is a suggestion, so this component only shows what it receives.
 * It checks again after every food-log change, so it appears right after logging breakfast on any page.
 */
export function LunchSuggestionHost() {
  const [suggestion, setSuggestion] = useState<LunchSuggestion | null>(null);

  const checkDay = useCallback(async () => {
    const today = localDateIso(new Date());
    try {
      // The day the tip was closed is saved on the server, so it stays closed on every device.
      const preferences = await preferencesApi.get();
      if (preferences.lunchTipDismissedOn === today) {
        setSuggestion(null);
        return;
      }
      const data = await todayApi.get(today);
      setSuggestion(data.lunchSuggestion ? toLunchSuggestion(data.lunchSuggestion) : null);
    } catch {
      setSuggestion(null);
    }
  }, []);

  useFoodLogChanged(() => {
    void checkDay();
  });

  function dismiss() {
    setSuggestion(null);
    preferencesApi.update({ lunchTipDismissedOn: localDateIso(new Date()) }).catch(() => {
      // Not saved: the tip may appear again after the next food-log change, which is acceptable.
    });
  }

  if (!suggestion) return null;
  return <LunchSuggestionPopup suggestion={suggestion} onDismiss={dismiss} />;
}
