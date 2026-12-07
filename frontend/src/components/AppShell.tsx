import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { MealLogDialog } from "./MealLogDialog";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { LunchSuggestionHost } from "./LunchSuggestionHost";
import {
  AppleIcon,
  BarChartIcon,
  BookIcon,
  CalendarIcon,
  CartIcon,
  CloseIcon,
  GridIcon,
  LogoutIcon,
  MenuIcon,
  PlusIcon,
  SunIcon,
  TrendIcon,
} from "./icons";
import { useAuth } from "../auth/useAuth";
import { useI18n } from "../i18n/useI18n";

type NavKey = "dashboard" | "today" | "mealPlanner" | "foodTracking" | "recipes" | "shoppingList" | "progress" | "analytics";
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
      { key: "shoppingList", href: "/shopping-list", icon: CartIcon },
    ],
  },
  {
    key: "insights",
    items: [
      { key: "progress", href: "/progress", icon: TrendIcon },
      { key: "analytics", href: "/analytics", icon: BarChartIcon },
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
  const [logOpen, setLogOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const isActive = (href: string) => location.pathname === href || location.pathname.startsWith(`${href}/`);

  return (
    <div className="min-h-screen w-full bg-canvas text-ink-900 md:flex">
      {/* Medium: icon rail. Wide: full sidebar. */}
      <aside className="sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-white md:flex md:w-[76px] xl:w-64">
        <Link to="/dashboard" className="flex h-16 items-center gap-2.5 px-5 xl:px-6" aria-label="NutriDay">
          <img src="/logo.svg" alt="" width={32} height={32} className="h-8 w-8 shrink-0" />
          <span className="hidden text-lg font-semibold text-ink-900 xl:inline">NutriDay</span>
        </Link>
        <nav aria-label={t.shell.mainNav} className="flex-1 overflow-y-auto px-3 pb-4 xl:px-4">
          <NavGroups t={t} isActive={isActive} variant="sidebar" />
        </nav>
        <div className="border-t border-line p-3 xl:p-4">
          <UserBlock name={user?.firstName ?? ""} email={user?.email ?? ""} onLogout={handleLogout} logoutLabel={t.common.logout} compact />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-white px-2 sm:px-4 md:px-8">
          <button type="button" className="icon-btn md:hidden" onClick={() => setMenuOpen(true)} aria-label={t.shell.openMenu} aria-expanded={menuOpen}>
            <MenuIcon />
          </button>
          <Link to="/dashboard" className="flex items-center gap-2 md:hidden" aria-label="NutriDay">
            <img src="/logo.svg" alt="" width={28} height={28} className="h-7 w-7" />
            <span className="text-base font-semibold">NutriDay</span>
          </Link>
          <div className="flex-1" />
          {topStat && <span className="chip-brand hidden px-3 py-1.5 text-sm sm:inline-flex">{topStat}</span>}
          <div className="hidden md:block">
            <LanguageSwitcher />
          </div>
          <button type="button" onClick={() => setLogOpen(true)} className="btn-primary hidden md:inline-flex">
            <PlusIcon className="h-4 w-4" />
            {t.common.logMeal}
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
          <div className="space-y-6">{children}</div>
        </main>
      </div>

      {/* Phone tab bar: four destinations and the log button in the middle. */}
      <nav aria-label={t.shell.quickNav} className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="mx-auto grid max-w-md grid-cols-5 items-center px-1">
          {TAB_ITEMS.slice(0, 2).map((item) => (
            <TabLink key={item.key} item={item} label={item.key === "mealPlanner" ? t.shell.tabPlanner : t.nav[item.key]} active={isActive(item.href)} />
          ))}
          <li className="flex justify-center">
            <button type="button" onClick={() => setLogOpen(true)} className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-700 text-white shadow-soft" aria-label={t.common.logMeal}>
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
            <UserBlock name={user?.firstName ?? ""} email={user?.email ?? ""} onLogout={handleLogout} logoutLabel={t.common.logout} />
          </div>
        </MenuDrawer>
      )}

      {logOpen && <MealLogDialog onClose={() => setLogOpen(false)} />}
      <LunchSuggestionHost />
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
          <p className={`mb-2 px-3 text-xs font-semibold uppercase tracking-wide text-ink-500 ${full ? "" : "hidden xl:block"}`}>
            {t.shell.groups[group.key]}
          </p>
          <ul className="space-y-1">
            {group.items.map(({ key, href, icon: Icon }) => {
              const active = isActive(href);
              return (
                <li key={key}>
                  <Link
                    to={href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={full ? undefined : t.nav[key]}
                    className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                      full ? "" : "justify-center xl:justify-start"
                    } ${active ? "bg-brand-50 text-brand-800" : "text-ink-600 hover:bg-ink-100 hover:text-ink-900"}`}
                  >
                    <Icon className={`h-5 w-5 shrink-0 ${active ? "text-brand-700" : ""}`} />
                    <span className={full ? "" : "sr-only xl:not-sr-only"}>{t.nav[key]}</span>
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
        className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-medium ${active ? "text-brand-700" : "text-ink-500"}`}
      >
        <Icon className="h-5 w-5" />
        <span className="max-w-full truncate px-0.5">{label}</span>
      </Link>
    </li>
  );
}

function UserBlock({ name, email, onLogout, logoutLabel, compact = false }: { name: string; email: string; onLogout: () => void; logoutLabel: string; compact?: boolean }) {
  const initial = name.charAt(0).toUpperCase() || "?";
  return (
    <div className={`flex items-center gap-3 ${compact ? "justify-center xl:justify-start" : ""}`}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-800" aria-hidden="true">
        {initial}
      </span>
      <div className={`min-w-0 flex-1 ${compact ? "hidden xl:block" : ""}`}>
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="truncate text-xs text-ink-500">{email}</p>
      </div>
      <button type="button" onClick={onLogout} className={`icon-btn ${compact ? "hidden xl:inline-flex" : ""}`} aria-label={logoutLabel} title={logoutLabel}>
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
      <div className="absolute inset-0 bg-ink-900/30" onClick={onClose} aria-hidden="true" />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label={label} className="absolute inset-y-0 left-0 flex w-[min(20rem,86vw)] flex-col overflow-y-auto bg-white p-4 shadow-overlay">
        <div className="mb-4 flex items-center justify-between">
          <span className="flex items-center gap-2 text-base font-semibold">
            <img src="/logo.svg" alt="" width={28} height={28} className="h-7 w-7" />
            NutriDay
          </span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label={closeLabel}>
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
