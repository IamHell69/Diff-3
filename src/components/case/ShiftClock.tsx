// Top-of-workstation shift clock. Renders MM:SS for ward/endless,
// HH:MM real-clock for ED, HH:MM 22:00→08:00 for night.

import { Clock } from "lucide-react";
import type { ModeKey } from "@/lib/cases";
import { cn } from "@/lib/utils";

export function ShiftClock({
  mode,
  gameMinutes,
  outcome,
}: {
  mode: ModeKey;
  gameMinutes: number;
  outcome: "in_progress" | "survived" | "stabilised" | "deceased";
}) {
  const dead = outcome === "deceased";
  let display = "";
  let sub = "";

  if (mode === "night") {
    // 22:00 + gameMinutes mod 600 (10h)
    const start = 22 * 60;
    const total = (start + Math.floor(gameMinutes)) % (24 * 60);
    const hh = Math.floor(total / 60)
      .toString()
      .padStart(2, "0");
    const mm = (total % 60).toString().padStart(2, "0");
    display = `${hh}:${mm}`;
    sub = "Night shift";
  } else if (mode === "ed") {
    const m = Math.floor(gameMinutes);
    const s = Math.floor((gameMinutes - m) * 60);
    display = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    sub = "Resus clock";
  } else {
    const m = Math.floor(gameMinutes);
    display = `${m} min`;
    sub = mode === "ward" ? "Ward round" : "Endless";
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1",
        dead
          ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
      )}
    >
      <Clock className="h-3.5 w-3.5" />
      <span className="font-mono text-sm font-semibold tabular-nums">{display}</span>
      <span className="text-[10px] uppercase tracking-widest opacity-70">{sub}</span>
    </div>
  );
}
