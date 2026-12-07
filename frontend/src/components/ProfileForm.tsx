import { useState, type FormEvent, type ReactNode } from "react";
import { profileApi } from "../api/profileApi";
import { ApiError } from "../api/http";
import { useI18n } from "../i18n/useI18n";
import {
  EMPTY_PROFILE_FORM,
  buildProfileInput,
  validateProfileForm,
  type ProfileErrorKey,
  type ProfileFormValues,
} from "../lib/profile";
import type { ActivityLevel, NutritionGoal, ProfileResponse, Sex } from "../types/profile";

const ACTIVITY_LEVELS: ActivityLevel[] = ["SEDENTARY", "LIGHTLY_ACTIVE", "MODERATELY_ACTIVE", "VERY_ACTIVE", "EXTRA_ACTIVE"];
const GOALS: NutritionGoal[] = ["LOSE_WEIGHT", "MAINTAIN_WEIGHT", "GAIN_WEIGHT", "GAIN_MUSCLE", "GENERAL_HEALTHY_EATING"];

interface ProfileFormProps {
  /** Existing profile when the user edits their details. */
  initial?: ProfileResponse | null;
  onSaved: (profile: ProfileResponse) => void;
  onCancel?: () => void;
}

/** Collects the body data and goal that the backend needs for the daily targets and the program. */
export function ProfileForm({ initial, onSaved, onCancel }: ProfileFormProps) {
  const { t } = useI18n();
  const p = t.profileSetup;
  const [values, setValues] = useState<ProfileFormValues>(() =>
    initial
      ? {
          sex: initial.sex,
          dateOfBirth: initial.dateOfBirth,
          heightCm: String(initial.heightCm),
          weightKg: String(initial.weightKg),
          activityLevel: initial.activityLevel,
          goal: initial.goal,
          // The statement is confirmed again on every save.
          medicalConfirmed: false,
        }
      : EMPTY_PROFILE_FORM,
  );
  const [errors, setErrors] = useState<Partial<Record<ProfileErrorKey, true>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof ProfileFormValues>(key: K, value: ProfileFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateProfileForm(values, new Date());
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      onSaved(await profileApi.save(buildProfileInput(values)));
    } catch (caught) {
      setFormError(caught instanceof ApiError ? caught.message : t.common.genericError);
    } finally {
      setSaving(false);
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const inputClass =
    "mt-1 w-full rounded-lg border border-ink-300 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-none";

  return (
    <form noValidate onSubmit={handleSubmit} className="card p-6">
      <h2 className="font-serif text-lg font-normal">{p.title}</h2>
      <p className="mt-1 text-sm text-ink-600">{p.subtitle}</p>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <ChoiceField label={p.sex} error={errors.sex ? p.errors.sex : null}>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {(["MALE", "FEMALE"] as Sex[]).map((sex) => (
              <ChoiceButton key={sex} pressed={values.sex === sex} onClick={() => set("sex", sex)}>
                {sex === "MALE" ? p.male : p.female}
              </ChoiceButton>
            ))}
          </div>
        </ChoiceField>

        <Field label={p.birthDate} error={errors.dateOfBirth ? p.errors.dateOfBirth : errors.age ? p.errors.age : null}>
          <input
            type="date"
            max={today}
            className={inputClass}
            value={values.dateOfBirth}
            onChange={(event) => set("dateOfBirth", event.target.value)}
          />
        </Field>

        <Field label={p.height} error={errors.heightCm ? p.errors.heightCm : null}>
          <input
            inputMode="decimal"
            className={inputClass}
            value={values.heightCm}
            onChange={(event) => set("heightCm", event.target.value)}
          />
        </Field>

        <Field label={p.weight} error={errors.weightKg ? p.errors.weightKg : null}>
          <input
            inputMode="decimal"
            className={inputClass}
            value={values.weightKg}
            onChange={(event) => set("weightKg", event.target.value)}
          />
        </Field>

        <Field label={p.activity} error={errors.activityLevel ? p.errors.activityLevel : null}>
          <select
            className={inputClass}
            value={values.activityLevel}
            onChange={(event) => set("activityLevel", event.target.value as ActivityLevel | "")}
          >
            <option value="">—</option>
            {ACTIVITY_LEVELS.map((level) => (
              <option key={level} value={level}>
                {p.activityOptions[level]}
              </option>
            ))}
          </select>
        </Field>

        <ChoiceField label={p.goal} error={errors.goal ? p.errors.goal : null} className="sm:col-span-2">
          <div className="mt-1 grid gap-2 sm:grid-cols-3">
            {GOALS.map((goal) => (
              <ChoiceButton key={goal} pressed={values.goal === goal} onClick={() => set("goal", goal)}>
                {p.goalOptions[goal]}
              </ChoiceButton>
            ))}
          </div>
        </ChoiceField>
      </div>

      <div className="mt-6">
        <label className="flex items-start gap-3 rounded-xl bg-accent-50 p-4 text-sm text-accent-700">
          <input
            type="checkbox"
            checked={values.medicalConfirmed}
            onChange={(event) => set("medicalConfirmed", event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-ink-300 accent-brand-700"
          />
          <span>{p.medical}</span>
        </label>
        {errors.medical && <p className="mt-1.5 text-sm text-red-600">{p.errors.medical}</p>}
      </div>

      {formError && (
        <p role="alert" className="alert-error mt-4">
          {formError}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-secondary">
            {p.cancel}
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="btn-primary"
        >
          {saving ? p.saving : p.save}
        </button>
      </div>
    </form>
  );
}

function Field({ label, error, className, children }: { label: string; error: string | null; className?: string; children: ReactNode }) {
  return (
    <label className={`block text-sm font-medium ${className ?? ""}`}>
      {label}
      {children}
      {error && <span className="mt-1 block text-sm font-normal text-red-600">{error}</span>}
    </label>
  );
}

// A group of buttons must not sit inside a <label>: clicking the label text would press the first button.
function ChoiceField({ label, error, className, children }: { label: string; error: string | null; className?: string; children: ReactNode }) {
  return (
    <fieldset className={`block text-sm font-medium ${className ?? ""}`}>
      <legend>{label}</legend>
      {children}
      {error && <span className="mt-1 block text-sm font-normal text-red-600">{error}</span>}
    </fieldset>
  );
}

function ChoiceButton({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`rounded-lg border px-3 py-2 text-left text-sm font-medium ${
        pressed ? "border-brand-700 bg-ink-100 text-brand-900" : "border-ink-300 bg-white text-ink-700 hover:bg-ink-50"
      }`}
    >
      {children}
    </button>
  );
}
