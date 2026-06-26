// Server-only helper. AI features are BYOK-only: the caller MUST supply
// their personal Gemini API key, which we forward to Google's OpenAI-
// compatible endpoint. No shared-gateway fallback.

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

export class AiKeyRequiredError extends Error {
  code = "ai_key_required" as const;
  constructor() {
    super("Gemini API key required. Add yours in Settings → AI provider.");
    this.name = "AiKeyRequiredError";
  }
}

export interface ResolveModelArgs {
  userKey?: string | null;
  userModel?: string;
}

export function resolveAiModel(args: ResolveModelArgs) {
  const userKey = args.userKey?.trim();
  if (!userKey) throw new AiKeyRequiredError();
  const google = createOpenAICompatible({
    name: "user-gemini",
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai",
    headers: { Authorization: `Bearer ${userKey}` },
  });
  return { model: google(args.userModel ?? "gemini-2.5-flash"), source: "user" as const };
}

/** Read the BYOK key from a request header, if present. */
export function readUserKeyFromRequest(request: Request): string | null {
  const v = request.headers.get("x-user-gemini-key");
  return v && v.trim() ? v.trim() : null;
}

