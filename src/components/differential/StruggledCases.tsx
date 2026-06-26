// "Cases I struggled with" — quick retry list on the dashboard.
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { RotateCcw, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { listStruggledCases } from "@/lib/learning.functions";
import { MODE_LABELS } from "@/lib/cases";

export function StruggledCases() {
  const fn = useServerFn(listStruggledCases);
  const { data, isLoading } = useQuery({
    queryKey: ["struggled-cases"],
    queryFn: () => fn(),
  });

  return (
    <section className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
      <div className="mb-3 flex items-center gap-2 text-amber-300">
        <AlertCircle className="h-4 w-4" />
        <h2 className="text-sm font-semibold uppercase tracking-widest">Cases you struggled with</h2>
      </div>

      {isLoading && (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      )}

      {!isLoading && (!data || data.length === 0) && (
        <p className="text-xs text-muted-foreground">
          Clean slate — every closed case so far was a pass. Keep it up.
        </p>
      )}

      {data && data.length > 0 && (
        <ul className="space-y-2">
          {data.map((c) => (
            <li
              key={`${c.mode}-${c.case_slug}`}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/40 px-3 py-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">
                    {MODE_LABELS[c.mode]}
                  </span>
                  {c.score !== null && (
                    <span className="text-[10px] font-mono text-amber-300/90">{c.score}/100</span>
                  )}
                </div>
                <div className="truncate text-sm font-medium">{c.patient_name}</div>
                <div className="truncate text-[11px] text-muted-foreground">
                  Actual Dx: {c.diagnosis}
                </div>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link
                  to="/case/$mode/$caseSlug"
                  params={{ mode: c.mode, caseSlug: c.case_slug }}
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Retry
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
