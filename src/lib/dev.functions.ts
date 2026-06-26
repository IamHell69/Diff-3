// Profile self-service server functions used by Settings.
// (Dev/debug tooling has been removed.)

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const wipeMyProgress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("case_attempts").delete().eq("user_id", context.userId);
    await supabaseAdmin.from("competencies").delete().eq("user_id", context.userId);
    await supabaseAdmin
      .from("user_stats")
      .update({
        cases_completed: 0,
        cases_correct: 0,
        patients_saved: 0,
        patients_lost: 0,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", context.userId);
    await supabaseAdmin
      .from("profiles")
      .update({
        xp: 0,
        rank: "medical_student",
        unlocked_modes: ["student_ward"],
        updated_at: new Date().toISOString(),
      })
      .eq("id", context.userId);
    return { ok: true };
  });

export const updateDisplayName = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { name: string }) => {
    const trimmed = (data?.name ?? "").trim();
    if (trimmed.length < 2) throw new Error("Name must be at least 2 characters.");
    if (trimmed.length > 40) throw new Error("Name must be 40 characters or fewer.");
    return { name: trimmed };
  })
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({ display_name: data.name, updated_at: new Date().toISOString() })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { name: data.name };
  });
