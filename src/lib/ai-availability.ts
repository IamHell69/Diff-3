// Reactive client-side gate for AI-powered features.
// AI is enabled only when the user has saved a personal Gemini API key.
import { useEffect, useState } from "react";
import { getUserGeminiKey } from "./user-gemini";

const LS_KEY = "differential.geminiKey.v1";

export function useAiEnabled(): boolean {
  const [enabled, setEnabled] = useState<boolean>(() => !!getUserGeminiKey());

  useEffect(() => {
    const recheck = () => setEnabled(!!getUserGeminiKey());
    recheck();
    const onStorage = (e: StorageEvent) => {
      if (e.key === LS_KEY || e.key === null) recheck();
    };
    const onFocus = () => recheck();
    const onCustom = () => recheck();
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    window.addEventListener("differential:ai-key-changed", onCustom);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("differential:ai-key-changed", onCustom);
    };
  }, []);

  return enabled;
}

/** Fire after setUserGeminiKey so same-tab listeners update immediately. */
export function notifyAiKeyChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event("differential:ai-key-changed"));
}
