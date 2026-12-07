import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { PasswordField } from "../components/FormField";
import { authApi } from "../api/authApi";
import { ApiError } from "../api/http";

/** Step 2 of resetting a password: the emailed code and the new password. */
export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const email = params.get("email") ?? "";

  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError("The password needs at least 8 characters, with one letter and one digit.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await authApi.resetPassword({ email, code, password, confirmPassword });
      navigate("/login", { replace: true });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not reset the password. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setError(null);
    setNotice(null);
    try {
      await authApi.requestPasswordReset(email);
      setNotice("A new code was sent to your email.");
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not send a new code. Please try again.");
    }
  }

  return (
    <AuthLayout>
      <div className="card w-full p-6 sm:p-8">
        <h1 className="num text-2xl font-normal">Set a new password</h1>
        {email ? (
          <p className="mt-1 text-sm text-ink-600">
            Enter the 6-digit code we sent to <span className="font-semibold text-ink-800">{email}</span>.
          </p>
        ) : (
          <p className="mt-1 text-sm text-red-700">
            No email address was given. <Link to="/forgot-password" className="underline">Start again</Link>.
          </p>
        )}

        <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">
            Reset code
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

          <PasswordField
            label="New password"
            name="password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <PasswordField
            label="Confirm new password"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder="Repeat the new password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />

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
            {submitting ? "Saving..." : "Change password"}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between gap-3 text-sm">
          <button
            type="button"
            onClick={handleResend}
            disabled={!email}
            className="font-medium text-brand-800 underline disabled:text-ink-400 disabled:no-underline"
          >
            Send a new code
          </button>
          <Link to="/login" className="text-ink-500 underline">
            Back to log in
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
