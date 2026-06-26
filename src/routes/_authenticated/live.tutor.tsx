// /live/tutor — personal consultant chat that reads the user's weak areas.

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Brain, Loader2, Send, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAiEnabled } from "@/lib/ai-availability";
import { AiLockedCard } from "@/components/differential/AiLockedCard";
import { userKeyHeaders } from "@/lib/user-gemini";
import { getMyWeakAreas } from "@/lib/learner.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/live/tutor")({
  head: () => ({ meta: [{ title: "AI Tutor — Differential" }] }),
  validateSearch: (s: Record<string, unknown>) => ({
    topic: typeof s.topic === "string" ? s.topic : undefined,
    prompt: typeof s.prompt === "string" ? s.prompt : undefined,
  }),
  component: TutorPage,
});

function TutorPage() {
  const aiEnabled = useAiEnabled();
  const weakFn = useServerFn(getMyWeakAreas);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then((r) => setUserId(r.data.user?.id ?? null));
  }, []);

  const { data: weak } = useQuery({
    queryKey: ["weak-areas"],
    queryFn: () => weakFn({}),
    enabled: aiEnabled,
  });

  const transport = useMemo(
    () => new DefaultChatTransport({
      api: "/api/ai-tutor",
      body: { userId },
      headers: () => userKeyHeaders(),
    }),
    [userId],
  );
  const { messages, sendMessage, status } = useChat({
    transport,
    onError: (e) => toast.error(e.message),
  });
  const [input, setInput] = useState("");
  const isLoading = status === "submitted" || status === "streaming";

  const search = Route.useSearch();
  const autoSentRef = useRef(false);
  useEffect(() => {
    if (!aiEnabled || !userId || autoSentRef.current) return;
    const seed = search.prompt ?? (search.topic ? `Teach me the key concepts of ${search.topic}. Start with the most commonly tested points and finish with a 3-question self-check.` : null);
    if (!seed) return;
    autoSentRef.current = true;
    sendMessage({ text: seed });
  }, [aiEnabled, userId, search.prompt, search.topic, sendMessage]);

  const onSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setInput("");
    await sendMessage({ text: q });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 text-muted-foreground">
        <Link to="/live"><ArrowLeft className="h-4 w-4" /> Live Patients</Link>
      </Button>
      <header className="mb-6">
        <div className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-amber-400" />
          <h1 className="text-3xl font-semibold tracking-tight">AI Tutor</h1>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Your personal consultant. I read your case attempts, find your weakest specialties, and walk you through the gaps.
        </p>
      </header>

      {!aiEnabled ? (
        <AiLockedCard feature="AI Tutor" />
      ) : (
        <div className="grid gap-5 md:grid-cols-[1fr_18rem]">
          <Card className="order-2 md:order-1">
            <CardContent className="flex h-[34rem] flex-col p-0">
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.length === 0 && (
                  <div className="grid h-full place-items-center text-center text-xs text-muted-foreground">
                    Ask anything. E.g. "Why did I miss the PE last week?" or "Walk me through DKA management."
                  </div>
                )}
                {messages.map((m) => {
                  const text = m.parts.filter((p) => p.type === "text")
                    .map((p) => ("text" in p ? p.text : "")).join("");
                  const isUser = m.role === "user";
                  return (
                    <div key={m.id} className={cn("flex", isUser ? "justify-end" : "justify-start")}>
                      <div className={cn(
                        "max-w-[88%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm leading-snug",
                        isUser ? "bg-primary text-primary-foreground" : "border border-border bg-card",
                      )}>
                        <div className="mb-0.5 text-[9px] font-semibold uppercase tracking-widest opacity-70">
                          {isUser ? "You" : "Tutor"}
                        </div>
                        {text || <span className="opacity-50">…</span>}
                      </div>
                    </div>
                  );
                })}
                {isLoading && (
                  <div className="rounded-2xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
                    <Loader2 className="inline h-3 w-3 animate-spin" /> Thinking…
                  </div>
                )}
              </div>
              <form onSubmit={onSend} className="flex gap-2 border-t border-border p-2">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={isLoading}
                  placeholder="Ask your tutor anything…"
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
                <Button type="submit" size="sm" disabled={isLoading || !input.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="order-1 md:order-2">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <TrendingDown className="h-4 w-4 text-rose-400" /> Your weak areas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {!weak && <div className="text-xs text-muted-foreground">Loading attempts…</div>}
              {weak && weak.totalAttempts === 0 && (
                <div className="text-xs text-muted-foreground">No completed cases yet. Run a few from the Clinical Cases hub and your weak areas will appear here.</div>
              )}
              {weak?.weakest.map((w) => (
                <div key={w.specialty} className="rounded-lg border border-border bg-background/40 p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium capitalize">{w.specialty.replace(/_/g, " ")}</span>
                    <Badge variant={w.accuracy < 60 ? "destructive" : "outline"} className="text-[10px]">{w.accuracy}%</Badge>
                  </div>
                  <div className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                    {w.correct}/{w.attempts} correct
                  </div>
                </div>
              ))}
              {weak && weak.perSpecialty.length > 3 && (
                <div className="pt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                  Tutor sees all {weak.perSpecialty.length} specialties below.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
