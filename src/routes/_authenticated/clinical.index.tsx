// /clinical — the original Central Hospital Hub (handcrafted cases).
// Moved verbatim from /dashboard so existing flows are untouched.

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { DEPARTMENTS, isModeUnlocked } from "@/lib/differential";
import { DepartmentCard } from "@/components/differential/DepartmentCard";
import { RankBadge } from "@/components/differential/RankBadge";
import { XPBar } from "@/components/differential/XPBar";
import { CompetencyIndex } from "@/components/differential/CompetencyIndex";
import { ShiftAuditLog } from "@/components/differential/ShiftAuditLog";
import { MedalsPanel } from "@/components/differential/MedalsPanel";
import { StruggledCases } from "@/components/differential/StruggledCases";
import { useProfile } from "@/hooks/useProfile";
import { getMyAttempts, getMyStats } from "@/lib/cases.functions";
import { useAiEnabled } from "@/lib/ai-availability";
import { AiLockedCard } from "@/components/differential/AiLockedCard";

export const Route = createFileRoute("/_authenticated/clinical/")({
  head: () => ({
    meta: [
      { title: "Clinical Cases — Differential" },
      { name: "description", content: "Hand-built single-patient scenarios across Ward, ED, Night and Endless." },
    ],
  }),
  component: ClinicalHub,
});

function ClinicalHub() {
  const { data: profile, isLoading } = useProfile();
  const aiEnabled = useAiEnabled();
  const attemptsFn = useServerFn(getMyAttempts);
  const statsFn = useServerFn(getMyStats);

  const { data: attempts } = useQuery({ queryKey: ["my-attempts"], queryFn: () => attemptsFn() });
  const { data: stats } = useQuery({ queryKey: ["my-stats"], queryFn: () => statsFn() });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 text-muted-foreground">
        <Link to="/dashboard"><ArrowLeft className="h-4 w-4" /> Hub</Link>
      </Button>
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Clinical Cases</h1>
        {isLoading ? (
          <Skeleton className="mt-1 h-4 w-72" />
        ) : (
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Good shift, Dr.{" "}
            <span className="text-foreground">{profile?.display_name || "Doctor"}</span>.
            Manage your shift board and review clinical credentials.
          </p>
        )}
      </header>

      {!aiEnabled && (
        <div className="mb-6">
          <AiLockedCard
            feature="AI tutoring"
            detail="Patient interviews, consultant debriefs, teaching cards, and end-of-shift reports are locked until you add a free Google Gemini API key. Bedside exam, investigations, and the differential board work without it."
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section>
            <div className="mb-3 flex items-end justify-between">
              <h2 className="text-lg font-semibold tracking-tight">Select Shift Department</h2>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                {DEPARTMENTS.length} active wards
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {DEPARTMENTS.map((dept) => (
                <DepartmentCard
                  key={dept.mode}
                  department={dept}
                  unlocked={profile ? isModeUnlocked(profile.unlocked_modes, dept.mode) : false}
                />
              ))}
            </div>
          </section>
          <Link
            to="/clinical/procedures"
            className="group block rounded-2xl border border-border bg-gradient-to-br from-card to-card/60 p-5 transition hover:border-primary/60"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-primary">New · DOPS</div>
                <h3 className="mt-1 text-lg font-semibold tracking-tight group-hover:text-primary">
                  Procedure Simulator
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Step-by-step LP, chest drain, ABG, IV cannula, catheter, suturing — scored, no AI key needed.
                </p>
              </div>
              <span className="text-xs text-muted-foreground">→</span>
            </div>
          </Link>
          <StruggledCases />
          <CompetencyIndex byKey={stats?.by_specialty} />
        </div>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-base font-semibold">{profile?.display_name || "Doctor"}</div>
                <div className="mt-1">{profile && <RankBadge rank={profile.rank} size="sm" />}</div>
                {profile?.is_guest && (
                  <div className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                    Guest Registry
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-widest text-emerald-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> On Duty
              </div>
            </div>
            <div className="mt-4 border-t border-border pt-4">
              <div className="mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                Clinical XP Progress
              </div>
              {profile ? <XPBar rank={profile.rank} xp={profile.xp} /> : <Skeleton className="h-6 w-full" />}
            </div>
          </section>
          <ShiftAuditLog attempts={attempts ?? []} />
          <MedalsPanel
            medals={[
              { key: "first_save", title: "First Patient Saved", description: "Successfully diagnosed and treated your first clinical case.", unlocked: (stats?.cases_correct ?? 0) >= 1 },
              { key: "perfect_shift", title: "Perfect Shift", description: "Complete a full shift with zero misdiagnoses.", unlocked: false },
              { key: "diagnostic_master", title: "Diagnostic Master", description: "Diagnose a critical case using minimal investigations.", unlocked: false },
              { key: "emergency_expert", title: "Emergency Expert", description: "Intervened successfully during an acute cardiac arrest.", unlocked: false },
            ]}
          />
        </aside>
      </div>
    </div>
  );
}
