const KEYS = {
  map:               "quakequest_map",
  difficulty:        "quakequest_difficulty",
  soundEnabled:      "quakequest_sound_enabled",
  tutorialCompleted: "quakequest_tutorial_completed",
  stats:             "quakequest_stats",
} as const;

export type StorageKey = keyof typeof KEYS;

export function lsGet(key: StorageKey): string | null {
  return localStorage.getItem(KEYS[key]);
}

export function lsSet(key: StorageKey, value: string): void {
  localStorage.setItem(KEYS[key], value);
}

export function lsGetJson<T>(key: StorageKey): T | null {
  const raw = lsGet(key);
  if (!raw) return null;
  try { return JSON.parse(raw) as T; } catch { return null; }
}

export function lsSetJson(key: StorageKey, value: unknown): void {
  lsSet(key, JSON.stringify(value));
}
