import { useI18n } from "../i18n/useI18n";
import { saveTheme, useTheme, isDark } from "../lib/themeStore";
import { MoonIcon, SunIcon } from "./icons";

/** Header button: light ↔ dark in one tap (Settings also offers "follow my device"). */
export function ThemeToggle() {
  const { t } = useI18n();
  const theme = useTheme();
  const dark = theme === "dark" || (theme === "system" && typeof document !== "undefined" && isDark());
  const label = dark ? t.theme.toLight : t.theme.toDark;
  return (
    <button type="button" className="icon-btn" onClick={() => void saveTheme(dark ? "light" : "dark").catch(() => undefined)} aria-label={label} title={label}>
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
