// Bedside exam panel — 5 systems accordion + per-sub-exam reveal.

import { useState } from "react";
import { ChevronDown, Stethoscope, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EXAM_SYSTEMS, TOTAL_EXAM_COUNT, type ExamSubItem } from "@/lib/exam-catalog";
import type { ExamReveal } from "@/lib/case-session";
import { cn } from "@/lib/utils";

interface Props {
  exams: ExamReveal[];
  onPerform: (item: { slug: string; system: string; label: string; durationMin: number; technique: string }) => void;
  disabled?: boolean;
}

const TECHNIQUE_TONE: Record<string, string> = {
  INSPECTION: "text-sky-400 border-sky-500/30 bg-sky-500/10",
  PALPATION: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  PERCUSSION: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  AUSCULTATION: "text-violet-400 border-violet-500/30 bg-violet-500/10",
};

export function ExamPanel({ exams, onPerform, disabled }: Props) {
  const [openKey, setOpenKey] = useState<string | null>("general");
  const revealedSet = new Set(exams.map((e) => e.slug));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between px-1 text-[10px] uppercase tracking-widest text-muted-foreground">
        <span>Bedside Examination — 5 systems</span>
        <span>
          {exams.length} / {TOTAL_EXAM_COUNT} performed
        </span>
      </div>

      {EXAM_SYSTEMS.map((sys) => {
        const open = openKey === sys.key;
        const done = sys.items.filter((i) => revealedSet.has(i.slug)).length;
        return (
          <div key={sys.key} className="rounded-xl border border-border bg-card/50">
            <button
              type="button"
              onClick={() => setOpenKey(open ? null : sys.key)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
            >
              <div className="flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold">{sys.label}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  {done} / {sys.items.length}
                </span>
                <ChevronDown
                  className={cn("h-4 w-4 transition", open && "rotate-180 text-primary")}
                />
              </div>
            </button>
            {open && (
              <div className="border-t border-border p-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  {sys.items.map((it) => (
                    <ExamRow
                      key={it.slug}
                      item={it}
                      system={sys.label}
                      revealed={exams.find((e) => e.slug === it.slug)}
                      onPerform={() =>
                        onPerform({
                          slug: it.slug,
                          system: sys.label,
                          label: it.label,
                          durationMin: it.durationMin,
                          technique: it.technique,
                        })
                      }
                      disabled={disabled}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ExamRow({
  item,
  system,
  revealed,
  onPerform,
  disabled,
}: {
  item: ExamSubItem;
  system: string;
  revealed: ExamReveal | undefined;
  onPerform: () => void;
  disabled?: boolean;
}) {
  void system;
  const tone = TECHNIQUE_TONE[item.technique];
  return (
    <div className="rounded-lg border border-border bg-background/40 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-medium">{item.label}</div>
          <div className="mt-1 flex items-center gap-1.5">
            <span
              className={cn(
                "rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-widest",
                tone,
              )}
            >
              {item.technique}
            </span>
            <span className="text-[10px] text-muted-foreground">{item.durationMin}m</span>
          </div>
        </div>
        {revealed ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-emerald-400">
            <CheckCircle2 className="h-3 w-3" /> Done
          </span>
        ) : (
          <Button size="sm" variant="outline" onClick={onPerform} disabled={disabled}>
            Perform ({item.durationMin}m)
          </Button>
        )}
      </div>
      {revealed && (
        <div
          className={cn(
            "mt-2 rounded-md border-l-4 px-3 py-2 text-sm font-semibold leading-snug shadow-sm",
            revealed.abnormal
              ? "border-amber-500 bg-amber-100 text-amber-950 dark:bg-amber-500/25 dark:text-amber-50"
              : "border-emerald-500 bg-emerald-100 text-emerald-950 dark:bg-emerald-500/25 dark:text-emerald-50",
          )}
        >
          {revealed.finding}
        </div>
      )}
    </div>
  );
}
