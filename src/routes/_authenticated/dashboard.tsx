// Central Hub — visually distinct from the secondary department picker.
// Full-bleed gradient cinema hero + asymmetric bento, big imagery and rank readout.

import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Stethoscope, Sparkles, Users2, Layers3, Lock, KeyRound, ArrowRight,
  Activity, Trophy, Flame,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useProfile } from "@/hooks/useProfile";
import { useAiEnabled } from "@/lib/ai-availability";
import { RankBadge } from "@/components/differential/RankBadge";
import { XPBar } from "@/components/differential/XPBar";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import logoAsset from "@/assets/differential-logo.png.asset.json";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Central Hub — Differential" },
      { name: "description", content: "Pick your mode: handcrafted cases, AI patients, multiplayer, or extras." },
    ],
  }),
  component: HubPage,
});

interface HubCard {
  key: string;
  title: string;
  tagline: string;
  description: string;
  to: string;
  icon: typeof Stethoscope;
  hero: string;          // gradient classes for the giant card background
  badge?: string;
  comingSoon?: boolean;
  requiresAi?: boolean;
  size: "lg" | "md";
}

const CARDS: HubCard[] = [
  {
    key: "clinical",
    title: "Clinical Cases",
    tagline: "Hand-built single-patient scenarios.",
    description:
      "Ward, ED, Night, Endless. Curated cases, real consultant feedback, every system covered.",
    to: "/clinical",
    icon: Stethoscope,
    hero: "from-emerald-500 via-emerald-600 to-teal-700",
    badge: "Solo",
    size: "lg",
  },
  {
    key: "live",
    title: "Live Patients",
    tagline: "AI-boosted clinical encounters.",
    description:
      "AI Simulator, AI Tutor, and your adaptive MBBS curriculum.",
    to: "/live",
    icon: Sparkles,
    hero: "from-sky-500 via-indigo-500 to-violet-600",
    badge: "AI",
    requiresAi: true,
    size: "lg",
  },
  {
    key: "multiplayer",
    title: "Multiplayer",
    tagline: "Team resus and case-offs.",
    description: "Shared resus rooms · OSCE stations · head-to-head differentials.",
    to: "/dashboard",
    icon: Users2,
    hero: "from-amber-500 via-orange-500 to-rose-600",
    badge: "Coming soon",
    comingSoon: true,
    size: "md",
  },
  {
    key: "extras",
    title: "Extras",
    tagline: "Tools, training, references.",
    description: "OSCE timer · breaking-bad-news · clinical calculators · CME tracker.",
    to: "/dashboard",
    icon: Layers3,
    hero: "from-slate-500 via-slate-600 to-slate-800",
    badge: "Coming soon",
    comingSoon: true,
    size: "md",
  },
];

function HubPage() {
  const { data: profile, isLoading } = useProfile();
  const aiEnabled = useAiEnabled();

  return (
    <div className="relative min-h-[calc(100vh-3.5rem)]">
      {/* Cinema hero band */}
      <div className="absolute inset-x-0 top-0 -z-10 h-[26rem] overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-sky-600/20 via-violet-600/10 to-rose-500/10" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.15),transparent_60%)]" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-background" />
      </div>

      <div data-tour="hub-hero" className="mx-auto max-w-7xl px-4 pb-8 pt-10 sm:pt-14">
        {/* Hero block: logo + name + welcome + rank */}
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <img
              src={logoAsset.url}
              alt="Differential"
              className="h-20 w-20 rounded-2xl object-contain shadow-lg shadow-sky-500/20 ring-1 ring-border"
            />
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-[0.3em] text-sky-400">Central Hub</div>
              <h1 className="mt-1 text-4xl font-semibold tracking-tight md:text-5xl">
                {isLoading ? "Welcome back…" : <>Welcome back, <span className="text-sky-300">Dr.&nbsp;{profile?.display_name || "Doctor"}</span></>}
              </h1>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                Pick your mode. Real patients are waiting on every floor.
              </p>
            </div>
          </div>

          {profile && (
            <div className="rounded-2xl border border-border bg-card/70 px-5 py-3 backdrop-blur">
              <div className="flex items-center gap-3">
                <RankBadge rank={profile.rank} size="sm" />
                <div className="min-w-[10rem]"><XPBar rank={profile.rank} xp={profile.xp} /></div>
              </div>
              <div className="mt-2 flex items-center gap-4 text-[10px] uppercase tracking-widest text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Trophy className="h-3 w-3" /> {profile.xp} XP</span>
                <span className="inline-flex items-center gap-1"><Flame className="h-3 w-3" /> Year {profile.year_of_study ?? "—"}</span>
                <span className="inline-flex items-center gap-1"><Activity className="h-3 w-3" /> Live</span>
              </div>
            </div>
          )}
        </div>

        {!aiEnabled && (
          <div data-tour="hub-byok" className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-sky-500/40 bg-sky-500/5 p-4 backdrop-blur">
            <div className="flex items-start gap-3">
              <KeyRound className="mt-0.5 h-5 w-5 text-sky-400" />
              <div>
                <div className="text-sm font-semibold">Live Patients needs your API key</div>
                <div className="text-xs text-muted-foreground">
                  Add a free Google Gemini key to unlock the AI Simulator, Tutor, and adaptive curriculum.
                </div>
              </div>
            </div>
            <Button asChild size="sm">
              <Link to="/settings" hash="ai-provider">Add key</Link>
            </Button>
          </div>
        )}

        {/* Asymmetric bento: 2 hero cards on top row, 2 small below */}
        <section data-tour="hub-cards" className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {CARDS.map((c) => {
            const locked = c.requiresAi && !aiEnabled;
            const disabled = c.comingSoon;
            const Icon = c.icon;
            const spanClass = c.size === "lg" ? "md:col-span-1 lg:col-span-2" : "md:col-span-1 lg:col-span-1";

            const inner = (
              <div
                className={cn(
                  "group relative h-full overflow-hidden rounded-3xl border border-border transition-all duration-300",
                  disabled
                    ? "cursor-not-allowed opacity-70"
                    : "hover:-translate-y-1 hover:border-primary/50 hover:shadow-2xl hover:shadow-primary/10",
                )}
                style={{ minHeight: c.size === "lg" ? "18rem" : "14rem" }}
              >
                {/* Painted hero background */}
                <div className={cn("absolute inset-0 bg-gradient-to-br opacity-90", c.hero)} />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_55%)]" />
                <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
                {/* Watermark icon */}
                <Icon className={cn(
                  "absolute -right-6 -bottom-6 text-white/10",
                  c.size === "lg" ? "h-56 w-56" : "h-40 w-40",
                )} />

                <div className="relative flex h-full flex-col justify-between p-6 text-white">
                  <div className="flex items-start justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                      {disabled || locked ? <Lock className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                    </div>
                    {c.badge && (
                      <Badge variant="outline" className="border-white/30 bg-white/10 text-[10px] uppercase tracking-wider text-white backdrop-blur">
                        {c.badge}
                      </Badge>
                    )}
                  </div>

                  <div>
                    <div className={cn("font-semibold tracking-tight", c.size === "lg" ? "text-3xl" : "text-2xl")}>
                      {c.title}
                    </div>
                    <p className="mt-1 text-sm text-white/80">{c.tagline}</p>
                    <p className="mt-3 max-w-md text-xs text-white/70">{c.description}</p>
                    {locked && !disabled && (
                      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-widest backdrop-blur">
                        <Lock className="h-3 w-3" /> BYOK Locked
                      </div>
                    )}
                    {!disabled && (
                      <div className="mt-4 inline-flex items-center gap-1 text-sm font-semibold uppercase tracking-wider">
                        Enter <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );

            if (disabled) return <div key={c.key} className={spanClass}>{inner}</div>;
            return (
              <Link key={c.key} to={c.to} className={cn("block focus:outline-none", spanClass)}>
                {inner}
              </Link>
            );
          })}
        </section>
      </div>
    </div>
  );
}
