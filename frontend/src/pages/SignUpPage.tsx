import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../components/AuthLayout";
import { FormField, PasswordField } from "../components/FormField";
import { PasswordStrength } from "../components/PasswordStrength";
import { SocialButtons } from "../components/SocialButtons";
import { ApiError } from "../api/http";
import { useAuth } from "../auth/useAuth";
import { MailIcon } from "../components/icons";
import { validateRegister, validateTerms, type FieldErrors } from "../lib/validation";
import type { RegisterInput } from "../types/auth";

const EMPTY: RegisterInput = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export default function SignUpPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState<RegisterInput>(EMPTY);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<FieldErrors<RegisterInput>>({});
  const [termsError, setTermsError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update(field: keyof RegisterInput) {
    return (event: ChangeEvent<HTMLInputElement>) =>
      setValues((current) => ({ ...current, [field]: event.target.value }));
  }

  const passwordsMatch = values.confirmPassword.length > 0 && values.confirmPassword === values.password;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fieldErrors = validateRegister(values);
    const terms = validateTerms(acceptedTerms);
    setErrors(fieldErrors);
    setTermsError(terms);
    setFormError(null);
    if (Object.keys(fieldErrors).length > 0 || terms) return;

    setSubmitting(true);
    try {
      const pending = await register(values);
      navigate(`/verify-email?email=${encodeURIComponent(pending.email)}`, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        // Show per-field messages from the backend when present (for example, a taken email).
        if (error.errors) {
          setErrors(error.errors as FieldErrors<RegisterInput>);
        } else if (error.status === 409) {
          setErrors({ email: error.message });
        } else {
          setFormError(error.message);
        }
      } else {
        setFormError("Could not create your account. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout wide>
      <div className="card w-full p-6 sm:p-8">
        <h1 className="num text-2xl font-normal">Create your account</h1>
        <p className="mt-1 text-sm text-ink-600">We send a 6-digit code to confirm your email.</p>

        <div className="mt-6 space-y-5">
          <SocialButtons label="Sign up with Google" divider="Or sign up with email" />

          <form noValidate onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="First name" name="firstName" autoComplete="given-name" placeholder="First name"
                value={values.firstName} error={errors.firstName} onChange={update("firstName")} />
              <FormField label="Last name" name="lastName" autoComplete="family-name" placeholder="Last name"
                value={values.lastName} error={errors.lastName} onChange={update("lastName")} />
            </div>

            <FormField label="Email" name="email" type="email" autoComplete="email" placeholder="name@example.com"
              icon={<MailIcon className="h-4 w-4" />} value={values.email} error={errors.email} onChange={update("email")} />

            <PasswordField label="Password" name="password" autoComplete="new-password" placeholder="Create a password"
              hint={<span className="text-xs text-ink-500">Minimum 8 characters</span>}
              value={values.password} error={errors.password} onChange={update("password")} />
            <PasswordStrength password={values.password} />

            <PasswordField label="Confirm password" name="confirmPassword" autoComplete="new-password" placeholder="Repeat your password"
              matched={passwordsMatch} value={values.confirmPassword} error={errors.confirmPassword}
              onChange={update("confirmPassword")} />
            {passwordsMatch && !errors.confirmPassword && (
              <p className="-mt-2 text-xs font-medium text-brand-700">Passwords match</p>
            )}

            <div>
              <label className="flex items-start gap-3 text-sm text-ink-700">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-ink-300 accent-brand-700"
                />
                <span>
                  I understand that NutriDay stores my food log and profile to calculate my targets, and that its values
                  and allergen data are estimates.
                </span>
              </label>
              {termsError && <p className="mt-1.5 text-sm text-red-600">{termsError}</p>}
            </div>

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
              {submitting ? "Creating account…" : "Create account"}
            </button>
          </form>

          <p className="text-center text-sm text-ink-600">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-brand-800 underline underline-offset-2">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </AuthLayout>
  );
}
