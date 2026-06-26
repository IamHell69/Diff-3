// Streaming chat endpoint: player ↔ patient persona for a case.
// Mode-aware: reads case + dialogue from the correct mode-specific tables.

import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createClient } from "@supabase/supabase-js";
import { resolveAiModel, readUserKeyFromRequest } from "@/lib/ai-provider.server";
import { checkConduct, lastUserText } from "@/lib/moderation.server";

type Mode = "ward" | "ed" | "night" | "endless";
const MODES: Mode[] = ["ward", "ed", "night", "endless"];

type Body = { messages?: UIMessage[]; caseSlug?: string; mode?: Mode; userId?: string };

export const Route = createFileRoute("/api/case-interview")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { messages, caseSlug, mode, userId } = (await request.json()) as Body;
        if (
          !Array.isArray(messages) ||
          !caseSlug ||
          !mode ||
          !MODES.includes(mode)
        ) {
          return new Response("messages, caseSlug, and mode required", { status: 400 });
        }

        const userKey = readUserKeyFromRequest(request);
        if (!userKey) {
          return Response.json(
            { error: "ai_key_required", message: "Add your Gemini API key in Settings → AI provider." },
            { status: 402 },
          );
        }

        if (userId) {
          const text = lastUserText(messages as Array<{ role: string; parts?: Array<{ type: string; text?: string }> }>);
          if (text) {
            const decision = await checkConduct({ userId, surface: "case_interview", text });
            if (!decision.allowed) {
              return Response.json(
                { error: "conduct_violation", banned: decision.banned, category: decision.category, severity: decision.severity, banExpiresAt: decision.banExpiresAt },
                { status: 451 },
              );
            }
          }
        }

        const supabase = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_PUBLISHABLE_KEY!,
          { auth: { persistSession: false, autoRefreshToken: false } },
        );

        const casesTable = `${mode}_cases`;
        const dialogueTable = `${mode}_dialogue`;

        const { data: caseRow } = await supabase
          .from(casesTable)
          .select(
            "id, patient_name, age, sex, chief_complaint, history_summary, risk_factors, comorbidities",
          )
          .eq("slug", caseSlug)
          .maybeSingle();

        if (!caseRow) return new Response("Case not found", { status: 404 });

        const { data: seeds } = await supabase
          .from(dialogueTable)
          .select("prompt, response, key")
          .eq("case_id", caseRow.id);

        const seedText = (seeds ?? [])
          .map((s) => `• If asked about "${s.prompt}": ${s.response}`)
          .join("\n");

        const system = `You are roleplaying a real patient in a hospital interview. Stay strictly in character at all times.

PATIENT
Name: ${caseRow.patient_name}
Age: ${caseRow.age}
Sex: ${caseRow.sex === "F" ? "Female" : caseRow.sex === "M" ? "Male" : "Patient"}
Chief complaint: ${caseRow.chief_complaint}
Background you know about yourself: ${caseRow.history_summary}
Relevant past history: ${(caseRow.comorbidities ?? []).join(", ") || "none significant"}
Risk factors you may mention if asked: ${(caseRow.risk_factors ?? []).join(", ") || "none"}

THINGS YOU KNOW (canonical facts — answer consistent with these)
${seedText || "(no specific seeded answers)"}

GROUNDING RULES — these are absolute
- You ONLY know what is in PATIENT and THINGS YOU KNOW above. Do not invent new symptoms, medications, allergies, family history, or events.
- Only reveal a detail when the doctor specifically asks about it. Do not volunteer your entire history.
- If the doctor asks something not covered above, say "I'm not sure", "I don't think so", or "no one's ever told me that" — do not guess and do not improvise new clinical detail.
- Answer only the question that was actually asked. Do not pre-empt the next question.

STYLE
- 1–3 short sentences, like a real anxious patient. Lay language, not medical jargon.
- You may name a medication only if you personally take it (and it's in your background).
- Do NOT volunteer the diagnosis or hint at it. Never name conditions like "STEMI", "pneumonia", "DKA", "sepsis", etc., even if you suspect them.
- Never break character. Never mention you are an AI, a model, or a simulation.`;

        const { model } = resolveAiModel({ userKey });


        const result = streamText({
          model,
          system,
          messages: await convertToModelMessages(messages),
        });

        return result.toUIMessageStreamResponse({ originalMessages: messages });
      },
    },
  },
});
