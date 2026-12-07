import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { CheckCircleIcon, EyeIcon, EyeOffIcon, LockIcon as LockGlyph } from "./icons";

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: ReactNode;
  icon?: ReactNode;
  trailing?: ReactNode;
}

export function FormField({ label, error, hint, icon, trailing, id, className = "", ...inputProps }: FieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-medium text-ink-800">
          {label}
        </label>
        {hint}
      </div>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500">{icon}</span>
        )}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`input ${icon ? "pl-10" : ""} ${trailing ? "pr-20" : ""} ${
            error ? "border-red-400 focus:border-red-500 focus:ring-red-500/25" : ""
          } ${className}`}
          {...inputProps}
        />
        {trailing && <span className="absolute right-3.5 top-1/2 flex -translate-y-1/2 items-center gap-2">{trailing}</span>}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

interface PasswordFieldProps extends Omit<FieldProps, "type" | "trailing" | "icon"> {
  matched?: boolean;
}

/** Password input with a show/hide button and an optional green tick when the confirmation matches. */
export function PasswordField({ matched = false, ...props }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <FormField
      {...props}
      type={visible ? "text" : "password"}
      icon={<LockGlyph />}
      trailing={
        <>
          {matched && <CheckCircleIcon className="h-5 w-5 text-brand-700" />}
          <button
            type="button"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? "Hide password" : "Show password"}
            className="text-ink-500 hover:text-ink-700"
          >
            {visible ? <EyeOffIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
          </button>
        </>
      }
    />
  );
}
