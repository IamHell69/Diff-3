import { Clock } from "lucide-react";
import { formatDistanceToNow } from "@/lib/format-date";
import type { CaseAttemptRow } from "@/lib/cases";

interface ShiftAuditLogProps {
  attempts: CaseAttemptRow[];
}

export function ShiftAuditLog({ attempts }: ShiftAuditLogProps) {
  return (
    <section className="rounded-2xl border border-border bg-card/50 p-5">
      <header className="mb-3 flex items-center gap-2">
        <Clock className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold tracking-tight">Shift Audit Log</h3>
      </header>

      {attempts.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No cases on record yet. Your shift activity will appear here.
        </p>
      ) : (
        <ul className="space-y-2">
          {attempts.slice(0, 6).map((a) => (
            <li
              key={a.id}
              className="flex items-center justify-between border-l-2 border-border pl-2 text-xs"
            >
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">
                  {a.status === "completed"
                    ? a.diagnosis_correct
                      ? "Case completed — correct"
                      : "Case completed — incorrect"
                    : a.status === "abandoned"
                      ? "Case abandoned"
                      : "Case in progress"}
                </div>
                <div className="text-[10px] text-muted-foreground">
                  {formatDistanceToNow(a.started_at)} · +{a.xp_awarded} XP
                </div>
              </div>
              <span
                className={
                  "ml-2 h-1.5 w-1.5 shrink-0 rounded-full " +
                  (a.status === "completed" && a.diagnosis_correct
                    ? "bg-emerald-500"
                    : a.status === "completed"
                      ? "bg-rose-500"
                      : "bg-amber-500")
                }
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
