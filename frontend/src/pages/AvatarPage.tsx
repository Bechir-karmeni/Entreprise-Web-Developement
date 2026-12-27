import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AppShell } from "../components/AppShell";
import { Avatar, type AvatarMood } from "../components/Avatar";
import { useToast } from "../components/Toaster";
import { ApiError } from "../api/http";
import { useI18n } from "../i18n/useI18n";
import {
  BACKGROUNDS,
  HAIR_COLORS,
  PART_SIZES,
  SHIRT_COLORS,
  SKIN_TONES,
  randomAvatar,
  type AvatarConfig,
} from "../lib/avatar";
import { saveMyAvatar, skipAvatarSetup, useMyAvatar } from "../lib/avatarStore";

type Part = keyof AvatarConfig;

/** Parts chosen by colour swatch; the others are shown as small avatars wearing each option. */
const SWATCHES: Partial<Record<Part, string[]>> = {
  skin: SKIN_TONES,
  hairColor: HAIR_COLORS,
  shirt: SHIRT_COLORS,
  background: BACKGROUNDS,
};

const PART_ORDER: Part[] = ["skin", "hair", "hairColor", "eyes", "mouth", "beard", "accessory", "shirt", "background"];
const MOODS: AvatarMood[] = ["default", "sleepy", "happy", "proud", "hungry", "concerned"];

/** Form pattern: build your avatar, with a live preview of how it reacts to your day. */
export default function AvatarPage() {
  const { t } = useI18n();
  const a = t.avatar;
  const toast = useToast();
  const { config: saved, custom } = useMyAvatar();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const welcome = params.get("welcome") === "1";
  const [draft, setDraft] = useState<AvatarConfig>(saved);
  const [touched, setTouched] = useState(false);
  const [mood, setMood] = useState<AvatarMood>("default");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Show the saved avatar once it has loaded, unless the user already started changing it.
  useEffect(() => {
    if (!touched) setDraft(saved);
  }, [saved, touched]);

  function change(part: Part, value: number) {
    setTouched(true);
    setDraft((current) => ({ ...current, [part]: value }));
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await saveMyAvatar(draft);
      setTouched(false);
      toast({ message: a.saved });
      if (welcome) navigate("/dashboard");
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : t.common.genericError);
    } finally {
      setSaving(false);
    }
  }

  const optionLabels = a.options as Record<Part, string[]>;

  return (
    <AppShell title={welcome ? a.welcomeTitle : a.title} subtitle={welcome ? a.welcomeText : a.subtitle}>
      <div className="grid gap-4 lg:grid-cols-3">
        <aside className="card space-y-4 p-6 lg:sticky lg:top-4 lg:self-start">
          <div className="flex justify-center">
            <Avatar config={draft} mood={mood} size={176} label={a.previewLabel} />
          </div>
          <fieldset>
            <legend className="label">{a.moodLabel}</legend>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {MOODS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={mood === option}
                  onClick={() => setMood(option)}
                  className={`min-h-9 rounded-sm border px-2.5 text-sm ${
                    mood === option ? "border-ink-900 bg-ink-900 text-white" : "border-line-strong hover:bg-ink-100"
                  }`}
                >
                  {a.moods[option]}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink-600">{a.moodHint}</p>
          </fieldset>
          {error && <p role="alert" className="alert-error">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary flex-1" disabled={saving} onClick={save}>
              {saving ? t.common.loading : welcome ? a.saveAndStart : a.save}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setTouched(true);
                setDraft(randomAvatar());
              }}
            >
              {a.random}
            </button>
          </div>
          {touched && <p className="text-xs text-ink-600">{a.unsaved}</p>}
          {welcome && !custom && (
            <Link to="/dashboard" onClick={skipAvatarSetup} className="block text-sm text-ink-600 underline underline-offset-4 hover:text-ink-900">
              {a.later}
            </Link>
          )}
        </aside>

        <div className="space-y-4 lg:col-span-2">
          {PART_ORDER.map((part) => {
            const swatches = SWATCHES[part];
            return (
              <fieldset key={part} className="card p-5">
                <legend className="sr-only">{a.parts[part]}</legend>
                <p className="font-serif text-lg" aria-hidden="true">{a.parts[part]}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {Array.from({ length: PART_SIZES[part] }, (_, index) => {
                    const selected = draft[part] === index;
                    const name = swatches ? `${a.parts[part]} ${index + 1}` : optionLabels[part]?.[index] ?? String(index + 1);
                    return (
                      <button
                        key={index}
                        type="button"
                        aria-pressed={selected}
                        aria-label={name}
                        title={name}
                        onClick={() => change(part, index)}
                        className={`rounded-full p-0.5 ring-offset-2 ring-offset-white transition-transform hover:scale-105 ${
                          selected ? "ring-2 ring-ink-900" : "ring-1 ring-line-strong"
                        }`}
                      >
                        {swatches ? (
                          <span className="block h-10 w-10 rounded-full" style={{ backgroundColor: swatches[index] }} />
                        ) : (
                          <Avatar config={{ ...draft, [part]: index }} size={52} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}
