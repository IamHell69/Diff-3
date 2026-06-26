// Investigations panel — catalog of ~40 tests grouped by category.

import { useMemo } from "react";
import { FlaskConical, Hourglass, IndianRupee, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { INVESTIGATIONS, REFERENCE_RANGES } from "@/lib/investigations";
import type { InvestigationOrder } from "@/lib/case-session";
import { cn } from "@/lib/utils";

interface Props {
  orders: InvestigationOrder[];
  currentMin: number;
  onOrder: (slug: string) => void;
  disabled?: boolean;
}

export function InvestigationsPanel({ orders, currentMin, onOrder, disabled }: Props) {
  const grouped = useMemo(() => {
    const map = new Map<string, typeof INVESTIGATIONS>();
    for (const inv of INVESTIGATIONS) {
      const list = map.get(inv.category) ?? [];
      list.push(inv);
      map.set(inv.category, list);
    }
    return Array.from(map.entries());
  }, []);

  const orderedMap = new Map(orders.map((o) => [o.slug, o]));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1 text-[10px] uppercase tracking-widest text-muted-foreground">
        <span>Investigations Catalog — {INVESTIGATIONS.length} tests</span>
        <span>{orders.length} ordered</span>
      </div>
      {grouped.map(([cat, list]) => (
        <div key={cat} className="rounded-xl border border-border bg-card/40">
          <div className="border-b border-border px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            {cat}
          </div>
          <div className="grid gap-2 p-3 sm:grid-cols-2">
            {list.map((inv) => {
              const order = orderedMap.get(inv.slug);
              const resultIn = order ? Math.max(0, order.resultAtMin - currentMin) : 0;
              const ready = order && currentMin >= order.resultAtMin;
              return (
                <div
                  key={inv.slug}
                  className={cn(
                    "rounded-lg border bg-background/40 p-3",
                    order ? "border-primary/40" : "border-border",
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <FlaskConical className="h-3.5 w-3.5 text-primary" />
                        <span className="text-sm font-medium">{inv.name}</span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{inv.description}</p>
                      <div className="mt-1.5 flex items-center gap-3 text-[10px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Hourglass className="h-3 w-3" /> {inv.estMinutes}m
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <IndianRupee className="h-3 w-3" />
                          {inv.costInr}
                        </span>
                      </div>
                    </div>
                    {!order && (
                      <Button size="sm" variant="outline" onClick={() => onOrder(inv.slug)} disabled={disabled}>
                        Order
                      </Button>
                    )}
                    {order && !ready && (
                      <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-amber-300">
                        In {resultIn}m
                      </span>
                    )}
                    {ready && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" /> Result
                      </span>
                    )}
                  </div>
                  {ready && (
                    <div
                      className={cn(
                        "mt-2 space-y-1 rounded border px-2 py-1.5 text-xs",
                        order.abnormal
                          ? "border-amber-500/40 bg-amber-500/5 text-amber-200"
                          : "border-emerald-500/30 bg-emerald-500/5 text-emerald-200",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium">{order.result}</span>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-widest",
                            order.abnormal
                              ? "bg-amber-500/20 text-amber-200"
                              : "bg-emerald-500/20 text-emerald-200",
                          )}
                        >
                          {order.abnormal ? "Abnormal" : "Normal"}
                        </span>
                      </div>
                      {REFERENCE_RANGES[inv.slug] && (
                        <div className="text-[10px] text-muted-foreground">
                          Ref: {REFERENCE_RANGES[inv.slug].range}
                          {REFERENCE_RANGES[inv.slug].unit ? ` · ${REFERENCE_RANGES[inv.slug].unit}` : ""}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
