// Client-safe helpers for "Bring Your Own" Gemini API key.
// The key is stored only in localStorage on the user's device and sent
// as a per-request header to our own API routes / server functions.
// We never persist it server-side.

export const USER_GEMINI_HEADER = "x-user-gemini-key";
const LS_KEY = "differential.geminiKey.v1";

export function getUserGeminiKey(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(LS_KEY);
    return v && v.trim() ? v.trim() : null;
  } catch {
    return null;
  }
}

export function setUserGeminiKey(key: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (!key) window.localStorage.removeItem(LS_KEY);
    else window.localStorage.setItem(LS_KEY, key.trim());
  } catch {}
}

export function userKeyHeaders(): Record<string, string> {
  const k = getUserGeminiKey();
  return k ? { [USER_GEMINI_HEADER]: k } : {};
}

/** Lightweight format sanity check — does NOT call the API.
 *  Google ships multiple key formats (legacy "AIza..." and newer "AQ.Ab..."),
 *  so we only check for plausible length and no whitespace. The real
 *  validation happens on the first AI request. */
export function looksLikeGeminiKey(k: string): boolean {
  const s = k.trim();
  return s.length >= 20 && !/\s/.test(s);
}
