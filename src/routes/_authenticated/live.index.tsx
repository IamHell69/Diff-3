// /live — landing page for AI-powered modes.

import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft, Sparkles, Brain, Calendar, ChevronRight, Lock,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAiEnabled } from "@/lib/ai-availability";
import { AiLockedCard } from "@/components/differential/AiLockedCard";
import { useConductStatus } from "@/lib/use-conduct";
import { BannedBanner } from "@/components/differential/BannedBanner";

export const Route = createFileRoute("/_authenticated/live/")({
  head: () => ({
    meta: [
      { title: "Live Patients — Differential" },
      { name: "description", content: "AI-powered clinical encounters, tutor, and adaptive curriculum." },
    ],
  }),
  component: LivePage,
});

interface LiveCard {
  key: string;
  title: string;
  tagline: string;
  description: string;
  to: string;
  icon: typeof Sparkles;
  accent: string;
  badge?: string;
}

const CARDS: LiveCard[] = [
  {
    key: "ai-sim",
    title: "AI Clinical Simulator",
    tagline: "A real patient, not a quiz.",
    description:
      "Walk into a room with a hidden patient. Interview them in plain English, run a fixed examination and investigation menu, then submit a diagnosis and get debriefed by an AI attending.",
    to: "/ai-sim/new",
    icon: Sparkles,
    accent: "from-sky-500/80 to-violet-500/30",
    badge: "Flagship",
  },
  {
    key: "tutor",
    title: "AI Tutor",
    tagline: "Ask the consultant.",
    description:
      "Personal tutor that reads your last attempts, spots the specialties you struggle with, and walks you through the gaps. Free-form chat between cases.",
    to: "/live/tutor",
    icon: Brain,
    accent: "from-amber-500/80 to-orange-500/30",
  },
  {
    key: "adaptive",
    title: "Adaptive Curriculum",
    tagline: "Your MBBS, year by year.",
    description:
      "Pick your year of study (1–5). Subjects, learning objectives, and recommended cases sized to where you actually are. Progress tracked against your attempts.",
    to: "/live/curriculum",
    icon: Calendar,
    accent: "from-rose-500/80 to-pink-500/30",
  },
];

function LivePage() {
  const aiEnabled = useAiEnabled();
  const conduct = useConductStatus();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 text-muted-foreground">
        <Link to="/dashboard"><ArrowLeft className="h-4 w-4" /> Hub</Link>
      </Button>
      <header className="mb-8">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-sky-400" />
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Live Patients</h1>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          AI-powered encounters that feel like a real shift. Your provider key is used for every request; nothing is billed to Differential.
        </p>
      </header>

      {conduct.status === "banned" && (
        <div className="mb-6"><BannedBanner banExpiresAt={conduct.banExpiresAt} /></div>
      )}

      {!aiEnabled && conduct.status !== "banned" && (
        <div className="mb-6">
          <AiLockedCard
            feature="Live Patients"
            detail="Every tool in this wing is BYOK. Add a free Google Gemini key in Settings → AI provider to unlock it."
          />
        </div>
      )}

      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((c) => {
          const Icon = c.icon;
          const locked = !aiEnabled;
          const inner = (
            <Card className={"group relative h-full overflow-hidden transition-all duration-300 " +
              (locked
                ? "opacity-60"
                : "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5")}>
              <div className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${c.accent}`} />
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    {locked ? <Lock className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                  </div>
                  {c.badge && (
                    <Badge variant="outline" className="text-[10px] uppercase tracking-wider">{c.badge}</Badge>
                  )}
                </div>
                <CardTitle className="mt-3 text-lg">{c.title}</CardTitle>
                <CardDescription className="font-medium text-foreground/70">{c.tagline}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <p className="text-sm text-muted-foreground">{c.description}</p>
                <div className="mt-auto flex items-center justify-between pt-2 text-xs">
                  <span className="uppercase tracking-widest text-muted-foreground">
                    {locked ? "Locked" : "Open"}
                  </span>
                  {!locked && (
                    <ChevronRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
                  )}
                </div>
              </CardContent>
            </Card>
          );
          if (locked) return <div key={c.key}>{inner}</div>;
          return (
            <Link key={c.key} to={c.to} className="block focus:outline-none">{inner}</Link>
          );
        })}
      </section>
    </div>
  );
}
