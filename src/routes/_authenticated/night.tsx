import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  BellRing,
  BrainCog,
  Moon,
  Play,
  TimerReset,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PatientPortrait } from "@/components/differential/PatientPortrait";
import { TriageQueue, type QueueItem } from "@/components/case/TriageQueue";
import { ShiftReport, type ShiftReportPatient } from "@/components/case/ShiftReport";
import { listCases } from "@/lib/cases.functions";
import {
  buildNightShift,
  fatigueFor,
  loadNightShift,
  saveNightShift,
  type NightPatient,
  type NightShift,
} from "@/lib/night";
import { triageFor } from "@/lib/triage";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/night")({
  head: () => ({
    meta: [
      { title: "Night Shift — Differential" },
      {
        name: "description",
        content: "Lean staffing, lab delays, ward calls — decide with uncertainty.",
      },
    ],
  }),
  component: NightPage,
});

function formatClock(ms: number) {
  if (ms <= 0) return "00:00";
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function NightPage() {
  const listCasesFn = useServerFn(listCases);
  const { data: cases, isLoading } = useQuery({
    queryKey: ["cases", "night"],
    queryFn: () => listCasesFn({ data: { mode: "night" } }),
  });

  const [shift, setShift] = useState<NightShift | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const stored = loadNightShift();
    if (stored) setShift(stored);
  }, []);

  useEffect(() => {
    if (!shift || shift.finished) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [shift?.finished, shift?.startedAtMs]);

  useEffect(() => {
    const onFocus = () => {
      const stored = loadNightShift();
      if (stored) setShift(stored);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  // Drop stale shifts whose patients are no longer in the live night pool.
  useEffect(() => {
    if (!cases || !shift) return;
    const live = new Set(cases.map((c) => c.slug));
    if (shift.patients.some((p) => !live.has(p.caseSlug))) {
      saveNightShift(null);
      setShift(null);
      toast.info("Old night roster cleared — page fresh bleeps to start.");
    }
  }, [cases, shift]);

  const start = () => {
    if (!cases || cases.length === 0) return;
    const s = buildNightShift(cases, 3);
    saveNightShift(s);
    setShift(s);
    setNow(Date.now());
  };
  const reshuffle = () => {
    if (!cases || cases.length === 0) return;
    const s = buildNightShift(cases, 3);
    saveNightShift(s);
    setShift(s);
    setNow(Date.now());
    toast.success("Bleep pile reshuffled — fresh patients.");
  };
  const end = () => {
    saveNightShift(null);
    setShift(null);
  };
  const ackCall = (id: string) => {
    if (!shift) return;
    const next = {
      ...shift,
      wardCalls: shift.wardCalls.map((c) =>
        c.id === id ? { ...c, acknowledged: true } : c,
      ),
    };
    saveNightShift(next);
    setShift(next);
  };

  const elapsedMs = shift ? now - shift.startedAtMs : 0;
  const remainingMs = shift ? Math.max(0, shift.durationMs - elapsedMs) : 0;
  const allDone = !!shift && shift.patients.every((p) => p.status === "dispositioned");
  const timeUp = !!shift && remainingMs <= 0;
  const isFinished = !!shift && (shift.finished || allDone || timeUp);
  const fatigue = shift ? fatigueFor(shift, now) : 0;
  const dueCall = shift?.wardCalls.find((c) => !c.acknowledged && now >= c.atMs);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Return to Hub
          </Link>
        </Button>
        {shift && !isFinished && (
          <div className="flex items-center gap-3 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5">
            <Moon className="h-4 w-4 text-indigo-400" />
            <span className="text-xs font-medium uppercase tracking-widest text-indigo-300">
              On nights
            </span>
            <span className="font-mono text-sm tabular-nums text-indigo-200">
              {formatClock(remainingMs)}
            </span>
          </div>
        )}
      </div>

      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Night Shift</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Three patients across a 15-minute night. Lab turnarounds are 2.5×
          slower, on-call specialties take time to respond, and the ward will
          page you. Watch your fatigue — tired doctors miss things.
        </p>
      </header>

      {isLoading && <Skeleton className="h-40 w-full rounded-2xl" />}

      {!isLoading && !shift && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Play className="h-4 w-4 text-primary" /> Start night shift
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-1 text-sm text-muted-foreground">
              <li>• 3 patients spread over a 15-minute clock</li>
              <li>• Lab and imaging turnarounds run 2.5× slower</li>
              <li>• At least one ward-call interrupt you must acknowledge</li>
              <li>• Fatigue rises with time and every interrupt</li>
            </ul>
            <Button
              size="lg"
              onClick={start}
              disabled={!cases || cases.length === 0}
            >
              <Moon className="h-4 w-4" />
              Take the bleep
            </Button>
          </CardContent>
        </Card>
      )}

      {shift && !isFinished && (
        <>
          <FatigueBar value={fatigue} />

          {dueCall && (
            <Card className="mb-4 border-amber-500/40 bg-amber-500/5">
              <CardContent className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-3">
                  <BellRing className="h-5 w-5 animate-pulse text-amber-500" />
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-widest text-amber-600">
                      Ward call
                    </div>
                    <div className="text-sm">{dueCall.message}</div>
                  </div>
                </div>
                <Button size="sm" variant="outline" onClick={() => ackCall(dueCall.id)}>
                  Acknowledge
                </Button>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
            <div className="space-y-3">
              <TriageQueue mode="night" now={now} items={shift.patients.map(toNightQueueItem)} />
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={reshuffle}>
                  <TimerReset className="h-4 w-4" /> Reshuffle
                </Button>
                <Button variant="outline" size="sm" className="flex-1" onClick={() => {
                  if (!shift) return;
                  saveNightShift({ ...shift, finished: true });
                  setShift({ ...shift, finished: true });
                }}>
                  End shift
                </Button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {shift.patients.map((p) => (
                <NightPatientCard key={p.caseSlug} p={p} now={now} fatigue={fatigue} />
              ))}
            </div>
          </div>
        </>
      )}

      {shift && isFinished && (
        <ShiftReport
          mode="night"
          durationMin={Math.round(shift.durationMs / 60000)}
          fatigue={fatigue}
          patients={shift.patients.map(toNightReportPatient)}
          onClose={end}
        />
      )}
    </div>
  );
}

function FatigueBar({ value }: { value: number }) {
  const tone =
    value >= 70 ? "bg-rose-500" : value >= 40 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <div className="mb-4 rounded-2xl border border-border bg-card/60 p-3">
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <BrainCog className="h-3.5 w-3.5" /> Fatigue
        </span>
        <span className="font-mono tabular-nums">{value}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-background">
        <div className={cn("h-full transition-all", tone)} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function NightPatientCard({
  p,
  now,
  fatigue,
}: {
  p: NightPatient;
  now: number;
  fatigue: number;
}) {
  const arrived = now >= p.arrivedAtMs;
  const blur = fatigue >= 70 ? "blur-[0.4px]" : "";

  if (!arrived) {
    const secsTo = Math.ceil((p.arrivedAtMs - now) / 1000);
    return (
      <Card className="border-dashed opacity-60">
        <CardContent className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center text-sm text-muted-foreground">
          <Moon className="h-5 w-5" />
          <div>New referral inbound</div>
          <div className="font-mono">ETA {secsTo}s</div>
        </CardContent>
      </Card>
    );
  }

  if (p.status === "dispositioned") {
    return (
      <Card className="bg-card/40">
        <CardContent className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
          <Moon
            className={cn(
              "h-6 w-6",
              p.correct ? "text-emerald-500" : "text-amber-500",
            )}
          />
          <div className="text-sm font-medium">{p.patientName}</div>
          <div className="text-xs text-muted-foreground">
            {p.correct ? "Sorted · correct" : "Sorted · missed"}
          </div>
          <div className="text-xs text-primary">+{p.xpAwarded ?? 0} XP</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("transition-all", blur)}>
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <PatientPortrait seed={p.portraitSeed} sex={p.sex} size={56} />
          <div className="min-w-0 flex-1">
            <CardTitle className="truncate text-base">{p.patientName}</CardTitle>
            <div className="text-xs text-muted-foreground">
              {p.age}
              {p.sex.toLowerCase()} · referred from GP
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="line-clamp-2 text-xs text-muted-foreground">{p.chiefComplaint}</p>
        <Button asChild className="w-full" size="sm">
          <Link
            to="/case/$mode/$caseSlug"
            params={{ mode: "night", caseSlug: p.caseSlug }}
          >
            Review patient
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function toNightQueueItem(p: NightPatient): QueueItem {
  return {
    caseSlug: p.caseSlug,
    patientName: p.patientName,
    age: p.age,
    sex: p.sex,
    portraitSeed: p.portraitSeed,
    chiefComplaint: p.chiefComplaint,
    triage: triageFor(p.baselineVitals, p.chiefComplaint),
    arrivedAtMs: p.arrivedAtMs,
    status: p.status,
  };
}

function toNightReportPatient(p: NightPatient): ShiftReportPatient {
  return {
    caseSlug: p.caseSlug,
    name: p.patientName,
    age: p.age,
    sex: p.sex,
    chiefComplaint: p.chiefComplaint,
    triage: triageFor(p.baselineVitals, p.chiefComplaint),
    status: p.status,
    correct: p.correct ?? null,
    score: p.score ?? null,
    xpAwarded: p.xpAwarded ?? null,
    arrivedAtMs: p.arrivedAtMs,
    decisionAtMs: p.status === "dispositioned" || p.status === "deferred" ? Date.now() : null,
  };
}
