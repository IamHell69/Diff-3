import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const FeedbackSchema = z.object({
  category: z.enum(["bug", "feature", "general", "other"]),
  message: z.string().trim().min(1).max(4000),
  email: z.string().trim().email().max(255).optional().or(z.literal("")).transform((v) => (v ? v : undefined)),
  page_path: z.string().max(500).optional(),
  user_agent: z.string().max(500).optional(),
  os: z.string().max(120).optional(),
  screen_size: z.string().max(40).optional(),
  app_version: z.string().max(60).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const submitFeedback = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => FeedbackSchema.parse(data))
  .handler(async ({ data }) => {
    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { error } = await supabase.from("feedback").insert({
      category: data.category,
      message: data.message,
      email: data.email ?? null,
      page_path: data.page_path ?? null,
      user_agent: data.user_agent ?? null,
      os: data.os ?? null,
      screen_size: data.screen_size ?? null,
      app_version: data.app_version ?? null,
      metadata: data.metadata ?? {},
    });
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

const EventSchema = z.object({
  event_name: z.string().trim().min(1).max(80),
  page_path: z.string().max(500).optional(),
  session_id: z.string().max(80).optional(),
  duration_ms: z.number().int().nonnegative().max(86_400_000).optional(),
  properties: z.record(z.string(), z.unknown()).optional(),
});

export const trackEvent = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => EventSchema.parse(data))
  .handler(async ({ data }) => {
    const { createClient } = await import("@supabase/supabase-js");
    const supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_PUBLISHABLE_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    await supabase.from("analytics_events").insert({
      event_name: data.event_name,
      page_path: data.page_path ?? null,
      session_id: data.session_id ?? null,
      duration_ms: data.duration_ms ?? null,
      properties: data.properties ?? {},
    });
    return { ok: true as const };
  });
