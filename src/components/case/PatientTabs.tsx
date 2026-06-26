// Browser-tab style patient strip for ED + Night.

import { Circle, Skull } from "lucide-react";
import { PatientPortrait } from "@/components/differential/PatientPortrait";
import type { Stage } from "@/lib/telemetry";
import { cn } from "@/lib/utils";

export interface PatientTabItem {
  caseSlug: string;
  patientName: string;
  age: number;
  sex: "M" | "F" | "X";
  portraitSeed: string;
  stage: Stage;
  outcome: "in_progress" | "survived" | "stabilised" | "deceased";
}

const STATUS_LABEL: Record<Stage, string> = {
  stable: "Stable",
  worsening: "Deteriorating",
  critical: "Critical",
  unstable: "Critical",
  deceased: "Deceased",
};

const STATUS_TONE: Record<Stage, string> = {
  stable: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  worsening: "border-amber-500/50 bg-amber-500/10 text-amber-300",
  critical: "border-orange-500/50 bg-orange-500/15 text-orange-300 animate-pulse",
  unstable: "border-rose-500/60 bg-rose-500/15 text-rose-300 animate-pulse",
  deceased: "border-rose-600/40 bg-rose-600/10 text-rose-400",
};

export function PatientTabs({
  patients,
  activeSlug,
  onSelect,
}: {
  patients: PatientTabItem[];
  activeSlug: string | null;
  onSelect: (slug: string) => void;
}) {
  return (
    <div className="flex items-end gap-1 overflow-x-auto border-b border-border pb-0">
      {patients.map((p) => {
        const active = activeSlug === p.caseSlug;
        const dead = p.outcome === "deceased" || p.stage === "deceased";
        const label = dead ? "Deceased" : STATUS_LABEL[p.stage];
        const tone = dead ? STATUS_TONE.deceased : STATUS_TONE[p.stage];
        return (
          <button
            key={p.caseSlug}
            type="button"
            onClick={() => onSelect(p.caseSlug)}
            className={cn(
              "group relative flex shrink-0 items-center gap-2 rounded-t-xl border border-b-0 px-3 py-2 transition-all",
              active
                ? "border-border bg-card -mb-px"
                : "border-transparent bg-background/40 hover:bg-card/60",
            )}
          >
            <div className="relative">
              <PatientPortrait seed={p.portraitSeed} sex={p.sex} size={28} />
              {dead && (
                <Skull className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-background text-rose-500" />
              )}
            </div>
            <div className="min-w-0 text-left">
              <div
                className={cn(
                  "truncate text-xs font-semibold",
                  dead && "line-through opacity-70",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {p.patientName}
              </div>
              <div className="text-[9px] uppercase tracking-widest text-muted-foreground">
                {p.age}
                {p.sex.toLowerCase()}
              </div>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-widest",
                tone,
              )}
            >
              <Circle className="h-1.5 w-1.5 fill-current" />
              {label}
            </span>
            {active && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />}
          </button>
        );
      })}
    </div>
  );
}
