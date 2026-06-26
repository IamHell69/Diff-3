// One-shot guided tour shown to a player on their first visit to /dashboard.
// Stores tutorial_seen_at on the profile so it never reappears.
// Total length: ~60s if read at speed; user can advance instantly.

import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles, ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProfile } from "@/hooks/useProfile";
import { markTutorialSeen } from "@/lib/learner.functions";
import { cn } from "@/lib/utils";

interface Step {
  title: string;
  body: string;
  cta?: string;
}

const STEPS: Step[] = [
  {
    title: "Welcome to Differential",
    body: "You're stepping into a teaching hospital. Pick your mode, walk into a room, take a real patient through diagnosis and management — then get debriefed.",
  },
  {
    title: "Clinical Cases — hand-built scenarios",
    body: "Ward, ED, Night and Endless shifts. Curated cases with seeded patient dialogue and a full bedside workstation. Best place to start.",
  },
  {
    title: "Live Patients — AI-powered rooms",
    body: "AI Clinical Simulator gives you a hidden patient and a free-text interview. AI Tutor reads your attempts and finds your weak spots. Adaptive Curriculum sizes a 5-year MBBS plan to your year.",
  },
  {
    title: "Bring your own AI key",
    body: "Live Patients needs a free Google Gemini API key (under 1 min to grab). It's stored only on your device. Settings → AI provider.",
  },
  {
    title: "Rank up by playing",
    body: "Every correct diagnosis earns XP. Climb from Medical Student → Intern → Resident → Consultant. Bookmark cases, track competencies, and shape your own residency. Have fun.",
    cta: "Start playing",
  },
];

export function OnboardingTour() {
  const { data: profile, isLoading } = useProfile();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const markFn = useServerFn(markTutorialSeen);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (isLoading || !profile) return;
    if (profile.tutorial_seen_at) return;
    // Defer so it doesn't fight first paint.
    const t = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(t);
  }, [profile, isLoading]);

  const markMut = useMutation({
    mutationFn: () => markFn({}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile"] }),
  });

  const close = () => {
    setOpen(false);
    markMut.mutate();
  };

  const next = () => {
    if (step < STEPS.length - 1) {
      setStep((s) => s + 1);
    } else {
      close();
      navigate({ to: "/clinical" });
    }
  };

  if (!open) return null;
  const s = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-background/85 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-sky-500/10">
        {/* Header strip */}
        <div className="relative h-1.5 bg-muted">
          <div
            className="h-full bg-gradient-to-r from-sky-500 to-violet-500 transition-all"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        <div className="relative p-6">
          <button
            type="button"
            onClick={close}
            className="absolute right-4 top-4 text-muted-foreground hover:text-foreground"
            aria-label="Skip tutorial"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.25em] text-sky-400">
            <Sparkles className="h-3.5 w-3.5" /> Quick tour · {step + 1} / {STEPS.length}
          </div>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">{s.title}</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.body}</p>

          {/* Dots */}
          <div className="mt-5 flex items-center gap-1.5">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === step ? "w-6 bg-primary" : "w-2 bg-muted-foreground/30",
                )}
              />
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={close}>
              Skip tour
            </Button>
            <Button size="sm" onClick={next}>
              {s.cta ?? (isLast ? "Done" : "Next")}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
