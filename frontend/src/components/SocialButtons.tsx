import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { authApi } from "../api/authApi";

const GOOGLE_ERRORS: Record<string, string> = {
  google: "Google sign-in failed. Please try again.",
  "google-off": "Google sign-in is not set up yet.",
};

/**
 * "Continue with Google". The link opens the backend, which sends the browser to Google and back.
 * The backend exchanges Google's code and emails a sign-in code; no Google script runs in this app.
 * Shown only when the backend has Google sign-in switched on; the divider below it goes with it.
 */
export function SocialButtons({ label, divider }: { label: string; divider: string }) {
  const [params] = useSearchParams();
  const [enabled, setEnabled] = useState(false);
  const error = GOOGLE_ERRORS[params.get("error") ?? ""];

  useEffect(() => {
    let active = true;
    authApi
      .providers()
      .then((providers) => {
        if (active) setEnabled(providers.google);
      })
      .catch(() => {
        if (active) setEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!enabled && !error) return null;

  return (
    <div className="space-y-5">
      {enabled && (
        <a href="/api/auth/google/start" className="btn-secondary w-full">
          <GoogleMark />
          {label}
        </a>
      )}
      {error && (
        <p role="alert" className="alert-error">
          {error}
        </p>
      )}
      {enabled && <Divider>{divider}</Divider>}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  );
}

export function Divider({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-3 text-xs font-medium uppercase tracking-wide text-ink-500">
      <span className="h-px flex-1 bg-line" />
      {children}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
