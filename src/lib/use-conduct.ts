// Client-side conduct status hook. Polls /api/conduct-status when the user
// is signed in; surfaces banned UI + hides AI entry points.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface ConductState {
  loading: boolean;
  status: "active" | "warned" | "banned";
  banExpiresAt: string | null;
}

export function useConductStatus(): ConductState {
  const [state, setState] = useState<ConductState>({ loading: true, status: "active", banExpiresAt: null });

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) { if (!cancelled) setState({ loading: false, status: "active", banExpiresAt: null }); return; }
      try {
        const res = await fetch("/api/conduct-status", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: u.user.id }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json() as { status: "active" | "warned" | "banned"; banExpiresAt: string | null };
        if (!cancelled) setState({ loading: false, ...data });
      } catch {
        if (!cancelled) setState({ loading: false, status: "active", banExpiresAt: null });
      }
    }
    load();
    const id = setInterval(load, 60_000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  return state;
}
