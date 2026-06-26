// Live triage queue panel for ED + Night shifts.
// Shows waiting patients sorted by triage category, with wait time and pill.

import { Link } from "@tanstack/react-router";
import { Clock, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PatientPortrait } from "@/components/differential/PatientPortrait";
import { triageDot, triageLabel, triageRank, triageText, type TriageCategory } from "@/lib/triage";
import type { ModeKey } from "@/lib/cases";
import { cn } from "@/lib/utils";

export interface QueueItem {
  caseSlug: string;
  patientName: string;
  age: number;
  sex: "M" | "F" | "X";
  portraitSeed: string;
  chiefComplaint: string;
  triage: TriageCategory;
  arrivedAtMs: number;
  status: "waiting" | "in_treatment" | "dispositioned" | "deferred";
  warning?: boolean;
}

interface Props {
  mode: ModeKey;
  items: QueueItem[];
  now: number;
}

function waitText(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return `${m}m ${s % 60}s`;
}

export function TriageQueue({ mode, items, now }: Props) {
  const waiting = [...items.filter((i) => i.status === "waiting" && now >= i.arrivedAtMs)]
    .sort((a, b) =>
      triageRank(a.triage) - triageRank(b.triage) || a.arrivedAtMs - b.arrivedAtMs,
    );
  const inbound = items.filter((i) => now < i.arrivedAtMs);

  const counts = waiting.reduce(
    (acc, i) => ({ ...acc, [i.triage]: (acc[i.triage] ?? 0) + 1 }),
    {} as Record<TriageCategory, number>,
  );

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between gap-2 text-sm">
          <span className="inline-flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            Triage queue
          </span>
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            {counts.red ?? 0} R · {counts.amber ?? 0} A · {counts.green ?? 0} G
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {waiting.length === 0 && inbound.length === 0 && (
          <p className="text-xs text-muted-foreground">Queue empty.</p>
        )}
        {waiting.map((p) => (
          <Link
            key={p.caseSlug}
            to="/case/$mode/$caseSlug"
            params={{ mode, caseSlug: p.caseSlug }}
            className={cn(
              "block rounded-xl border border-l-4 border-border bg-card/60 p-2 transition hover:bg-card",
              p.triage === "red" && "border-l-rose-500",
              p.triage === "amber" && "border-l-amber-500",
              p.triage === "green" && "border-l-emerald-500",
              p.warning && "ring-1 ring-rose-500/40",
            )}
          >
            <div className="flex items-center gap-2">
              <PatientPortrait seed={p.portraitSeed} sex={p.sex} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium">{p.patientName}</span>
                  <span className={cn("text-[9px] font-bold uppercase tracking-widest", triageText(p.triage))}>
                    <span className={cn("mr-1 inline-block h-1.5 w-1.5 rounded-full align-middle", triageDot(p.triage))} />
                    {triageLabel(p.triage)}
                  </span>
                </div>
                <div className="truncate text-[11px] text-muted-foreground">{p.chiefComplaint}</div>
                <div className="mt-0.5 flex items-center gap-1 text-[10px] text-muted-foreground">
                  <Clock className="h-3 w-3" /> waited {waitText(now - p.arrivedAtMs)}
                  {p.warning && <span className="ml-1 font-semibold text-rose-500">· deteriorating</span>}
                </div>
              </div>
            </div>
          </Link>
        ))}
        {inbound.length > 0 && (
          <div className="pt-1 text-[10px] uppercase tracking-widest text-muted-foreground">
            Inbound
          </div>
        )}
        {inbound.map((p) => {
          const eta = Math.ceil((p.arrivedAtMs - now) / 1000);
          return (
            <div
              key={p.caseSlug}
              className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-card/30 p-2 text-xs text-muted-foreground"
            >
              <span className="truncate">{p.chiefComplaint}</span>
              <span className="font-mono">ETA {eta}s</span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

export function EndShiftButton({ onEnd }: { onEnd: () => void }) {
  return (
    <Button variant="outline" size="sm" onClick={onEnd}>
      End shift now
    </Button>
  );
}
