import type { Vitals } from "@/lib/cases";
import { toneFor } from "@/lib/cases";
import { cn } from "@/lib/utils";

interface VitalsTilesProps {
  vitals: Vitals;
  className?: string;
}

const TONE_CLASSES: Record<"ok" | "warn" | "crit", string> = {
  ok: "text-emerald-500 dark:text-emerald-400",
  warn: "text-amber-500 dark:text-amber-400",
  crit: "text-rose-500 dark:text-rose-400",
};

interface Tile {
  label: string;
  unit: string;
  value: string;
  tone: "ok" | "warn" | "crit";
}

export function VitalsTiles({ vitals, className }: VitalsTilesProps) {
  const tiles: Tile[] = [
    {
      label: "TEMP",
      unit: "°C",
      value: vitals.temp_c.toFixed(1),
      tone: toneFor("temp_c", vitals.temp_c),
    },
    { label: "HR", unit: "bpm", value: String(vitals.hr), tone: toneFor("hr", vitals.hr) },
    {
      label: "BP",
      unit: "mmHg",
      value: `${vitals.bp_sys}/${vitals.bp_dia}`,
      tone: toneFor("bp_sys", vitals.bp_sys),
    },
    {
      label: "SpO₂",
      unit: "%",
      value: String(vitals.spo2),
      tone: toneFor("spo2", vitals.spo2),
    },
    { label: "RR", unit: "/min", value: String(vitals.rr), tone: toneFor("rr", vitals.rr) },
  ];

  return (
    <div className={cn("grid grid-cols-2 gap-2 sm:grid-cols-5", className)}>
      {tiles.map((t) => (
        <div
          key={t.label}
          className="rounded-xl border border-border bg-card/50 px-3 py-2 text-center"
        >
          <div className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
            {t.label}
          </div>
          <div className={cn("mt-1 font-mono text-xl font-semibold tabular-nums", TONE_CLASSES[t.tone])}>
            {t.value}
          </div>
          <div className="text-[10px] text-muted-foreground">{t.unit}</div>
        </div>
      ))}
    </div>
  );
}
