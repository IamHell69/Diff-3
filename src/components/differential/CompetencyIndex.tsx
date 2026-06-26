import { Heart, Wind, Activity, Brain, Droplets, Stethoscope } from "lucide-react";
import { SPECIALTY_LABELS, type Specialty } from "@/lib/cases";
import { cn } from "@/lib/utils";

const ICONS: Record<Specialty, typeof Heart> = {
  cardiology: Heart,
  respiratory: Wind,
  gastrointestinal: Activity,
  neurology: Brain,
  endocrinology: Droplets,
  general: Stethoscope,
  emergency: Activity,
};

interface CompetencyIndexProps {
  byKey?: Record<string, { completed: number; correct: number }>;
}

const ORDER: Specialty[] = [
  "cardiology",
  "respiratory",
  "gastrointestinal",
  "neurology",
  "endocrinology",
  "general",
];

export function CompetencyIndex({ byKey = {} }: CompetencyIndexProps) {
  return (
    <section className="rounded-2xl border border-border bg-card/50 p-6">
      <header className="mb-4">
        <h2 className="text-lg font-semibold tracking-tight">Clinical Competency Index</h2>
        <p className="text-sm text-muted-foreground">
          Credentials level up as you complete cases in each specialty.
        </p>
      </header>

      <div className="grid gap-2 sm:grid-cols-2">
        {ORDER.map((sp) => {
          const Icon = ICONS[sp];
          const stat = byKey[sp] ?? { completed: 0, correct: 0 };
          const level = Math.floor(stat.completed / 3) + 1;
          const progress = ((stat.completed % 3) / 3) * 100;
          return (
            <div
              key={sp}
              className="flex items-center gap-3 rounded-xl border border-border bg-background/40 px-3 py-2.5"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <div className="truncate text-sm font-medium">{SPECIALTY_LABELS[sp]}</div>
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                    Lv {level}
                  </div>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full bg-primary transition-all")}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <div className="text-[10px] tabular-nums text-muted-foreground">
                    {stat.completed} case{stat.completed === 1 ? "" : "s"}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
