// /live/curriculum — Indian MBBS 5-year adaptive plan.
// User picks their year (1-5), we show the subjects + objectives, and
// per-subject progress is derived from completed case_attempts by specialty.

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  ArrowLeft, Calendar, GraduationCap, Loader2, BookOpen, CheckCircle2,
  Stethoscope, MessageSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useProfile } from "@/hooks/useProfile";
import { MBBS_CURRICULUM, yearByNumber, type CurriculumYear } from "@/lib/curriculum";
import { setYearOfStudy, getMyWeakAreas } from "@/lib/learner.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/live/curriculum")({
  head: () => ({ meta: [{ title: "Adaptive Curriculum — Differential" }] }),
  component: CurriculumPage,
});

// Specialties currently supported by the AI Sim disease pool.
const AI_SIM_POOL = new Set(["cardiology", "respiratory", "endocrine", "general_surgery", "neurology"]);
function aiSimSpecialty(keys: string[]): string | null {
  return keys.find((k) => AI_SIM_POOL.has(k.toLowerCase())) ?? null;
}

function CurriculumPage() {
  const { data: profile, refetch } = useProfile();
  const weakFn = useServerFn(getMyWeakAreas);
  const setYearFn = useServerFn(setYearOfStudy);
  const [saving, setSaving] = useState(false);

  const { data: weak } = useQuery({
    queryKey: ["weak-areas-curriculum"],
    queryFn: () => weakFn({}),
  });

  const currentYear: CurriculumYear = yearByNumber(profile?.year_of_study);

  const onPickYear = async (n: number) => {
    setSaving(true);
    try {
      await setYearFn({ data: { year: n } });
      await refetch();
      toast.success(`Year ${n} saved.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save year.");
    } finally {
      setSaving(false);
    }
  };

  // Map specialty → attempts/accuracy.
  const specStats = new Map<string, { attempts: number; accuracy: number }>();
  for (const s of weak?.perSpecialty ?? []) {
    specStats.set(s.specialty.toLowerCase(), { attempts: s.attempts, accuracy: s.accuracy });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 text-muted-foreground">
        <Link to="/live"><ArrowLeft className="h-4 w-4" /> Live Patients</Link>
      </Button>
      <header className="mb-6">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-rose-400" />
          <h1 className="text-3xl font-semibold tracking-tight">Adaptive Curriculum</h1>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Indian MBBS, year by year (NMC/CBME). Pick your current year and we'll size your subjects, objectives, and progress to it.
        </p>
      </header>

      {/* Year picker */}
      <Card className="mb-6">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <GraduationCap className="h-4 w-4 text-primary" /> Pick your year of study
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {MBBS_CURRICULUM.map((y) => {
            const active = profile?.year_of_study === y.year;
            return (
              <button
                key={y.year}
                type="button"
                disabled={saving}
                onClick={() => onPickYear(y.year)}
                className={cn(
                  "rounded-xl border p-3 text-left transition",
                  active
                    ? "border-primary bg-primary/10 ring-1 ring-primary"
                    : "border-border bg-card/40 hover:border-primary/40",
                )}
              >
                <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{y.phase}</div>
                <div className="mt-1 text-base font-semibold">Year {y.year}</div>
                <div className="mt-0.5 text-[11px] text-muted-foreground line-clamp-2">{y.blurb}</div>
                {saving && active && <Loader2 className="mt-1 h-3 w-3 animate-spin" />}
              </button>
            );
          })}
        </CardContent>
      </Card>

      {/* Current year breakdown */}
      <section className="space-y-4">
        <div className="flex items-baseline gap-3">
          <h2 className="text-xl font-semibold">{currentYear.label}</h2>
          <span className="text-xs text-muted-foreground">{currentYear.subjects.length} subjects</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {currentYear.subjects.map((s) => {
            const merged = s.specialtyKeys
              .map((k) => specStats.get(k.toLowerCase()))
              .filter(Boolean) as { attempts: number; accuracy: number }[];
            const attempts = merged.reduce((n, x) => n + x.attempts, 0);
            const avgAcc = merged.length
              ? Math.round(merged.reduce((n, x) => n + x.accuracy, 0) / merged.length)
              : 0;
            const tone =
              attempts === 0 ? "border-border" :
              avgAcc < 60 ? "border-rose-500/50" :
              avgAcc < 80 ? "border-amber-500/50" :
              "border-emerald-500/50";

            return (
              <Card key={s.name} className={cn("border-l-4", tone)}>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center justify-between text-base">
                    <span className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-primary" />
                      {s.name}
                    </span>
                    {attempts > 0 ? (
                      <Badge variant="outline" className="text-[10px]">{avgAcc}% · {attempts} attempts</Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] opacity-60">No attempts yet</Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <ul className="space-y-1.5">
                    {s.objectives.map((o) => (
                      <li key={o} className="flex items-start gap-2 text-sm">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500/60" />
                        <Link
                          to="/live/tutor"
                          search={{ topic: `${s.name} — ${o}` }}
                          className="text-muted-foreground hover:text-foreground hover:underline underline-offset-2"
                          title="Ask the AI Tutor about this objective"
                        >
                          {o}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2 border-t border-border/60 pt-3">
                    {aiSimSpecialty(s.specialtyKeys) && (
                      <Button asChild size="sm" variant="secondary" className="h-7 gap-1.5 text-xs">
                        <Link
                          to="/ai-sim/new"
                          search={{ specialty: aiSimSpecialty(s.specialtyKeys)! }}
                        >
                          <Stethoscope className="h-3.5 w-3.5" /> Practice patient
                        </Link>
                      </Button>
                    )}
                    <Button asChild size="sm" variant="outline" className="h-7 gap-1.5 text-xs">
                      <Link to="/live/tutor" search={{ topic: s.name }}>
                        <MessageSquare className="h-3.5 w-3.5" /> Lesson with Tutor
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
