// Streaming patient chat for the AI Clinical Simulator.
// Receives sessionId + messages, loads the hidden patient + emotional state,
// streams the patient roleplay reply, and persists the new user/assistant
// turns into ai_sim_messages.

import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createClient } from "@supabase/supabase-js";
import { getProvider, type ProviderId } from "@/lib/ai-providers";
import { HiddenPatientZ } from "@/lib/ai-sim/schemas";
import { buildPatientSystemPrompt } from "@/lib/ai-sim/prompts";
import { readUserKeyFromRequest } from "@/lib/ai-provider.server";
import { checkConduct, lastUserText } from "@/lib/moderation.server";

type Body = {
  messages?: UIMessage[];
  sessionId?: string;
  providerId?: ProviderId;
};

export const Route = createFileRoute("/api/ai-sim-patient")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { messages, sessionId, providerId } = (await request.json()) as Body;
        if (!Array.isArray(messages) || !sessionId) {
          return new Response("messages and sessionId required", { status: 400 });
        }
        const userKey = readUserKeyFromRequest(request);
        if (!userKey) {
          return Response.json(
            { error: "ai_key_required", message: "Add your AI provider key in Settings." },
            { status: 402 },
          );
        }

        const sb = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY!,
          { auth: { persistSession: false, autoRefreshToken: false } },
        );
        const { data: session } = await sb
          .from("ai_sim_sessions")
          .select("id, hidden_patient, started_at, status, user_id")
          .eq("id", sessionId)
          .maybeSingle();
        if (!session) return new Response("Session not found", { status: 404 });
        if (session.status === "completed") {
          return new Response("Session already completed", { status: 410 });
        }

        if (session.user_id) {
          const text = lastUserText(messages as Array<{ role: string; parts?: Array<{ type: string; text?: string }> }>);
          if (text) {
            const decision = await checkConduct({ userId: session.user_id as string, surface: "ai_sim_patient", text });
            if (!decision.allowed) {
              return Response.json(
                { error: "conduct_violation", banned: decision.banned, category: decision.category, severity: decision.severity, banExpiresAt: decision.banExpiresAt },
                { status: 451 },
              );
            }
          }
        }

        const hidden = HiddenPatientZ.parse(session.hidden_patient);
        const elapsedMin = Math.max(
          0,
          Math.floor((Date.now() - new Date(session.started_at as string).getTime()) / 60_000),
        );

        const { model } = getProvider({
          providerId: providerId ?? "gemini",
          userKey,
        });

        // Persist the latest user message before streaming so transcripts
        // survive even if the stream is dropped.
        const lastUser = [...messages].reverse().find((m) => m.role === "user");
        const lastUserContent = lastUser?.parts
          ?.filter((p) => p.type === "text")
          .map((p) => ("text" in p ? p.text : ""))
          .join("") ?? "";
        if (lastUserContent) {
          await sb.from("ai_sim_messages").insert({
            session_id: sessionId,
            role: "user",
            content: lastUserContent,
          });
        }

        const result = streamText({
          model,
          system: buildPatientSystemPrompt(hidden, elapsedMin),
          messages: await convertToModelMessages(messages),
          onFinish: async ({ text }) => {
            if (text) {
              await sb.from("ai_sim_messages").insert({
                session_id: sessionId,
                role: "assistant",
                content: text,
              });
            }
          },
        });

        return result.toUIMessageStreamResponse();
      },
    },
  },
});
