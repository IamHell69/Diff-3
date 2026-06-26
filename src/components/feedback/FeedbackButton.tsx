import { useEffect, useState } from "react";
import { MessageCircle, Send, Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { submitFeedback } from "@/lib/feedback.functions";
import { track } from "@/lib/analytics";
import { buildFeedbackMailto, FEEDBACK_EMAIL } from "@/lib/mailto";
import { toast } from "sonner";

const APP_VERSION = "0.9.0";

type Category = "bug" | "feature" | "general" | "other";

function detectOS(): string {
  if (typeof navigator === "undefined") return "unknown";
  const ua = navigator.userAgent;
  if (/Windows/i.test(ua)) return "Windows";
  if (/Mac OS X|Macintosh/i.test(ua)) return "macOS";
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Android/i.test(ua)) return "Android";
  if (/Linux/i.test(ua)) return "Linux";
  return "unknown";
}

interface Props {
  variant?: "floating" | "inline";
}

export function FeedbackButton({ variant = "floating" }: Props) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<Category>("bug");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const submit = useServerFn(submitFeedback);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    function onOpen(e: Event) {
      const detail = (e as CustomEvent<{ category?: Category }>).detail;
      if (detail?.category) setCategory(detail.category);
      setOpen(true);
      track("feedback_opened", { from: "help_menu" });
    }
    window.addEventListener("differential:open-feedback", onOpen);
    return () => window.removeEventListener("differential:open-feedback", onOpen);
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    const payload = {
      category,
      message: message.trim(),
      email: email.trim() || undefined,
      page_path: pathname,
      user_agent: navigator.userAgent.slice(0, 480),
      os: detectOS(),
      screen_size: `${window.innerWidth}x${window.innerHeight}`,
      app_version: APP_VERSION,
    };
    try {
      // Save to DB as source of truth (best-effort)
      await submit({
        data: {
          ...payload,
          metadata: {
            language: navigator.language,
            tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
        },
      }).catch(() => {});
      track("feedback_submitted", { category });
      // Open user's mail client
      window.location.href = buildFeedbackMailto(payload);
      toast.success(`Opening your email app to send to ${FEEDBACK_EMAIL}`);
      setMessage("");
      setEmail("");
      setCategory("bug");
      setOpen(false);
    } catch (err) {
      toast.error("Couldn't send feedback", {
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setSending(false);
    }
  }

  const trigger =
    variant === "floating" ? (
      <Button
        onClick={() => {
          setOpen(true);
          track("feedback_opened", { from: "floating" });
        }}
        size="sm"
        className="fixed bottom-5 right-5 z-40 h-11 gap-2 rounded-full px-4 shadow-xl shadow-sky-500/30"
      >
        <MessageCircle className="h-4 w-4" />
        Feedback
      </Button>
    ) : (
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          setOpen(true);
          track("feedback_opened", { from: "inline" });
        }}
      >
        <MessageCircle className="h-4 w-4" />
        Feedback
      </Button>
    );

  return (
    <>
      {trigger}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-sky-400" />
              Help us improve
            </DialogTitle>
            <DialogDescription>
              We read every report. Bug context is captured automatically.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">
                Type
              </Label>
              <RadioGroup
                value={category}
                onValueChange={(v) => setCategory(v as Category)}
                className="mt-2 grid grid-cols-2 gap-2"
              >
                {[
                  ["bug", "🐛 Bug report"],
                  ["feature", "✨ Feature request"],
                  ["general", "💬 General feedback"],
                  ["other", "📝 Other"],
                ].map(([val, label]) => (
                  <Label
                    key={val}
                    htmlFor={`fb-${val}`}
                    className="flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm hover:border-primary/50 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                  >
                    <RadioGroupItem id={`fb-${val}`} value={val} />
                    {label}
                  </Label>
                ))}
              </RadioGroup>
            </div>

            <div>
              <Label htmlFor="fb-msg" className="text-xs uppercase tracking-wider text-muted-foreground">
                What's on your mind?
              </Label>
              <Textarea
                id="fb-msg"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe what happened, what you expected, or what you'd like to see…"
                rows={5}
                maxLength={4000}
                required
                className="mt-2"
              />
              <div className="mt-1 text-right text-[10px] text-muted-foreground">
                {message.length}/4000
              </div>
            </div>

            <div>
              <Label htmlFor="fb-email" className="text-xs uppercase tracking-wider text-muted-foreground">
                Email (optional — for follow-up)
              </Label>
              <Input
                id="fb-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                maxLength={255}
                className="mt-2"
              />
            </div>

            <div className="rounded-md border border-dashed border-border bg-muted/30 p-2 text-[10px] text-muted-foreground">
              Sending opens your email app addressed to <strong>{FEEDBACK_EMAIL}</strong>. Browser, OS, screen size, page, and app version auto-attach.
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={sending || !message.trim()}>
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send feedback
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
