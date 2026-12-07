import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { FormField, PasswordField } from "../components/FormField";
import { SocialButtons } from "../components/SocialButtons";
import { ApiError } from "../api/http";
import { useAuth } from "../auth/useAuth";
import { MailIcon } from "../components/icons";
import { validateLogin, type FieldErrors } from "../lib/validation";
import type { LoginInput } from "../types/auth";

const EMPTY: LoginInput = { email: "", password: "" };

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState<LoginInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors<LoginInput>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fieldErrors = validateLogin(values);
    setErrors(fieldErrors);
    setFormError(null);
    if (Object.keys(fieldErrors).length > 0) return;

    setSubmitting(true);
    try {
      await login(values);
      navigate(from, { replace: true });
    } catch (error) {
      // 403 means the password was right but the email is not confirmed yet: send the user to the code screen.
      if (error instanceof ApiError && error.status === 403) {
        navigate(`/verify-email?email=${encodeURIComponent(values.email.trim())}`, { replace: true });
        return;
      }
      setFormError(error instanceof ApiError ? error.message : "Could not sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <div className="card w-full p-6 sm:p-8">
        <h1 className="num text-2xl font-normal">Welcome back</h1>
        <p className="mt-1 text-sm text-ink-600">Log in to view today's nutrition targets and meal plans.</p>

        <div className="mt-6 space-y-5">
          <SocialButtons label="Continue with Google" divider="Or continue with email" />

          <form noValidate onSubmit={handleSubmit} className="space-y-5">
            <FormField
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="name@example.com"
              icon={<MailIcon className="h-4 w-4" />}
              value={values.email}
              error={errors.email}
              onChange={(e) => setValues({ ...values, email: e.target.value })}
            />
            <PasswordField
              label="Password"
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              hint={
                <Link to="/forgot-password" className="text-xs font-semibold text-brand-700 hover:underline">
                  Forgot password?
                </Link>
              }
              value={values.password}
              error={errors.password}
              onChange={(e) => setValues({ ...values, password: e.target.value })}
            />

            {formError && (
              <p role="alert" className="alert-error">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary h-12 w-full"
            >
              {submitting ? "Logging in…" : "Log in"}
            </button>
          </form>

          <p className="text-center text-sm text-ink-600">
            Don't have an account?{" "}
            <Link to="/signup" className="font-semibold text-brand-800 underline underline-offset-2">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
