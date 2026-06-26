// End-of-shift consultant report. Aggregates patient outcomes, triage
// prioritisation, door-to-decision, and pulls a Gemini paragraph from
// /api/shift-report. Replaces the inline "Shift sign-out" card.

import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Heart,
  Loader2,
  Skull,
  TimerReset,
  UserMinus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { triageDot, triageLabel, triageRank, type TriageCategory } from "@/lib/triage";
import { userKeyHeaders } from "@/lib/user-gemini";
import { useAiEnabled } from "@/lib/ai-availability";
import { AiLockedCard } from "@/components/differential/AiLockedCard";
import { cn } from "@/lib/utils";


export interface ShiftReportPatient {
  caseSlug: string;
  name: string;
  age: number;
  sex: "M" | "F" | "X";
  chiefComplaint: string;
  triage: TriageCategory;
  status: "waiting" | "in_treatment" | "dispositioned" | "deferred";
  correct?: boolean | null;
  score?: number | null;
  xpAwarded?: number | null;
  arrivedAtMs: number;
  decisionAtMs?: number | null;
}

interface Props {
  mode: "ed" | "night";
  durationMin: number;
  fatigue?: number;
  patients: ShiftReportPatient[];
  onClose: () => void;
}

function patientOutcomeBucket(p: ShiftReportPatient) {
  if (p.status === "deferred") return "deferred" as const;
  if (p.status !== "dispositioned") return "not_seen" as const;
  if (p.correct === true) return "dispositioned_correct" as const;
  return "dispositioned_missed" as const;
}

/** Triage accuracy = of the patients seen, what fraction were taken
 *  in correct triage order (red < amber < green by decision time). */
function computeTriageAccuracy(patients: ShiftReportPatient[]): number {
  const seen = patients
    .filter((p) => p.decisionAtMs != null)
    .sort((a, b) => (a.decisionAtMs! - b.decisionAtMs!));
  if (seen.length < 2) return 100;
  let inversions = 0;
  let totalPairs = 0;
  for (let i = 0; i < seen.length; i++) {
    for (let j = i + 1; j < seen.length; j++) {
      totalPairs++;
      if (triageRank(seen[i].triage) > triageRank(seen[j].triage)) inversions++;
    }
  }
  if (totalPairs === 0) return 100;
  return Math.round((1 - inversions / totalPairs) * 100);
}

export function ShiftReport({ mode, durationMin, fatigue, patients, onClose }: Props) {
  const dispositioned = patients.filter((p) => p.status === "dispositioned");
  const deferred = patients.filter((p) => p.status === "deferred");
  const notSeen = patients.filter(
    (p) => p.status !== "dispositioned" && p.status !== "deferred",
  );
  const correct = dispositioned.filter((p) => p.correct).length;
  const totalScore = dispositioned.reduce((s, p) => s + (p.score ?? 0), 0);
  const xp = dispositioned.reduce((s, p) => s + (p.xpAwarded ?? 0), 0);
  const triageAccuracy = computeTriageAccuracy(patients);

  const doorToDecisionMins = dispositioned
    .filter((p) => p.decisionAtMs != null)
    .map((p) => Math.max(0, (p.decisionAtMs! - p.arrivedAtMs) / 60000));
  const avgD2D = doorToDecisionMins.length
    ? Math.round(
        (doorToDecisionMins.reduce((s, n) => s + n, 0) / doorToDecisionMins.length) * 10,
      ) / 10
    : null;

  const aiEnabled = useAiEnabled();
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(aiEnabled);


  const payload = useMemo(
    () => ({
      mode,
      durationMin,
      fatigue,
      triageAccuracy,
      patients: patients.map((p) => ({
        name: p.name,
        chiefComplaint: p.chiefComplaint,
        triage: p.triage,
        outcome: patientOutcomeBucket(p),
        doorToDecisionMin:
          p.decisionAtMs != null
            ? Math.round(((p.decisionAtMs - p.arrivedAtMs) / 60000) * 10) / 10
            : undefined,
      })),
    }),
    [mode, durationMin, fatigue, triageAccuracy, patients],
  );

  useEffect(() => {
    if (!aiEnabled) {
      setLoading(false);
      setSummary(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch("/api/shift-report", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...userKeyHeaders() },
      body: JSON.stringify(payload),
    })
      .then((r) => r.json())
      .then((r: { summary: string }) => {
        if (!cancelled) setSummary(r.summary);
      })
      .catch(() => {
        if (!cancelled)
          setSummary("Couldn't reach the consultant. Review your case-by-case decisions below.");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [payload, aiEnabled]);


  return (
    <div className="space-y-4">
      <Card className="border-primary/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-primary" />
            End-of-shift report
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <Stat label="Seen" value={String(dispositioned.length)} />
            <Stat label="Correct dx" value={`${correct} / ${dispositioned.length || 0}`} />
            <Stat label="Deferred" value={String(deferred.length)} />
            <Stat
              label="Triage acc."
              value={`${triageAccuracy}%`}
              tone={triageAccuracy >= 80 ? "good" : triageAccuracy >= 50 ? "warn" : "bad"}
            />
            <Stat
              label="Avg D-to-D"
              value={avgD2D != null ? `${avgD2D}m` : "—"}
            />
          </div>

          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
            <div className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-primary">
              Consultant verbal debrief
            </div>
            {!aiEnabled ? (
              <AiLockedCard
                feature="Consultant verbal debrief"
                detail="Add your Gemini key to get a personalised end-of-shift sign-out from the consultant. Your case stats below are still saved."
                compact
              />
            ) : loading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Consultant gathering their notes…
              </div>
            ) : (
              <p className="text-sm leading-relaxed">{summary}</p>
            )}

          </div>

          <div className="space-y-1 text-xs text-muted-foreground">
            <div>Shift length: <span className="text-foreground">{durationMin} min</span></div>
            {fatigue != null && (
              <div>End-of-shift fatigue: <span className="text-foreground">{fatigue}%</span></div>
            )}
            <div>Total score: <span className="text-foreground">{totalScore}</span> · XP earned: <span className="text-primary">+{xp}</span></div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Patients</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {patients.map((p) => (
            <PatientRow key={p.caseSlug} p={p} mode={mode} />
          ))}
          {patients.length === 0 && (
            <p className="text-xs text-muted-foreground">No patients arrived this shift.</p>
          )}
        </CardContent>
      </Card>

      {notSeen.length > 0 && (
        <Card className="border-amber-500/30 bg-amber-500/5">
          <CardContent className="flex items-center gap-3 py-3 text-sm">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            {notSeen.length} patient{notSeen.length === 1 ? "" : "s"} left the shift unseen.
          </CardContent>
        </Card>
      )}

      <div className="flex gap-2">
        <Button onClick={onClose}>
          <TimerReset className="h-4 w-4" /> Close out and start fresh
        </Button>
        <Button asChild variant="outline">
          <Link to="/dashboard">Back to hub</Link>
        </Button>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "good" | "warn" | "bad";
}) {
  const toneClass =
    tone === "good"
      ? "text-emerald-500"
      : tone === "warn"
        ? "text-amber-500"
        : tone === "bad"
          ? "text-rose-500"
          : "text-foreground";
  return (
    <div className="rounded-lg border border-border bg-card/50 p-3">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className={cn("mt-1 text-lg font-semibold", toneClass)}>{value}</div>
    </div>
  );
}

function PatientRow({ p, mode }: { p: ShiftReportPatient; mode: "ed" | "night" }) {
  const icon =
    p.status === "deferred" ? (
      <UserMinus className="h-4 w-4 text-indigo-400" />
    ) : p.status !== "dispositioned" ? (
      <AlertTriangle className="h-4 w-4 text-rose-500" />
    ) : p.correct ? (
      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
    ) : (
      <Heart className="h-4 w-4 text-amber-500" />
    );

  const label =
    p.status === "deferred"
      ? "Deferred to colleague"
      : p.status !== "dispositioned"
        ? "Not seen"
        : p.correct
          ? `Correct · ${p.score ?? 0}`
          : `Missed · ${p.score ?? 0}`;

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card/50 px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className={cn("h-2 w-2 shrink-0 rounded-full", triageDot(p.triage))} />
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{p.name}</div>
          <div className="truncate text-[11px] text-muted-foreground">
            {p.chiefComplaint} · {triageLabel(p.triage)}
          </div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 text-xs">
        {icon}
        <span>{label}</span>
        {p.status === "dispositioned" && (
          <Button asChild size="sm" variant="ghost" className="h-7 px-2">
            <Link to="/case/$mode/$caseSlug" params={{ mode, caseSlug: p.caseSlug }}>
              Review <ArrowRight className="h-3 w-3" />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}

// Re-export so callers can render a death indicator without extra imports.
export const ShiftReportIcons = { Skull };
