// Server functions for procedure attempts. Saved on completion only.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const StepLogZ = z.object({
  stepId: z.string(),
  optionId: z.string(),
  weight: z.number(),
  criticalFail: z.boolean(),
  complication: z.string().optional(),
  atSeconds: z.number(),
});

const SaveZ = z.object({
  procedureId: z.string(),
  stepsLog: z.array(StepLogZ),
  score: z.number(),
  maxScore: z.number(),
  criticalFails: z.array(z.string()),
  complications: z.array(z.string()),
  timeTakenSeconds: z.number(),
  outcome: z.enum(["pass", "fail", "critical_fail"]),
  grade: z.string(),
});

export const saveProcedureAttempt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => SaveZ.parse(data))
  .handler(async ({ data, context }) => {
    const { error, data: row } = await context.supabase
      .from("procedure_attempts")
      .insert({
        user_id: context.userId,
        procedure_id: data.procedureId,
        steps_log: data.stepsLog,
        score: data.score,
        max_score: data.maxScore,
        critical_fails: data.criticalFails,
        complications: data.complications,
        time_taken_seconds: data.timeTakenSeconds,
        outcome: data.outcome,
        grade: data.grade,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id };
  });

export const listMyProcedureAttempts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("procedure_attempts")
      .select("id, procedure_id, score, max_score, grade, outcome, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return data ?? [];
  });
