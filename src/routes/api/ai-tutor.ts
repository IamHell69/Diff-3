// AI Tutor streaming endpoint. Loads the user's recent case attempts,
// folds the weak-area summary into the system prompt, and streams a reply
// with the user's BYOK Gemini key. Refuses (402) without a key.

import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createClient } from "@supabase/supabase-js";
import { getProvider } from "@/lib/ai-providers";
import { readUserKeyFromRequest } from "@/lib/ai-provider.server";
import { checkConduct, lastUserText } from "@/lib/moderation.server";

type Body = { messages?: UIMessage[]; userId?: string };

function buildSystemPrompt(weak: Array<{ specialty: string; attempts: number; correct: number; accuracy: number; recent: string[] }>): string {
  const totals = weak.reduce((n, w) => n + w.attempts, 0);
  const lines = weak.slice(0, 6).map((w) =>
    `• ${w.specialty}: ${w.correct}/${w.attempts} correct (${w.accuracy}% accuracy)${w.recent.length ? ` — recent dx: ${w.recent.join("; ")}` : ""}`
  ).join("\n");
  return `You are a senior medical consultant acting as the trainee's personal tutor inside the Differential app.

The trainee has completed ${totals} simulator cases. Their performance by specialty:
${lines || "(no recent attempts yet)"}

TUTORING STYLE
1. Always start by addressing the trainee's specific weak areas above if relevant to their question.
2. Teach in a Socratic, case-based way. Ask short questions, then explain.
3. Use clean clinical reasoning: differential first, mechanism second, management third.
4. If a question is vague, ask the trainee what year of study they're in or what case prompted the question.
5. Keep answers under 250 words unless they explicitly ask for depth.
6. NEVER claim certainty about a real patient — you are an educational tool.
7. Use plain markdown headings and short bullet lists. No emojis.

If the trainee has zero attempts, suggest 2–3 starter cases (e.g. STEMI, DKA, sepsis) and tell them where to find them in the Hospital Hub → Clinical Cases.`;
}

export const Route = createFileRoute("/api/ai-tutor")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { messages, userId } = (await request.json()) as Body;
        if (!Array.isArray(messages) || !userId) {
          return new Response("messages + userId required", { status: 400 });
        }
        const userKey = readUserKeyFromRequest(request);
        if (!userKey) {
          return Response.json(
            { error: "ai_key_required", message: "Add your AI provider key in Settings." },
            { status: 402 },
          );
        }

        const text = lastUserText(messages as Array<{ role: string; parts?: Array<{ type: string; text?: string }> }>);
        if (text) {
          const decision = await checkConduct({ userId, surface: "ai_tutor", text });
          if (!decision.allowed) {
            return Response.json(
              { error: "conduct_violation", banned: decision.banned, category: decision.category, severity: decision.severity, banExpiresAt: decision.banExpiresAt },
              { status: 451 },
            );
          }
        }

        const sb = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY!,
          { auth: { persistSession: false, autoRefreshToken: false } },
        );
        const { data } = await sb
          .from("case_attempts")
          .select("diagnosis_correct, accuracy_percent, diagnosis_submitted, case_definitions(specialty)")
          .eq("user_id", userId)
          .eq("status", "completed")
          .order("completed_at", { ascending: false })
          .limit(50);

        const rows = (data ?? []) as unknown as Array<{
          diagnosis_correct: boolean | null;
          accuracy_percent: number | null;
          diagnosis_submitted: string | null;
          case_definitions: { specialty: string | null } | { specialty: string | null }[] | null;
        }>;
        const by = new Map<string, { attempts: number; correct: number; sum: number; recent: string[] }>();
        for (const r of rows) {
          const cd = Array.isArray(r.case_definitions) ? r.case_definitions[0] : r.case_definitions;
          const key = cd?.specialty ?? "general";
          const e = by.get(key) ?? { attempts: 0, correct: 0, sum: 0, recent: [] };
          e.attempts += 1;
          if (r.diagnosis_correct) e.correct += 1;
          e.sum += Number(r.accuracy_percent ?? 0);
          if (e.recent.length < 3 && r.diagnosis_submitted) e.recent.push(r.diagnosis_submitted);
          by.set(key, e);
        }
        const weak = Array.from(by.entries()).map(([specialty, v]) => ({
          specialty, attempts: v.attempts, correct: v.correct,
          accuracy: v.attempts ? Math.round(v.sum / v.attempts) : 0,
          recent: v.recent,
        })).sort((a, b) => a.accuracy - b.accuracy);

        const { model } = getProvider({ providerId: "gemini", userKey });
        const result = streamText({
          model,
          system: buildSystemPrompt(weak),
          messages: await convertToModelMessages(messages),
        });
        return result.toUIMessageStreamResponse();
      },
    },
  },
});
