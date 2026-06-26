// History tab — left rail of 6 category buttons + transcript pane + custom-question input.

import { useState, useMemo, useEffect } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Loader2, Send, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HISTORY_CATEGORIES } from "@/lib/exam-catalog";
import type { ModeKey } from "@/lib/cases";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { userKeyHeaders } from "@/lib/user-gemini";
import { useAiEnabled } from "@/lib/ai-availability";
import { AiLockedCard } from "@/components/differential/AiLockedCard";
import { supabase } from "@/integrations/supabase/client";


interface Props {
  mode: ModeKey;
  caseSlug: string;
  onAsk: (category: string | null, q: string, a: string) => void;
  disabled?: boolean;
}

export function HistoryPanel({ mode, caseSlug, onAsk, disabled }: Props) {
  const aiEnabled = useAiEnabled();
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => { supabase.auth.getUser().then((r) => setUserId(r.data.user?.id ?? null)); }, []);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/case-interview",
        body: { caseSlug, mode, userId },
        headers: () => userKeyHeaders(),
      }),
    [caseSlug, mode, userId],
  );
  const { messages, sendMessage, status } = useChat({
    id: `history-${mode}-${caseSlug}`,
    transport,
    onError: (e) => toast.error(e.message),
    onFinish: ({ message }) => {
      const text = message.parts
        .filter((p) => p.type === "text")
        .map((p) => ("text" in p ? p.text : ""))
        .join("");
      const lastUser = [...messages].reverse().find((m) => m.role === "user");
      const userText = lastUser?.parts
        .filter((p) => p.type === "text")
        .map((p) => ("text" in p ? p.text : ""))
        .join("") ?? pendingQuestionRef.current ?? "";
      const cat = pendingCategoryRef.current;
      onAsk(cat, userText, text);
      pendingCategoryRef.current = null;
      pendingQuestionRef.current = null;
    },
  });

  const [input, setInput] = useState("");
  const isLoading = status === "submitted" || status === "streaming";
  // Track which category triggered the next question (for the log).
  const pendingCategoryRef = useMemoRef<string | null>(null);
  const pendingQuestionRef = useMemoRef<string | null>(null);

  const ask = async (category: string | null, question: string) => {
    if (isLoading || disabled) return;
    pendingCategoryRef.current = category;
    pendingQuestionRef.current = question;
    await sendMessage({ text: question });
  };

  const onCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setInput("");
    await ask(null, q);
  };

  if (!aiEnabled) {
    return (
      <AiLockedCard
        feature="Patient interview"
        detail="The patient won't speak until you add your Gemini key. Bedside exam, investigations, and the differential board still work."
      />
    );
  }

  return (
    <div className="grid gap-3 md:grid-cols-[200px_1fr]">

      <aside className="space-y-1.5">
        <div className="px-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          History Categories
        </div>
        {HISTORY_CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            disabled={disabled || isLoading}
            onClick={() => ask(c.label, c.prompt)}
            className="w-full rounded-lg border border-border bg-card/50 px-3 py-2 text-left text-xs font-medium transition hover:border-primary/40 hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <div className="flex items-center gap-1.5 text-primary">
              <MessageCircle className="h-3 w-3" />
              {c.label}
            </div>
            <div className="mt-1 line-clamp-2 text-[10px] leading-snug text-muted-foreground">
              Costs 1 min · auto-asks the patient
            </div>
          </button>
        ))}
      </aside>

      <div className="flex h-[24rem] flex-col rounded-xl border border-border bg-background/40">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            History Logs
          </div>
          <div className="text-[10px] text-muted-foreground">{messages.length} entries</div>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-3">
          {messages.length === 0 && (
            <div className="grid h-full place-items-center text-center text-xs text-muted-foreground">
              No history logs recorded. Ask a question to commence evaluation.
            </div>
          )}
          {messages.map((m) => {
            const text = m.parts
              .filter((p) => p.type === "text")
              .map((p) => ("text" in p ? p.text : ""))
              .join("");
            const isUser = m.role === "user";
            return (
              <div key={m.id} className={cn("flex", isUser ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-snug",
                    isUser
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card",
                  )}
                >
                  <div className="mb-0.5 text-[9px] font-semibold uppercase tracking-widest opacity-70">
                    {isUser ? "You (Doctor)" : "Patient"}
                  </div>
                  {text || <span className="opacity-50">…</span>}
                </div>
              </div>
            );
          })}
          {isLoading && (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
                <Loader2 className="inline h-3 w-3 animate-spin" /> Patient thinking…
              </div>
            </div>
          )}
        </div>
        <form onSubmit={onCustom} className="flex gap-2 border-t border-border p-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading || disabled}
            placeholder="Ask a custom question…"
            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <Button type="submit" size="sm" disabled={isLoading || !input.trim() || disabled}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}

// Tiny helper: useMemo-style ref that survives re-renders.
function useMemoRef<T>(initial: T): { current: T } {
  return useMemo(() => ({ current: initial }), []);
}
