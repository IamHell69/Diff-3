import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  Coins,
  Flame,
  Infinity as InfinityIcon,
  Loader2,
  Play,
  Skull,
  TimerReset,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PatientPortrait } from "@/components/differential/PatientPortrait";
import { listCases } from "@/lib/cases.functions";
import { bankEndlessRun, getEndlessBest } from "@/lib/endless.functions";
import {
  attachPatient,
  emptyRun,
  loadRun,
  rampPool,
  saveRun,
  type EndlessRun,
} from "@/lib/endless";
import { toast } from "sonner";
import { DIFFICULTY_COLORS, DIFFICULTY_LABELS } from "@/lib/cases";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/endless")({
  head: () => ({
    meta: [
      { title: "Endless Shift — Differential" },
      { name: "description", content: "Survival run: streak correct dx, bank the pot, miss one and you're out." },
    ],
  }),
  component: EndlessPage,
});

function EndlessPage() {
  const listCasesFn = useServerFn(listCases);
  const bankFn = useServerFn(bankEndlessRun);
  const getBestFn = useServerFn(getEndlessBest);

  const { data: pool } = useQuery({
    queryKey: ["cases", "endless"],
    queryFn: () => listCasesFn({ data: { mode: "endless" } }),
  });
  const { data: best, refetch: refetchBest } = useQuery({
    queryKey: ["endless-best"],
    queryFn: () => getBestFn(),
  });

  const [run, setRun] = useState<EndlessRun | null>(null);
  const [drawing, setDrawing] = useState(false);

  useEffect(() => {
    const stored = loadRun();
    if (stored) setRun(stored);
  }, []);

  useEffect(() => {
    const onFocus = () => {
      const stored = loadRun();
      if (stored) setRun(stored);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  // Drop runs whose current patient no longer exists in the live endless pool.
  useEffect(() => {
    if (!pool || !run?.current) return;
    const live = new Set(pool.map((c) => c.slug));
    if (!live.has(run.current.caseSlug)) {
      saveRun(null);
      setRun(null);
      toast.info("Old endless run cleared — start a fresh streak.");
    }
  }, [pool, run]);

  const start = async () => {
    const fresh = emptyRun();
    saveRun(fresh);
    setRun(fresh);
    await drawNext(fresh);
  };

  const drawNext = async (base: EndlessRun) => {
    if (!pool || pool.length === 0) {
      toast.error("No cases available for the endless pool.");
      return;
    }
    setDrawing(true);
    try {
      const ramped = rampPool(pool, base.totalSeen);
      // Avoid drawing the same disease back-to-back when possible.
      const prevDx = base.current
        ? pool.find((c) => c.slug === base.current!.caseSlug)?.correct_diagnosis?.toLowerCase()
        : undefined;
      const candidates = prevDx
        ? ramped.filter((c) => c.correct_diagnosis?.toLowerCase() !== prevDx)
        : ramped;
      const fromPool = candidates.length > 0 ? candidates : ramped;
      const pick = fromPool[Math.floor(Math.random() * fromPool.length)];
      const next = attachPatient(base, pick);
      saveRun(next);
      setRun(next);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't page next patient");
    } finally {
      setDrawing(false);
    }
  };

  const bank = useMutation({
    mutationFn: () =>
      bankFn({ data: { streak: run?.bestStreak ?? 0, xp: run?.potXp ?? 0 } }),
    onSuccess: (r) => {
      toast.success(`Banked +${run?.potXp ?? 0} XP. Best streak: ${r.bestStreak}.`);
      saveRun(null);
      setRun(null);
      refetchBest();
    },
    onError: (e) => toast.error(String((e as Error).message)),
  });

  const reset = () => {
    saveRun(null);
    setRun(null);
  };

  // After the case finishes, the case page sets `current.status = dispositioned`
  // and writes finished if wrong. The shift page just reads that state.
  const showRun = run && !run.banked;
  const dead = run?.finished;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" /> Return to Hub
          </Link>
        </Button>
        {showRun && !dead && (
          <div className="flex items-center gap-3 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5">
            <Flame className="h-4 w-4 text-amber-500" />
            <span className="text-xs font-medium uppercase tracking-widest text-amber-600">
              Streak {run!.streak}
            </span>
            <span className="font-mono text-sm tabular-nums text-amber-700 dark:text-amber-300">
              +{run!.potXp} XP pot
            </span>
          </div>
        )}
      </div>

      <header className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Endless Shift</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          One patient at a time, forever — or until you miss one. Every correct
          dx adds to your XP pot and your streak. Miss one and the pot is gone.
          Clock out anytime to bank it. Difficulty ramps every three patients.
        </p>
      </header>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Current streak" value={String(run?.streak ?? 0)} />
        <Stat label="XP pot" value={`+${run?.potXp ?? 0}`} />
        <Stat label="Best streak" value={String(best?.bestStreak ?? 0)} />
        <Stat label="Best banked" value={`+${best?.bestXp ?? 0}`} />
      </div>

      {!showRun && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Play className="h-4 w-4 text-primary" /> Start endless run
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Continuous solo cases from the random pool</li>
              <li>• Correct dx → XP into the pot, streak grows</li>
              <li>• Miss one → run ends, pot lost</li>
              <li>• Clock out voluntarily → bank pot + best streak</li>
            </ul>
            <Button size="lg" onClick={start} disabled={!pool || pool.length === 0 || drawing}>
              <InfinityIcon className="h-4 w-4" /> Begin
            </Button>
          </CardContent>
        </Card>
      )}

      {showRun && dead && (
        <Card className="border-rose-500/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Skull className="h-5 w-5 text-rose-500" /> Run over
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              You missed a diagnosis. The pot is forfeit. Your best streak
              ({run!.bestStreak}) and seen-count ({run!.totalSeen}) still count.
            </p>
            <div className="flex gap-2">
              <Button onClick={reset}>
                <TimerReset className="h-4 w-4" /> Reset
              </Button>
              <Button variant="outline" onClick={() => start()}>
                <InfinityIcon className="h-4 w-4" /> New run
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {showRun && !dead && (
        <div className="space-y-4">
          {run!.current && run!.current.status === "in_treatment" ? (
            <CurrentCard run={run!} />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <InfinityIcon className="h-4 w-4 text-primary" />
                  Ready for the next patient
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Button onClick={() => drawNext(run!)} disabled={drawing}>
                  {drawing ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Paging…</>
                  ) : (
                    <>Take next patient</>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => bank.mutate()}
                  disabled={bank.isPending || (run!.potXp === 0 && run!.bestStreak === 0)}
                >
                  <Coins className="h-4 w-4" />
                  Clock out · bank +{run!.potXp} XP
                </Button>
                <Button variant="ghost" onClick={reset}>
                  Abandon
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card/50 p-3">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="mt-1 text-xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function CurrentCard({ run }: { run: EndlessRun }) {
  const p = run.current!;
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <PatientPortrait seed={p.portraitSeed} sex={p.sex} size={64} />
          <div className="min-w-0 flex-1">
            <CardTitle className="truncate text-base">{p.patientName}</CardTitle>
            <div className="text-xs text-muted-foreground">
              {p.age}
              {p.sex.toLowerCase()} · case #{run.totalSeen + 1}
            </div>
            <span
              className={cn(
                "mt-1 inline-block rounded-full border border-current px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest",
                DIFFICULTY_COLORS[p.difficulty],
              )}
            >
              {DIFFICULTY_LABELS[p.difficulty]}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">{p.chiefComplaint}</p>
        <Button asChild className="w-full">
          <Link
            to="/case/$mode/$caseSlug"
            params={{ mode: "endless", caseSlug: p.caseSlug }}
          >
            Take patient
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
