import { useEffect, useSyncExternalStore } from "react";
import { preferencesApi } from "../api/preferencesApi";
import { useAuth } from "../auth/useAuth";
import { decodeAvatar, encodeAvatar, type AvatarConfig } from "./avatar";

/**
 * The signed-in user's avatar, loaded once per login from the server and shared by the sidebar, the dashboard
 * and the editor. Kept in memory only. Until the user saves one, a starting avatar is made from their email.
 */
let stored: string | null = null;
let loaded = false;
let loadedFor: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function useMyAvatar(): { config: AvatarConfig; custom: boolean; loaded: boolean } {
  const { user } = useAuth();
  useEffect(() => {
    if (!user || loadedFor === user.id) return;
    loadedFor = user.id;
    stored = null;
    loaded = false;
    emit();
    preferencesApi
      .get()
      .then((preferences) => {
        stored = preferences.avatar ?? null;
        loaded = true;
        emit();
      })
      .catch(() => {
        loadedFor = null;
      });
  }, [user]);
  const text = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => stored,
  );
  return { config: decodeAvatar(text, user?.email ?? ""), custom: text !== null, loaded: loaded && loadedFor === user?.id };
}

/** Set when a new user picks "Skip for now", so they are not sent back to the builder in this session. */
let skipped = false;

export function skipAvatarSetup() {
  skipped = true;
}

export function avatarSetupSkipped(): boolean {
  return skipped;
}

/** Saves the avatar on the server and updates every place that shows it. */
export async function saveMyAvatar(config: AvatarConfig): Promise<void> {
  const saved = await preferencesApi.update({ avatar: encodeAvatar(config) });
  stored = saved.avatar ?? null;
  loaded = true;
  emit();
}
