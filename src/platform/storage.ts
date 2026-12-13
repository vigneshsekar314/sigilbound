// Saved data, namespaced as the Game Vibes frame does ("omarchy-game:sigilbound:<key>") so saves
// from the legacy build are still found. Storage can fail or hold junk; the game must still run.
const NAME = 'sigilbound';
const keyOf = (key: string) => `omarchy-game:${NAME}:${key}`;

export const saved = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(keyOf(key));
      if (raw === null) return fallback;
      return (JSON.parse(raw) as T) ?? fallback;
    } catch { return fallback; }
  },
  set(key: string, value: unknown): void {
    try { localStorage.setItem(keyOf(key), JSON.stringify(value)); } catch { /* full or blocked */ }
  },
  remove(key: string): void {
    try { localStorage.removeItem(keyOf(key)); } catch { /* blocked */ }
  },
};
