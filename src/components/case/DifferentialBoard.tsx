// Differential board (Ward + Endless only).

import { useState } from "react";
import { Heart, Plus, X, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  candidates: string[];
  picks: string[];
  setPicks: (p: string[]) => void;
  reasoningNotes: string;
  setReasoningNotes: (n: string) => void;
  evidenceItems: { id: string; label: string; sourceTag: string }[];
  evidenceMap: Record<string, "support" | "oppose" | "neutral">;
  setEvidence: (id: string, v: "support" | "oppose" | "neutral") => void;
  workingDx: string | null;
  onSubmitDiagnosis: (dx: string) => void;
  disabled?: boolean;
}

export function DifferentialBoard({
  candidates,
  picks,
  setPicks,
  reasoningNotes,
  setReasoningNotes,
  evidenceItems,
  evidenceMap,
  setEvidence,
  workingDx,
  onSubmitDiagnosis,
  disabled,
}: Props) {
  const [query, setQuery] = useState("");
  const [customAdd, setCustomAdd] = useState("");

  const filtered = candidates.filter(
    (c) => c.toLowerCase().includes(query.toLowerCase()) && !picks.includes(c),
  );

  return (
    <div className="grid gap-4 md:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        <div className="rounded-lg border border-border bg-background/40 p-2">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search and add diseases to differential board…"
              className="flex-1 bg-transparent text-sm outline-none"
              disabled={disabled}
            />
          </div>
          {query && filtered.length > 0 && (
            <div className="mt-2 max-h-40 space-y-1 overflow-y-auto border-t border-border pt-2">
              {filtered.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setPicks([...picks, c]);
                    setQuery("");
                  }}
                  className="block w-full rounded px-2 py-1 text-left text-xs hover:bg-primary/10"
                >
                  + {c}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {picks.length === 0 && (
            <div className="col-span-full rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              Build your differential. Add 2–5 candidate diagnoses.
            </div>
          )}
          {picks.map((p) => {
            const isWorking = workingDx?.toLowerCase() === p.toLowerCase();
            return (
              <div
                key={p}
                className={cn(
                  "rounded-xl border bg-card p-3",
                  isWorking ? "border-rose-400/60 bg-rose-500/5" : "border-border",
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-medium">{p}</div>
                  <button
                    onClick={() => setPicks(picks.filter((x) => x !== p))}
                    className="text-muted-foreground hover:text-rose-400"
                    type="button"
                    disabled={disabled}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Button
                  size="sm"
                  variant={isWorking ? "default" : "outline"}
                  className="mt-2 w-full"
                  onClick={() => onSubmitDiagnosis(p)}
                  disabled={disabled}
                >
                  <Heart className={cn("h-3.5 w-3.5", isWorking && "fill-current")} />
                  {isWorking ? "Submitted as final" : "Submit as final dx"}
                </Button>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-border bg-card/50 p-3">
          <label className="mb-1 block text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Clinical Reasoning Notes
          </label>
          <textarea
            value={reasoningNotes}
            onChange={(e) => setReasoningNotes(e.target.value)}
            rows={3}
            disabled={disabled}
            placeholder="Why this dx? What's the strongest evidence?"
            className="w-full resize-none rounded-md border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-border bg-card/50 px-3 py-2 text-[10px] uppercase tracking-widest text-muted-foreground">
          <span>{picks.length} differentials</span>
          <span>•</span>
          <span>working dx: {workingDx ?? "—"}</span>
          <span className="ml-auto">Active session</span>
        </div>

        <div className="rounded-lg border border-dashed border-border p-2">
          <div className="flex items-center gap-2">
            <input
              value={customAdd}
              onChange={(e) => setCustomAdd(e.target.value)}
              placeholder="Custom diagnosis…"
              className="flex-1 bg-transparent text-sm outline-none"
              disabled={disabled}
            />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                const v = customAdd.trim();
                if (!v) return;
                setPicks([...picks, v]);
                setCustomAdd("");
              }}
              disabled={disabled}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <aside className="space-y-2 rounded-xl border border-border bg-card/40 p-3">
        <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Evidence Harvester Pool
        </div>
        <p className="text-[10px] text-muted-foreground">
          Tag each finding against your working differential.
        </p>
        <ul className="mt-1 max-h-[28rem] space-y-1.5 overflow-y-auto">
          {evidenceItems.length === 0 && (
            <li className="rounded border border-dashed border-border p-3 text-center text-[10px] text-muted-foreground">
              Findings will appear here as you investigate.
            </li>
          )}
          {evidenceItems.map((it) => {
            const v = evidenceMap[it.id] ?? "neutral";
            return (
              <li key={it.id} className="rounded-lg border border-border bg-background/40 p-2">
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  {it.sourceTag}
                </div>
                <div className="line-clamp-2 text-xs">{it.label}</div>
                <div className="mt-1.5 grid grid-cols-3 gap-1">
                  {(["support", "oppose", "neutral"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setEvidence(it.id, opt)}
                      className={cn(
                        "rounded border px-1 py-0.5 text-[9px] uppercase tracking-widest transition",
                        v === opt
                          ? opt === "support"
                            ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                            : opt === "oppose"
                              ? "border-rose-500/50 bg-rose-500/15 text-rose-300"
                              : "border-border bg-muted text-muted-foreground"
                          : "border-border text-muted-foreground hover:bg-muted/50",
                      )}
                      disabled={disabled}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      </aside>
    </div>
  );
}
