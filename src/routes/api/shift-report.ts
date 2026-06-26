// Generates a consultant-style end-of-shift paragraph via Lovable AI Gateway.
// Public-ish: client-only call from end-of-shift screen. No DB writes.

import { createFileRoute } from "@tanstack/react-router";
import { generateText } from "ai";
import { resolveAiModel, readUserKeyFromRequest } from "@/lib/ai-provider.server";

interface PatientSummary {
  name: string;
  chiefComplaint: string;
  triage: "red" | "amber" | "green";
  outcome: "dispositioned_correct" | "dispositioned_missed" | "deferred" | "deceased" | "not_seen";
  doorToDecisionMin?: number;
}

interface Body {
  mode: "ed" | "night";
  durationMin: number;
  fatigue?: number;
  triageAccuracy: number; // 0–100 — % of reds seen before greens
  patients: PatientSummary[];
}

export const Route = createFileRoute("/api/shift-report")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json()) as Body;
        const userKey = readUserKeyFromRequest(request);
        if (!userKey) {
          return Response.json(
            { error: "ai_key_required", message: "Add your Gemini API key in Settings → AI provider." },
            { status: 402 },
          );
        }

        const { model } = resolveAiModel({ userKey, userModel: "gemini-2.5-flash" });

        const lines = body.patients.map(
          (p, i) =>
            `${i + 1}. ${p.name} — ${p.chiefComplaint} · triage ${p.triage.toUpperCase()} · ${p.outcome}` +
            (p.doorToDecisionMin != null ? ` · ${p.doorToDecisionMin}m door-to-decision` : ""),
        ).join("\n");

        const prompt =
          `You are the on-call consultant debriefing a junior at the end of a ${body.mode === "ed" ? "12-minute ED" : "15-minute night"} shift.\n` +
          `Triage prioritisation: ${body.triageAccuracy}% (higher = reds seen first).\n` +
          (body.fatigue != null ? `End-of-shift fatigue: ${body.fatigue}%.\n` : "") +
          `Patients:\n${lines}\n\n` +
          `Write a 3-4 sentence verbal debrief in second person. Be direct, kind, specific. ` +
          `Mention one thing they did well and one concrete thing to improve. ` +
          `No bullet points, no headings, plain prose.`;

        try {
          const { text } = await generateText({ model, prompt });
          return Response.json({ summary: text.trim() });
        } catch (e) {
          return Response.json({
            summary:
              "Solid effort. Make sure the sickest patient is always the one you reach for next, and keep your handovers crisp — that's where shifts are won or lost.",
            error: e instanceof Error ? e.message : "ai_failed",
          });
        }
      },
    },
  },
});
