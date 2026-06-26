import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(ctx: { supabase: any; userId: string }) {
  const { data, error } = await ctx.supabase.rpc("has_role", {
    _user_id: ctx.userId,
    _role: "admin",
  });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden");
}

export const listFeedback = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("feedback")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const getAnalyticsSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data, error } = await context.supabase
      .from("analytics_events")
      .select("event_name,page_path,session_id,duration_ms,created_at")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(5000);
    if (error) throw new Error(error.message);

    const rows = data ?? [];
    const byEvent = new Map<string, number>();
    const byPath = new Map<string, number>();
    const sessions = new Map<string, number>();
    for (const r of rows) {
      byEvent.set(r.event_name, (byEvent.get(r.event_name) ?? 0) + 1);
      if (r.page_path) byPath.set(r.page_path, (byPath.get(r.page_path) ?? 0) + 1);
      if (r.session_id && typeof r.duration_ms === "number") {
        sessions.set(r.session_id, (sessions.get(r.session_id) ?? 0) + r.duration_ms);
      }
    }
    const sessionDurations = [...sessions.values()];
    const avgSessionMs =
      sessionDurations.length > 0
        ? Math.round(sessionDurations.reduce((a, b) => a + b, 0) / sessionDurations.length)
        : 0;
    const sort = (m: Map<string, number>) =>
      [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([k, v]) => ({ key: k, count: v }));

    return {
      totalEvents: rows.length,
      uniqueSessions: sessions.size,
      avgSessionMs,
      topEvents: sort(byEvent),
      topPaths: sort(byPath),
    };
  });
