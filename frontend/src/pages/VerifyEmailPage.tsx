import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { authApi } from "../api/authApi";
import { ApiError } from "../api/http";
import { useAuth } from "../auth/useAuth";

const RESEND_SECONDS = 60;

/**
 * Asks for the 6-digit code that was emailed. Used after sign-up (confirms the email)
 * and after a Google sign-in (?mode=google, a sign-in code).
 */
export default function VerifyEmailPage() {
  const { verifyEmail, verifyGoogleCode } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const email = params.get("email") ?? "";
  const isGoogle = params.get("mode") === "google";

  // The confirm link in the email carries the code, so it is filled in and submitted automatically.
  const [code, setCode] = useState(() => (params.get("code") ?? "").replace(/\D/g, "").slice(0, 6));
  const autoSubmitted = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // The code was sent during sign-up, so the first resend waits one minute.
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (autoSubmitted.current) return;
    if (email && /^\d{6}$/.test(code)) {
      autoSubmitted.current = true;
      void confirm(code);
    }
    // Runs once, when the page opens from the email link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email, code]);

  async function confirm(value: string) {
    setError(null);
    setNotice(null);
    if (!/^\d{6}$/.test(value)) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setSubmitting(true);
    try {
      if (isGoogle) {
        await verifyGoogleCode({ email, code: value });
      } else {
        await verifyEmail({ email, code: value });
      }
      navigate("/dashboard", { replace: true });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not confirm the code. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await confirm(code);
  }

  async function handleResend() {
    setError(null);
    setNotice(null);
    try {
      if (isGoogle) {
        await authApi.googleResend(email);
      } else {
        await authApi.resendCode(email);
      }
      setNotice("A new code was sent to your email.");
      setCooldown(RESEND_SECONDS);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not send a new code. Please try again.");
    }
  }

  return (
    <AuthLayout>
      <div className="card w-full p-6 sm:p-8">
        <h1 className="num text-2xl font-normal">{isGoogle ? "Confirm your sign-in" : "Confirm your email"}</h1>
        {email ? (
          <p className="mt-1 text-sm text-ink-600">
            Enter the 6-digit code we sent to <span className="font-semibold text-ink-800">{email}</span>.
          </p>
        ) : (
          <p className="mt-1 text-sm text-red-700">
            No email address was given. <Link to="/signup" className="underline">Sign up again</Link>.
          </p>
        )}

        <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">
            Confirmation code
            <input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className="input mt-1 text-center num text-2xl font-normal tracking-[0.4em] placeholder:text-ink-400"
            />
          </label>

          {error && (
            <p role="alert" className="alert-error">
              {error}
            </p>
          )}
          {notice && <p className="rounded-lg bg-ink-100 p-3 text-sm text-brand-800">{notice}</p>}

          <button
            type="submit"
            disabled={submitting || !email}
            className="btn-primary h-12 w-full"
          >
            {submitting ? "Confirming..." : "Confirm email"}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between gap-3 text-sm">
          <button
            type="button"
            onClick={handleResend}
            disabled={cooldown > 0 || !email}
            className="font-medium text-brand-800 underline disabled:text-ink-400 disabled:no-underline"
          >
            {cooldown > 0 ? `Send a new code in ${cooldown}s` : "Send a new code"}
          </button>
          <Link to="/signup" className="text-ink-500 underline">
            Use a different email
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
