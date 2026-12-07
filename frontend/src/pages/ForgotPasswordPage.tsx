import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { FormField } from "../components/FormField";
import { MailIcon } from "../components/icons";
import { authApi } from "../api/authApi";
import { ApiError } from "../api/http";

/** Step 1 of resetting a password: the user gives the email, and a 6-digit code is sent to it. */
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Enter a valid email address.");
      return;
    }
    setSubmitting(true);
    try {
      await authApi.requestPasswordReset(trimmed);
      navigate(`/reset-password?email=${encodeURIComponent(trimmed)}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not send the code. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <div className="card w-full p-6 sm:p-8">
        <h1 className="num text-2xl font-normal">Forgot password?</h1>
        <p className="mt-1 text-sm text-ink-600">
          Enter your email. We will send you a 6-digit code to set a new password.
        </p>

        <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-5">
          <FormField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            icon={<MailIcon className="h-4 w-4" />}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          {error && (
            <p role="alert" className="alert-error">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary h-12 w-full"
          >
            {submitting ? "Sending..." : "Send code"}
          </button>
        </form>

        <p className="mt-5 text-center text-sm">
          <Link to="/login" className="font-semibold text-brand-800 underline underline-offset-2">
            Back to log in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
