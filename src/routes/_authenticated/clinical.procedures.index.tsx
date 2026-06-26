// /clinical/procedures — picker grid of available procedure simulators.

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Scissors, Syringe, Activity, Stethoscope, Droplet, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PROCEDURES } from "@/lib/procedures/catalog";
import { listMyProcedureAttempts } from "@/lib/procedures.functions";

const ICONS: Record<string, typeof Scissors> = {
  "lumbar-puncture": Syringe,
  "chest-drain": Activity,
  "abg": Droplet,
  "iv-cannula": Syringe,
  "urinary-catheter": Wrench,
  "suturing": Scissors,
};

export const Route = createFileRoute("/_authenticated/clinical/procedures/")({
  head: () => ({
    meta: [
      { title: "Procedure Simulator — Differential" },
      { name: "description", content: "Step-by-step interactive clinical procedures scored like a DOPS." },
    ],
  }),
  component: ProceduresIndex,
});

function ProceduresIndex() {
  const listFn = useServerFn(listMyProcedureAttempts);
  const { data: history } = useQuery({
    queryKey: ["procedure-attempts"],
    queryFn: () => listFn(),
  });

  const byProc = new Map<string, { best: number; tries: number }>();
  for (const a of history ?? []) {
    const cur = byProc.get(a.procedure_id) ?? { best: 0, tries: 0 };
    cur.tries += 1;
    const pct = a.max_score ? Math.round((a.score / a.max_score) * 100) : 0;
    if (pct > cur.best) cur.best = pct;
    byProc.set(a.procedure_id, cur);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 text-muted-foreground">
        <Link to="/clinical"><ArrowLeft className="h-4 w-4" /> Clinical Cases</Link>
      </Button>
      <header className="mb-8">
        <div className="flex items-center gap-2">
          <Stethoscope className="h-5 w-5 text-primary" />
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Procedure Simulator</h1>
        </div>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Deterministic step-by-step procedures scored like a DOPS (Direct Observation of Procedural Skills) form.
          No AI key needed — instant feedback at every decision.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PROCEDURES.map((proc) => {
          const Icon = ICONS[proc.id] ?? Stethoscope;
          const stat = byProc.get(proc.id);
          return (
            <Link
              key={proc.id}
              to="/clinical/procedures/$procedureId"
              params={{ procedureId: proc.id }}
              className="group rounded-2xl border border-border bg-card p-5 transition hover:border-primary/60 hover:bg-card/80"
            >
              <div className="flex items-start justify-between">
                <div className="rounded-xl bg-primary/10 p-2.5 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <Badge variant="outline" className="text-[10px] uppercase tracking-widest">
                  {"★".repeat(proc.difficulty)}{"☆".repeat(5 - proc.difficulty)}
                </Badge>
              </div>
              <h2 className="mt-3 text-lg font-semibold tracking-tight group-hover:text-primary">
                {proc.name}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">{proc.indication}</p>
              <div className="mt-3 flex items-center justify-between text-[10px] uppercase tracking-widest text-muted-foreground">
                <span>{proc.steps.length} steps · ~{proc.estimatedMinutes} min</span>
                {stat ? (
                  <span className="text-emerald-500">Best {stat.best}% · {stat.tries}×</span>
                ) : (
                  <span>Not attempted</span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
