import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { MealLogDialog } from "./MealLogDialog";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import { CommandPalette, type PaletteItem } from "./CommandPalette";
import { isDark, saveTheme } from "../lib/themeStore";
import { LunchSuggestionHost } from "./LunchSuggestionHost";
import { DayReviewHost } from "./DayReviewHost";
import { ReactionHost } from "./ReactionHost";
import { Avatar } from "./Avatar";
import { useMyAvatar } from "../lib/avatarStore";
import { useTodayMood } from "../lib/todayMoodStore";
import { Wordmark } from "./BrandMark";
import { LogMealContext } from "./logMealContext";
import { LayoutDebug } from "./LayoutDebug";
import { AssistantButton } from "./AssistantPanel";
import { useAssistant } from "./assistantContext";
import type { MealType } from "../types/food";
import {
  AppleIcon,
  ChatIcon,
  CommandIcon,
  MoonIcon,
  BarChartIcon,
  BookIcon,
  CalendarIcon,
  CartIcon,
  CloseIcon,
  FridgeIcon,
  GridIcon,
  LeafIcon,
  LogoutIcon,
  SettingsIcon,
  MedalIcon,
  UsersIcon,
  MenuIcon,
  PlusIcon,
  SunIcon,
  TrendIcon,
} from "./icons";
import { useAuth } from "../auth/useAuth";
import { useI18n } from "../i18n/useI18n";

type NavKey = "dashboard" | "today" | "mealPlanner" | "foodTracking" | "recipes" | "fridge" | "seasonal" | "shoppingList" | "progress" | "analytics" | "achievements" | "friends";
type GroupKey = "daily" | "plan" | "insights";

interface NavItem {
  key: NavKey;
  href: string;
  icon: ComponentType<{ className?: string }>;
}

const NAV_GROUPS: { key: GroupKey; items: NavItem[] }[] = [
  {
    key: "daily",
    items: [
      { key: "dashboard", href: "/dashboard", icon: GridIcon },
      { key: "today", href: "/today", icon: SunIcon },
      { key: "foodTracking", href: "/food-tracking", icon: AppleIcon },
    ],
  },
  {
    key: "plan",
    items: [
      { key: "mealPlanner", href: "/meal-planner", icon: CalendarIcon },
      { key: "recipes", href: "/recipes", icon: BookIcon },
      { key: "fridge", href: "/fridge", icon: FridgeIcon },
      { key: "seasonal", href: "/seasonal", icon: LeafIcon },
      { key: "shoppingList", href: "/shopping-list", icon: CartIcon },
    ],
  },
  {
    key: "insights",
    items: [
      { key: "progress", href: "/progress", icon: TrendIcon },
      { key: "analytics", href: "/analytics", icon: BarChartIcon },
      { key: "achievements", href: "/achievements", icon: MedalIcon },
      { key: "friends", href: "/friends", icon: UsersIcon },
    ],
  },
];

/** The four destinations in the phone tab bar; the rest are in the menu. */
const TAB_KEYS: NavKey[] = ["dashboard", "today", "mealPlanner", "recipes"];
const TAB_ITEMS = TAB_KEYS.map((key) => NAV_GROUPS.flatMap((group) => group.items).find((item) => item.key === key)!);

interface AppShellProps {
  title: string;
  subtitle?: string;
  /** Buttons shown on the right of the page title. */
  actions?: ReactNode;
  /** Short text for the top bar, for example today's calories. */
  topStat?: string;
  children: ReactNode;
}

/**
 * App frame. Wide screens: full sidebar. Medium: icon rail. Phones: top bar with a menu drawer
 * and a bottom tab bar. The page content is capped at 1280px; the frame itself spans the window.
 */
export function AppShell({ title, subtitle, actions, topStat, children }: AppShellProps) {
  const { user, logout } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const openAssistant = useAssistant();
  const [logOpen, setLogOpen] = useState(false);
  const [logMeal, setLogMeal] = useState<MealType | undefined>(undefined);
  const [logQuery, setLogQuery] = useState<string | undefined>(undefined);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const openLog = useCallback((meal?: MealType) => {
    setLogMeal(meal);
    setLogQuery(undefined);
    setLogOpen(true);
  }, []);

  // Ctrl+K / Cmd+K opens the command palette from anywhere, even while typing.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const paletteItems: PaletteItem[] = [
    { id: "log", label: t.common.logMeal, group: t.palette.groupActions, icon: PlusIcon, keywords: "add food eat essen", run: () => openLog() },
    { id: "assistant", label: t.palette.openAssistant, group: t.palette.groupActions, icon: ChatIcon, keywords: "chat ai help", run: () => openAssistant() },
    { id: "theme", label: t.palette.toggleTheme, group: t.palette.groupActions, icon: MoonIcon, keywords: "dark light theme dunkel hell", run: () => void saveTheme(isDark() ? "light" : "dark").catch(() => undefined) },
    { id: "new-recipe", label: t.recipeEditor.newButton, group: t.palette.groupActions, icon: BookIcon, run: () => navigate("/recipes/new") },
    ...NAV_GROUPS.flatMap((group) => group.items).map((item) => ({
      id: `go-${item.key}`,
      label: t.nav[item.key],
      group: t.palette.groupPages,
      icon: item.icon,
      keywords: item.href,
      run: () => navigate(item.href),
    })),
    { id: "go-avatar", label: t.avatar.title, group: t.palette.groupPages, keywords: "avatar", run: () => navigate("/avatar") },
    { id: "go-settings", label: t.settings.title, group: t.palette.groupPages, icon: SettingsIcon, keywords: "settings einstellungen", run: () => navigate("/settings") },
  ];

  // Keyboard: N opens "Log meal", / jumps to the first search field. Ignored while typing.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      if (document.querySelector("[aria-modal='true']")) return;
      if (event.key === "n" || event.key === "N") {
        event.preventDefault();
        openLog();
      } else if (event.key === "/") {
        const search = document.querySelector<HTMLInputElement>("main input[type='search'], main input[data-search]");
        if (search) {
          event.preventDefault();
          search.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [openLog]);
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const isActive = (href: string) => location.pathname === href || location.pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen w-full bg-canvas text-ink-900 md:flex">
      {/* Medium: icon rail. Wide: full sidebar. */}
      <aside className="sticky top-0 flex h-screen shrink-0 flex-col border-r border-ink-900/15 bg-canvas max-md:hidden md:w-[76px] xl:w-60">
        <Link to="/dashboard" className="flex h-16 items-center justify-center border-b border-ink-900/15 px-5 xl:justify-start xl:px-6" aria-label="NutriDay">
          <Wordmark compactFrom="xl" />
        </Link>
        <nav aria-label={t.shell.mainNav} className="flex-1 overflow-y-auto px-3 py-6 xl:px-4">
          <NavGroups t={t} isActive={isActive} variant="sidebar" />
        </nav>
        <div className="border-t border-ink-900/15 p-3 xl:p-4">
          <UserBlock name={user?.firstName ?? ""} email={user?.email ?? ""} onLogout={handleLogout} logoutLabel={t.common.logout} settingsLabel={t.settings.title} compact />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-ink-900/15 bg-canvas px-2 sm:px-4 md:px-8">
          <button type="button" className="icon-btn md:hidden" onClick={() => setMenuOpen(true)} aria-label={t.shell.openMenu} aria-expanded={menuOpen}>
            <MenuIcon />
          </button>
          <Link to="/dashboard" className="md:hidden" aria-label="NutriDay">
            <Wordmark />
          </Link>
          <div className="flex-1" />
          {topStat && <span className="num text-lg text-ink-800 max-sm:hidden">{topStat}</span>}
          <button type="button" data-tour="palette" className="icon-btn" onClick={() => setPaletteOpen(true)} aria-label={t.palette.title} title={`${t.palette.title} (Ctrl K)`}>
            <CommandIcon />
          </button>
          <ThemeToggle />
          <div className="max-md:hidden">
            <LanguageSwitcher />
          </div>
          <button type="button" data-tour="log" onClick={() => openLog()} className="btn-primary max-md:hidden" title={t.shell.logShortcut}>
            <PlusIcon className="h-4 w-4" />
            {t.common.logMeal}
            <kbd className="kbd ml-1 max-lg:hidden">N</kbd>
          </button>
        </header>

        <main className="page flex-1 pb-28 md:pb-10">
          <div className="page-header">
            <div className="min-w-0">
              <h1 className="page-title break-words">{title}</h1>
              {subtitle && <p className="page-subtitle">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
          </div>
          <LogMealContext.Provider value={openLog}>
            <div key={location.pathname} className="stagger space-y-6">
              {children}
            </div>
          </LogMealContext.Provider>
        </main>
      </div>

      {/* Phone tab bar: four destinations and the log button in the middle. */}
      <nav aria-label={t.shell.quickNav} className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-ink-900 bg-canvas pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="mx-auto grid max-w-md grid-cols-5 items-center px-1">
          {TAB_ITEMS.slice(0, 2).map((item) => (
            <TabLink key={item.key} item={item} label={item.key === "mealPlanner" ? t.shell.tabPlanner : t.nav[item.key]} active={isActive(item.href)} />
          ))}
          <li className="flex justify-center">
            <button type="button" data-tour="log" onClick={() => openLog()} className="flex h-12 w-12 items-center justify-center rounded bg-ink-900 text-white" aria-label={t.common.logMeal}>
              <PlusIcon className="h-6 w-6" />
            </button>
          </li>
          {TAB_ITEMS.slice(2).map((item) => (
            <TabLink key={item.key} item={item} label={item.key === "mealPlanner" ? t.shell.tabPlanner : t.nav[item.key]} active={isActive(item.href)} />
          ))}
        </ul>
      </nav>

      {menuOpen && (
        <MenuDrawer onClose={() => setMenuOpen(false)} label={t.shell.mainNav} closeLabel={t.shell.closeMenu}>
          <NavGroups t={t} isActive={isActive} variant="drawer" onNavigate={() => setMenuOpen(false)} />
          <div className="mt-6 space-y-4 border-t border-line pt-6">
            <LanguageSwitcher />
            <UserBlock name={user?.firstName ?? ""} email={user?.email ?? ""} onLogout={handleLogout} logoutLabel={t.common.logout} settingsLabel={t.settings.title} />
          </div>
        </MenuDrawer>
      )}

      {logOpen && <MealLogDialog initialMeal={logMeal} initialQuery={logQuery} onClose={() => setLogOpen(false)} />}
      {paletteOpen && (
        <CommandPalette
          items={paletteItems}
          onClose={() => setPaletteOpen(false)}
          onLogFood={(query) => {
            setLogMeal(undefined);
            setLogQuery(query);
            setLogOpen(true);
          }}
          onAsk={(question) => openAssistant(question)}
        />
      )}
      <AssistantButton label={t.assistant.open} onOpen={() => openAssistant()} />
      <LunchSuggestionHost />
      <DayReviewHost />
      <ReactionHost />
      {import.meta.env.DEV && location.search.includes("debug") && <LayoutDebug />}
    </div>
  );
}

type Messages = ReturnType<typeof useI18n>["t"];

function NavGroups({
  t,
  isActive,
  variant,
  onNavigate,
}: {
  t: Messages;
  isActive: (href: string) => boolean;
  variant: "sidebar" | "drawer";
  onNavigate?: () => void;
}) {
  const full = variant === "drawer";
  return (
    <div className="space-y-6">
      {NAV_GROUPS.map((group) => (
        <div key={group.key}>
          <p className={`eyebrow mb-2 px-3 ${full ? "" : "max-xl:hidden"}`}>
            {t.shell.groups[group.key]}
          </p>
          <ul className="space-y-0.5">
            {group.items.map(({ key, href, icon: Icon }) => {
              const active = isActive(href);
              return (
                <li key={key}>
                  <Link
                    to={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={full ? undefined : t.nav[key]}
                    className={`relative flex min-h-11 items-center gap-3 rounded-sm px-3 text-[0.9375rem] transition-colors before:absolute before:inset-y-2 before:left-0 before:w-[3px] ${
                      full ? "" : "justify-center xl:justify-start"
                    } ${active ? "font-medium text-ink-900 before:bg-brand-500" : "text-ink-600 hover:bg-ink-100 hover:text-ink-900"}`}
                  >
                    <Icon className={`h-[18px] w-[18px] shrink-0 ${full ? "" : "xl:hidden"}`} />
                    <span className={full ? "" : "max-xl:sr-only"}>{t.nav[key]}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function TabLink({ item, label, active }: { item: NavItem; label: string; active: boolean }) {
  const Icon = item.icon;
  return (
    <li>
      <Link
        to={item.href}
        aria-current={active ? "page" : undefined}
        className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs before:absolute before:inset-x-3 before:top-0 before:h-[3px] ${active ? "font-medium text-ink-900 before:bg-brand-500" : "text-ink-500"}`}
      >
        <Icon className="h-5 w-5" />
        <span className="max-w-full truncate px-0.5">{label}</span>
      </Link>
    </li>
  );
}

function UserBlock({ name, email, onLogout, logoutLabel, settingsLabel, compact = false }: { name: string; email: string; onLogout: () => void; logoutLabel: string; settingsLabel: string; compact?: boolean }) {
  const { config } = useMyAvatar();
  const today = useTodayMood();
  const { t } = useI18n();
  const moodTitle = today ? `${t.buddy.moodNames[today.mood]}: ${t.buddy.moodReasons[today.reason].replace("{percent}", String(today.percent))}` : t.buddy.editAvatar;
  return (
    <div className={`flex items-center gap-3 ${compact ? "justify-center xl:justify-start" : ""}`}>
      <Link to="/avatar" className="shrink-0 rounded-full" aria-label={`${t.buddy.editAvatar}. ${moodTitle}`} title={moodTitle}>
        <Avatar config={config} mood={today?.mood ?? "default"} size={40} className="rounded-full transition-transform hover:scale-105" />
      </Link>
      <div className={`min-w-0 flex-1 ${compact ? "max-xl:hidden" : ""}`}>
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="truncate text-xs text-ink-500">{email}</p>
      </div>
      <Link to="/settings" className={`icon-btn ${compact ? "max-xl:hidden" : ""}`} aria-label={settingsLabel} title={settingsLabel}>
        <SettingsIcon />
      </Link>
      <button type="button" onClick={onLogout} className={`icon-btn ${compact ? "max-xl:hidden" : ""}`} aria-label={logoutLabel} title={logoutLabel}>
        <LogoutIcon />
      </button>
    </div>
  );
}

/** Full-height panel from the left on phones. Escape and the backdrop close it; focus moves in and back. */
function MenuDrawer({ children, onClose, label, closeLabel }: { children: ReactNode; onClose: () => void; label: string; closeLabel: string }) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.querySelector<HTMLElement>("button, a")?.focus();
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>("a, button, input, select");
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = original;
      previous?.focus();
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={label} className="absolute inset-y-0 left-0 flex w-[min(20rem,86vw)] flex-col overflow-y-auto border-r border-ink-900/20 bg-canvas p-4 shadow-overlay">
        <div className="mb-4 flex items-center justify-between">
          <Wordmark />
          <button type="button" className="icon-btn" onClick={onClose} aria-label={closeLabel}>
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
