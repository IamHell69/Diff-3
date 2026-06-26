// Action log — sticky right rail / collapsible panel.

import { Clock, AlertOctagon, Stethoscope, FlaskConical, Pill, ListChecks, Brain, FileSignature, MapPin } from "lucide-react";
import type { ActionLogEntry } from "@/lib/case-session";
import { cn } from "@/lib/utils";

const ICONS: Record<ActionLogEntry["type"], typeof Clock> = {
  history: FileSignature,
  exam: Stethoscope,
  investigation: FlaskConical,
  treatment: Pill,
  differential: Brain,
  disposition: MapPin,
  referral: ListChecks,
  diagnosis: AlertOctagon,
  system: Clock,
};

const TONE: Record<ActionLogEntry["type"], string> = {
  history: "text-sky-400",
  exam: "text-violet-400",
  investigation: "text-amber-400",
  treatment: "text-emerald-400",
  differential: "text-fuchsia-400",
  disposition: "text-cyan-400",
  referral: "text-orange-400",
  diagnosis: "text-rose-400",
  system: "text-muted-foreground",
};

function fmt(min: number) {
  const m = Math.floor(min);
  return `+${m}m`;
}

export function ActionLog({ entries }: { entries: ActionLogEntry[] }) {
  return (
    <div className="rounded-2xl border border-border bg-card/50">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Clinical Activity Audit
        </div>
        <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{entries.length} events</div>
      </div>
      <ul className="max-h-[420px] divide-y divide-border/60 overflow-y-auto px-1 py-1 text-sm">
        {entries.length === 0 && (
          <li className="px-4 py-6 text-center text-xs text-muted-foreground">No actions yet.</li>
        )}
        {[...entries].reverse().map((e) => {
          const Icon = ICONS[e.type];
          return (
            <li key={e.id} className="grid grid-cols-[24px_1fr_auto] items-start gap-2 px-3 py-2">
              <Icon className={cn("mt-0.5 h-4 w-4", TONE[e.type])} />
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold uppercase tracking-widest text-muted-foreground">{e.type}</div>
                <div className="truncate text-sm font-medium">{e.title}</div>
                {e.detail && <div className="text-xs text-muted-foreground">{e.detail}</div>}
              </div>
              <div className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground">{fmt(e.atMin)}</div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
