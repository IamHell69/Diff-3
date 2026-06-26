import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  CheckCircle2,
  Dice5,
  Loader2,
  Stethoscope,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PatientPortrait } from "@/components/differential/PatientPortrait";
import { getWardSelection, pickRandomWardCase } from "@/lib/cases.functions";
import {
  DIFFICULTY_COLORS,
  DIFFICULTY_LABELS,
  SPECIALTY_LABELS,
  type Difficulty,
} from "@/lib/cases";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/ward/")({
  head: () => ({
    meta: [
      { title: "Student Ward Rounds — Differential" },
      { name: "description", content: "Three featured cases plus an endless random pool." },
    ],
  }),
  component: WardSelect,
});

function WardSelect() {
  const navigate = useNavigate();
  const getSelection = useServerFn(getWardSelection);
  const pickRandom = useServerFn(pickRandomWardCase);
  const [rolling, setRolling] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["ward-selection"],
    queryFn: () => getSelection(),
  });

  const onRoll = async () => {
    setRolling(true);
    try {
      const r = await pickRandom();
      if (!r) {
        toast.error("The random pool is empty — add more cases.");
        return;
      }
      navigate({ to: "/case/$mode/$caseSlug", params: { mode: "ward", caseSlug: r.slug } });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't pick a patient");
    } finally {
      setRolling(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Return to Hub
          </Link>
        </Button>
      </div>

      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
          Student Ward Rounds
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Three featured patients form your core teaching rotation — clear each
          once to claim its XP and ranking credit. After that, pull from the
          random ward pool for unlimited practice.
        </p>
      </header>

      {isLoading && (
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-56 w-full rounded-2xl" />
          ))}
        </div>
      )}

      {data && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            {data.featured.map((f) => (
              <FeaturedCard key={f.case.id} entry={f} />
            ))}
          </div>

          <div className="mt-6 rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                  <Dice5 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold">Random patient from the ward pool</div>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    A surprise case drawn from {data.randomPoolSize} other patients on the
                    floor. Always gives XP — great for endless practice.
                  </p>
                </div>
              </div>
              <Button
                size="lg"
                onClick={onRoll}
                disabled={rolling || data.randomPoolSize === 0}
                className="shrink-0"
              >
                {rolling ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Paging a patient…
                  </>
                ) : (
                  <>
                    <Dice5 className="h-4 w-4" />
                    Take random patient
                  </>
                )}
              </Button>
            </div>
          </div>

          {data.featured.every((f) => f.cleared) && (
            <div className="mt-6 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              All three featured cases cleared. Random patients are still available
              for unlimited XP.
            </div>
          )}
        </>
      )}
    </div>
  );
}

function FeaturedCard({
  entry,
}: {
  entry: { difficulty: Difficulty; case: import("@/lib/cases").CaseRow; cleared: boolean };
}) {
  const c = entry.case;
  return (
    <Link
      to="/case/$mode/$caseSlug"
      params={{ mode: "ward", caseSlug: c.slug }}
      className={cn(
        "group relative flex flex-col gap-4 rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg",
        entry.cleared ? "border-emerald-500/40" : "border-border",
      )}
    >
      <div className="flex items-center justify-between">
        <span
          className={cn(
            "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest",
            "border-current",
            DIFFICULTY_COLORS[entry.difficulty],
          )}
        >
          {DIFFICULTY_LABELS[entry.difficulty]}
        </span>
        {entry.cleared ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            Cleared
          </span>
        ) : (
          <span className="text-[10px] font-semibold uppercase tracking-widest text-primary">
            +{c.xp_reward} XP
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <PatientPortrait seed={c.portrait_seed} sex={c.sex} size={64} />
        <div className="min-w-0">
          <div className="truncate font-semibold">{c.patient_name}</div>
          <div className="text-xs text-muted-foreground">
            {c.age}
            {c.sex.toLowerCase()} · {SPECIALTY_LABELS[c.specialty]}
          </div>
        </div>
      </div>

      <p className="line-clamp-3 text-sm text-muted-foreground">{c.chief_complaint}</p>

      <div className="mt-auto flex items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <Stethoscope className="h-3.5 w-3.5" />
          {entry.cleared ? "Replay (no XP)" : "Admit patient"}
        </span>
        <span className="font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
          Open file →
        </span>
      </div>
    </Link>
  );
}
