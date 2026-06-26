// /clinical/procedures/$procedureId — interactive deterministic runner.

import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, AlertTriangle, CheckCircle2, Clock, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { getProcedure } from "@/lib/procedures/catalog";
import {
  PHASE_LABEL,
  scoreAttempt,
  type ProcedureOption,
  type StepLogEntry,
} from "@/lib/procedures/types";
import { saveProcedureAttempt } from "@/lib/procedures.functions";

export const Route = createFileRoute(
  "/_authenticated/clinical/procedures/$procedureId",
)({
  component: ProcedureRunner,
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-2xl px-4 py-12 text-sm text-rose-500">
      {error.message}
    </div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <p className="text-sm text-muted-foreground">Procedure not found.</p>
      <Button asChild variant="link"><Link to="/clinical/procedures">Back to procedures</Link></Button>
    </div>
  ),
});

function ProcedureRunner() {
  const { procedureId } = Route.useParams();
  const procedure = getProcedure(procedureId)!;
  if (!procedure) throw notFound();
  const [stepIndex, setStepIndex] = useState(0);
  const [log, setLog] = useState<StepLogEntry[]>([]);
  const [selected, setSelected] = useState<ProcedureOption | null>(null);
  const [done, setDone] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const startedAt = useRef<number>(Date.now());
  const saveFn = useServerFn(saveProcedureAttempt);
  const savingRef = useRef(false);

  const step = procedure.steps[stepIndex];
  const result = useMemo(() => scoreAttempt(procedure, log), [procedure, log]);

  // Live elapsed seconds.
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (done) return;
    const t = setInterval(() => setElapsed(Math.round((Date.now() - startedAt.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, [done]);

  function pickOption(opt: ProcedureOption) {
    if (selected) return;
    setSelected(opt);
    const entry: StepLogEntry = {
      stepId: step.id,
      optionId: opt.id,
      weight: opt.weight,
      criticalFail: !!opt.criticalFail,
      complication: opt.complication,
      atSeconds: Math.round((Date.now() - startedAt.current) / 1000),
    };
    setLog((l) => [...l, entry]);
  }

  function nextStep() {
    setSelected(null);
    if (stepIndex + 1 >= procedure.steps.length) {
      setDone(true);
    } else {
      setStepIndex((i) => i + 1);
    }
  }

  function restart() {
    setStepIndex(0);
    setLog([]);
    setSelected(null);
    setDone(false);
    setSavedId(null);
    startedAt.current = Date.now();
    setElapsed(0);
  }

  // Persist once when the run completes.
  useEffect(() => {
    if (!done || savingRef.current || savedId) return;
    savingRef.current = true;
    const outcome = result.criticalFails.length > 0 ? "critical_fail" : result.pass ? "pass" : "fail";
    saveFn({
      data: {
        procedureId: procedure.id,
        stepsLog: log,
        score: result.score,
        maxScore: result.maxScore,
        criticalFails: result.criticalFails,
        complications: result.complications,
        timeTakenSeconds: elapsed,
        outcome,
        grade: result.grade,
      },
    })
      .then((r) => setSavedId(r.id))
      .catch((e) => toast.error(`Couldn't save attempt: ${e.message}`))
      .finally(() => {
        savingRef.current = false;
      });
  }, [done, savedId, result, log, elapsed, procedure.id, saveFn]);

  const progress = Math.round(((stepIndex + (selected ? 1 : 0)) / procedure.steps.length) * 100);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 text-muted-foreground">
        <Link to="/clinical/procedures"><ArrowLeft className="h-4 w-4" /> Procedures</Link>
      </Button>

      <header className="mb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{procedure.name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{procedure.indication}</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <Badge variant="outline" className="gap-1">
              <Clock className="h-3 w-3" /> {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
            </Badge>
            <Badge variant="outline">
              Step {Math.min(stepIndex + 1, procedure.steps.length)} / {procedure.steps.length}
            </Badge>
            <Badge variant="outline">
              Score {result.score} / {result.maxScore}
            </Badge>
          </div>
        </div>
        <Progress value={progress} className="mt-4 h-2" />
      </header>

      {!done ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
          <section className="rounded-2xl border border-border bg-card p-6">
            <div className="mb-2 text-[10px] uppercase tracking-widest text-primary">
              {PHASE_LABEL[step.phase]}
            </div>
            <h2 className="text-lg font-semibold md:text-xl">{step.prompt}</h2>
            {step.instruction && (
              <p className="mt-1 text-xs text-muted-foreground">{step.instruction}</p>
            )}

            <div className="mt-6 space-y-3">
              {step.options.map((opt) => {
                const isPicked = selected?.id === opt.id;
                const showAll = !!selected;
                const isBest =
                  opt.weight === Math.max(...step.options.map((o) => o.weight));
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={!!selected}
                    onClick={() => pickOption(opt)}
                    className={`w-full rounded-xl border p-4 text-left text-sm transition ${
                      isPicked
                        ? opt.criticalFail
                          ? "border-rose-500 bg-rose-100 text-rose-950"
                          : isBest
                            ? "border-emerald-500 bg-emerald-100 text-emerald-950"
                            : "border-amber-500 bg-amber-100 text-amber-950"
                        : showAll && isBest
                          ? "border-emerald-500/60 bg-emerald-50 text-emerald-950 dark:bg-emerald-950/20 dark:text-emerald-100"
                          : "border-border bg-background hover:border-primary/50"
                    }`}
                  >
                    <div className="font-medium">{opt.label}</div>
                    {showAll && (
                      <div className="mt-2 text-xs opacity-90">
                        {opt.criticalFail && (
                          <span className="mr-2 inline-flex items-center gap-1 font-semibold">
                            <AlertTriangle className="h-3 w-3" /> Critical fail
                          </span>
                        )}
                        {opt.feedback}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {selected && (
              <div className="mt-6 flex justify-end">
                <Button onClick={nextStep}>
                  {stepIndex + 1 >= procedure.steps.length ? "Finish procedure" : "Next step"}
                </Button>
              </div>
            )}
          </section>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-border bg-card p-4">
              <div className="mb-2 text-[10px] uppercase tracking-widest text-muted-foreground">
                Running log
              </div>
              {log.length === 0 ? (
                <p className="text-xs text-muted-foreground">No actions yet.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {log.slice(-8).map((e, i) => (
                    <li key={i} className="flex items-start gap-2">
                      {e.criticalFail ? (
                        <XCircle className="mt-0.5 h-3 w-3 shrink-0 text-rose-500" />
                      ) : e.weight > 0 ? (
                        <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-500" />
                      )}
                      <span className="truncate text-muted-foreground">
                        {procedure.steps.find((s) => s.id === e.stepId)?.prompt}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
        </div>
      ) : (
        <section className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                Procedure complete
              </div>
              <h2 className="text-2xl font-semibold">
                Grade {result.grade} · {result.percent}%
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {result.pass
                  ? "Pass — competent at this attempt."
                  : result.criticalFails.length > 0
                    ? "Automatic fail due to critical safety event."
                    : "Below pass mark — review and try again."}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={restart}>
                <RotateCcw className="h-4 w-4" /> Try again
              </Button>
              <Button asChild>
                <Link to="/clinical/procedures">All procedures</Link>
              </Button>
            </div>
          </div>

          {result.criticalFails.length > 0 && (
            <div className="mt-6 rounded-xl border border-rose-500/40 bg-rose-100 p-4 text-rose-950">
              <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest">
                <AlertTriangle className="h-4 w-4" /> Critical fails
              </div>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {result.criticalFails.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {result.complications.length > 0 && (
            <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-100 p-4 text-amber-950">
              <div className="mb-1 text-xs font-semibold uppercase tracking-widest">Complications logged</div>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {result.complications.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-6">
            <div className="mb-2 text-[10px] uppercase tracking-widest text-muted-foreground">
              Step-by-step debrief
            </div>
            <ol className="space-y-3 text-sm">
              {procedure.steps.map((s) => {
                const entry = log.find((e) => e.stepId === s.id);
                const picked = entry ? s.options.find((o) => o.id === entry.optionId) : undefined;
                const best = s.options.reduce((a, b) => (a.weight > b.weight ? a : b));
                const correct = picked?.id === best.id;
                return (
                  <li key={s.id} className="rounded-xl border border-border bg-background p-3">
                    <div className="text-xs uppercase tracking-widest text-muted-foreground">
                      {PHASE_LABEL[s.phase]}
                    </div>
                    <div className="font-medium">{s.prompt}</div>
                    <div className={`mt-1 text-xs ${correct ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>
                      Your action: {picked?.label ?? "—"}
                    </div>
                    {!correct && (
                      <div className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                        Best action: {best.label}
                      </div>
                    )}
                    {picked && (
                      <div className="mt-1 text-xs text-muted-foreground">{picked.feedback}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}
    </div>
  );
}
