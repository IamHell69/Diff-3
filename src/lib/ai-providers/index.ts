// Provider abstraction for the AI Clinical Simulator.
// The existing handcrafted simulator still uses resolveAiModel directly;
// new AI-Sim code goes through getProvider() so additional providers
// (OpenAI, Anthropic, OpenRouter, local) can be added without rewrites.
//
// MVP: Gemini is the only fully wired adapter. Others throw a friendly
// "not yet supported" error so the UI can show a clear message.

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { AiKeyRequiredError } from "../ai-provider.server";

export type ProviderId = "gemini" | "openai" | "anthropic" | "openrouter" | "local";

export interface ResolvedProvider {
  id: ProviderId;
  // The AI SDK LanguageModel produced by this provider.
  model: ReturnType<ReturnType<typeof createOpenAICompatible>>;
}

export function getProvider(args: {
  providerId?: ProviderId;
  userKey?: string | null;
  modelOverride?: string;
}): ResolvedProvider {
  const id: ProviderId = args.providerId ?? "gemini";
  const userKey = args.userKey?.trim();
  if (!userKey) throw new AiKeyRequiredError();

  switch (id) {
    case "gemini": {
      const g = createOpenAICompatible({
        name: "user-gemini",
        baseURL: "https://generativelanguage.googleapis.com/v1beta/openai",
        headers: { Authorization: `Bearer ${userKey}` },
      });
      return { id, model: g(args.modelOverride ?? "gemini-2.5-flash") };
    }
    case "openai": {
      const o = createOpenAICompatible({
        name: "user-openai",
        baseURL: "https://api.openai.com/v1",
        headers: { Authorization: `Bearer ${userKey}` },
      });
      return { id, model: o(args.modelOverride ?? "gpt-4o-mini") };
    }
    case "openrouter": {
      const r = createOpenAICompatible({
        name: "user-openrouter",
        baseURL: "https://openrouter.ai/api/v1",
        headers: { Authorization: `Bearer ${userKey}` },
      });
      return { id, model: r(args.modelOverride ?? "google/gemini-2.5-flash") };
    }
    case "anthropic":
    case "local":
      throw new Error(`Provider "${id}" is not yet supported in this build.`);
  }
}
