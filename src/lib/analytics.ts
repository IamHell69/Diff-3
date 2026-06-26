// Lightweight client analytics. Fire-and-forget, no PII.
import { trackEvent } from "./feedback.functions";

const SESSION_KEY = "differential_session_id";
const PAGE_START_KEY = "differential_page_start";

function getSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = (crypto.randomUUID?.() ?? `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);
    sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export function track(eventName: string, properties: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  const payload = {
    event_name: eventName,
    page_path: window.location.pathname,
    session_id: getSessionId(),
    properties,
  };
  // Fire and forget; never block UI on analytics
  trackEvent({ data: payload }).catch(() => {});
}

export function trackPageView(path: string) {
  if (typeof window === "undefined") return;
  // Close previous page-view duration if present
  const prev = sessionStorage.getItem(PAGE_START_KEY);
  if (prev) {
    try {
      const { path: prevPath, t } = JSON.parse(prev) as { path: string; t: number };
      const duration = Math.max(0, Date.now() - t);
      trackEvent({
        data: {
          event_name: "page_leave",
          page_path: prevPath,
          session_id: getSessionId(),
          duration_ms: duration,
        },
      }).catch(() => {});
    } catch {
      /* ignore */
    }
  }
  sessionStorage.setItem(PAGE_START_KEY, JSON.stringify({ path, t: Date.now() }));
  track("page_view", { path });
}
