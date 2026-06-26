import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Heart, Play, Siren, TimerReset } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PatientPortrait } from "@/components/differential/PatientPortrait";
import { TriageQueue, type QueueItem } from "@/components/case/TriageQueue";
import { ShiftReport, type ShiftReportPatient } from "@/components/case/ShiftReport";
import { listCases } from "@/lib/cases.functions";
import {
  acuityColor,
  acuityFor,
  acuityLabel,
  buildShift,
  deterioratedVitals,
  loadShift,
  saveShift,
  type EDPatient,
  type EDShift,
} from "@/lib/ed";
import { triageFor } from "@/lib/triage";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/ed")({
  head: () => ({
    meta: [
      { title: "Emergency Department — Differential" },
      {
        name: "description",
        content: "Multi-patient ED shift with real-time deterioration.",
      },
    ],
  }),
  component: EDPage,
});

function formatClock(ms: number) {
  if (ms <= 0) return "00:00";
  const s = Math.floor(ms / 1000);
  const mm = Math.floor(s / 60).toString().padStart(2, "0");
  const ss = (s % 60).toString().padStart(2, "0");
  return `${mm}:${ss}`;
}

function EDPage() {
  const listCasesFn = useServerFn(listCases);
  const { data: cases, isLoading } = useQuery({
    queryKey: ["cases", "ed"],
    queryFn: () => listCasesFn({ data: { mode: "ed" } }),
  });

  const [shift, setShift] = useState<EDShift | null>(null);
  const [now, setNow] = useState(Date.now());

  // Hydrate from localStorage on mount
  useEffect(() => {
    const stored = loadShift();
    if (stored) setShift(stored);
  }, []);

  // Tick every second while shift is active
  useEffect(() => {
    if (!shift || shift.finished) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [shift?.finished, shift?.startedAtMs]);

  // Re-sync from storage when returning from a case (e.g. via back nav)
  useEffect(() => {
    const onFocus = () => {
      const stored = loadShift();
      if (stored) setShift(stored);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  // Drop stale shifts whose patients are no longer in the live ED pool.
  useEffect(() => {
    if (!cases || !shift) return;
    const live = new Set(cases.map((c) => c.slug));
    if (shift.patients.some((p) => !live.has(p.caseSlug))) {
      saveShift(null);
      setShift(null);
      toast.info("Old ED roster cleared — fresh patients on next activation.");
    }
  }, [cases, shift]);

  const startShift = () => {
    if (!cases || cases.length === 0) return;
    const s = buildShift(cases, 3);
    saveShift(s);
    setShift(s);
    setNow(Date.now());
  };

  const reshuffle = () => {
    if (!cases || cases.length === 0) return;
    const s = buildShift(cases, 3);
    saveShift(s);
    setShift(s);
    setNow(Date.now());
    toast.success("Resus bay reshuffled — three new patients incoming.");
  };

  const endShift = () => {
    saveShift(null);
    setShift(null);
  };

  const elapsedMs = shift ? now - shift.startedAtMs : 0;
  const remainingMs = shift ? Math.max(0, shift.durationMs - elapsedMs) : 0;
  const allDone =
    !!shift && shift.patients.every((p) => p.status === "dispositioned");
  const timeUp = !!shift && remainingMs <= 0;
  const isFinished = !!shift && (shift.finished || allDone || timeUp);
  void timeUp;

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
          <div className="flex items-center gap-3 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-1.5">
            <Siren className="h-4 w-4 text-rose-500 animate-pulse" />
            <span className="text-xs font-medium uppercase tracking-widest text-rose-600">
              Shift active
            </span>
            <span className="font-mono text-sm tabular-nums text-rose-700 dark:text-rose-300">
              {formatClock(remainingMs)}
            </span>
          </div>
        )}
      </div>

      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
          Emergency Department
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Three patients land in resus simultaneously. Triage, work each one up, and disposition
          before the clock runs out. Patients deteriorate in real time — green to amber to red.
        </p>
      </header>

      {isLoading && <Skeleton className="h-40 w-full rounded-2xl" />}

      {!isLoading && !shift && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Play className="h-4 w-4 text-primary" />
              Start ED shift
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-1 text-sm text-muted-foreground">
              <li>• 3 simultaneous patients from the ED case pool</li>
              <li>• 12-minute shift clock</li>
              <li>• Each patient's vitals worsen if you don't act</li>
              <li>• Pick the sickest patient first — that's the triage call</li>
            </ul>
            <Button
              size="lg"
              onClick={startShift}
              disabled={!cases || cases.length === 0}
            >
              <Siren className="h-4 w-4" />
              Activate Resus Bay
            </Button>
            {cases && cases.length === 0 && (
              <p className="text-xs text-rose-500">
                No ED-eligible cases found. Mark some cases as ED-eligible to start.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {shift && !isFinished && (
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <div className="space-y-3">
            <TriageQueue mode="ed" now={now} items={shift.patients.map(toQueueItem)} />
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="flex-1" onClick={reshuffle}>
                <TimerReset className="h-4 w-4" /> Reshuffle
              </Button>
              <Button variant="outline" size="sm" className="flex-1" onClick={() => {
                if (!shift) return;
                saveShift({ ...shift, finished: true });
                setShift({ ...shift, finished: true });
              }}>
                End shift
              </Button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {shift.patients.map((p) => (
              <PatientCard key={p.caseSlug} p={p} now={now} />
            ))}
          </div>
        </div>
      )}

      {shift && isFinished && (
        <ShiftReport
          mode="ed"
          durationMin={Math.round(shift.durationMs / 60000)}
          patients={shift.patients.map(toReportPatient)}
          onClose={endShift}
        />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card/50 p-3">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="mt-1 text-xl font-semibold">{value}</div>
    </div>
  );
}

function toQueueItem(p: EDPatient): QueueItem {
  const triage = triageFor(p.baselineVitals, p.chiefComplaint);
  return {
    caseSlug: p.caseSlug,
    patientName: p.patientName,
    age: p.age,
    sex: p.sex,
    portraitSeed: p.portraitSeed,
    chiefComplaint: p.chiefComplaint,
    triage,
    arrivedAtMs: p.arrivedAtMs,
    status: p.status,
    warning: p.status === "waiting" && (Date.now() - p.arrivedAtMs) / 1000 > p.worseningAt * 0.8,
  };
}

function toReportPatient(p: EDPatient): ShiftReportPatient {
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

function PatientCard({ p, now }: { p: EDPatient; now: number }) {
  const arrived = now >= p.arrivedAtMs;
  const acuity = acuityFor(p, now);
  const vitals = deterioratedVitals(p, now);
  const elapsed = arrived ? Math.floor((now - p.arrivedAtMs) / 1000) : 0;

  const ring =
    acuity === "critical"
      ? "border-rose-500/60 shadow-[0_0_0_2px_rgba(244,63,94,0.25)]"
      : acuity === "worsening"
        ? "border-amber-500/60"
        : "border-emerald-500/40";

  if (!arrived) {
    const secsTo = Math.ceil((p.arrivedAtMs - now) / 1000);
    return (
      <Card className="border-dashed border-border opacity-60">
        <CardContent className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center text-sm text-muted-foreground">
          <Siren className="h-5 w-5" />
          <div>Ambulance inbound</div>
          <div className="font-mono">ETA {secsTo}s</div>
        </CardContent>
      </Card>
    );
  }

  if (p.status === "dispositioned") {
    return (
      <Card className="border-border bg-card/40">
        <CardContent className="flex h-full flex-col items-center justify-center gap-2 py-10 text-center">
          <Heart
            className={cn(
              "h-6 w-6",
              p.correct ? "text-emerald-500" : "text-amber-500",
            )}
          />
          <div className="text-sm font-medium">{p.patientName}</div>
          <div className="text-xs text-muted-foreground">
            {p.correct ? "Dispositioned · correct" : "Dispositioned · missed"}
          </div>
          <div className="text-xs text-primary">+{p.xpAwarded ?? 0} XP</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("transition-colors", ring)}>
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <PatientPortrait seed={p.portraitSeed} sex={p.sex} size={56} />
          <div className="min-w-0 flex-1">
            <CardTitle className="truncate text-base">{p.patientName}</CardTitle>
            <div className="text-xs text-muted-foreground">
              {p.age}
              {p.sex.toLowerCase()} · in bay {formatClock(elapsed * 1000)}
            </div>
            <div
              className={cn(
                "mt-1 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest",
                acuityColor(acuity),
              )}
            >
              {acuity !== "stable" && (
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    acuity === "critical" ? "bg-rose-500 animate-pulse" : "bg-amber-500",
                  )}
                />
              )}
              {acuityLabel(acuity)}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="line-clamp-2 text-xs text-muted-foreground">{p.chiefComplaint}</p>
        <div className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-background/50 p-2 text-center font-mono text-xs tabular-nums">
          <Vital label="HR" value={vitals.hr} unit="bpm" />
          <Vital label="BP" value={`${vitals.bp_sys}/${vitals.bp_dia}`} unit="" />
          <Vital label="SpO₂" value={vitals.spo2} unit="%" />
          <Vital label="RR" value={vitals.rr} unit="" />
          <Vital label="T" value={vitals.temp_c.toFixed(1)} unit="°C" />
          <div />
        </div>
        <Button asChild className="w-full" size="sm">
          <Link
            to="/case/$mode/$caseSlug"
            params={{ mode: "ed", caseSlug: p.caseSlug }}
          >
            Take patient
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

function Vital({ label, value, unit }: { label: string; value: string | number; unit: string }) {
  return (
    <div>
      <div className="text-[9px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="text-sm font-semibold">
        {value}
        <span className="ml-0.5 text-[9px] text-muted-foreground">{unit}</span>
      </div>
    </div>
  );
}
