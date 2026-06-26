// Management panel — treatment checklist + surgical referral + disposition.
// In ED + Night this is the win condition; in Ward + Endless it's complementary.

import { useState } from "react";
import { Pill, Plus, Send, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DISPOSITIONS, SURGICAL_DEPARTMENTS } from "@/lib/exam-catalog";
import type { SurgicalReferral } from "@/lib/case-session";
import { cn } from "@/lib/utils";

const COMMON_TREATMENTS = [
  "IV fluids (NS)",
  "Supplemental oxygen",
  "Aspirin 300mg PO",
  "Clopidogrel 300mg PO",
  "GTN spray sublingual",
  "Morphine 5mg IV",
  "Nebulised salbutamol",
  "Nebulised ipratropium",
  "IV hydrocortisone 100mg",
  "IV ceftriaxone 2g",
  "IV piperacillin-tazobactam",
  "IV insulin infusion",
  "IV potassium replacement",
  "IV lorazepam 4mg",
  "tPA / thrombolysis",
  "Urgent PCI referral",
  "NG tube + PPI infusion",
  "Heparin infusion",
  "Adrenaline IM",
  "Activate code stroke",
];

interface Props {
  treatments: string[];
  toggleTreatment: (tx: string) => void;
  referral: SurgicalReferral | null;
  setReferral: (r: SurgicalReferral | null) => void;
  disposition: string | null;
  setDisposition: (d: string | null) => void;
  showDisposition: boolean; // ED + Night
  onFinalize: () => void;
  canFinalize: boolean;
  finalizeLabel: string;
  disabled?: boolean;
}

export function ManagementPanel({
  treatments,
  toggleTreatment,
  referral,
  setReferral,
  disposition,
  setDisposition,
  showDisposition,
  onFinalize,
  canFinalize,
  finalizeLabel,
  disabled,
}: Props) {
  const [custom, setCustom] = useState("");

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-card/50 p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          <Pill className="h-3 w-3" /> Treatments / Interventions
        </div>
        <div className="flex flex-wrap gap-1.5">
          {COMMON_TREATMENTS.map((tx) => {
            const active = treatments.includes(tx);
            return (
              <button
                key={tx}
                type="button"
                onClick={() => toggleTreatment(tx)}
                disabled={disabled}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-medium transition",
                  active
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                    : "border-border bg-background/40 hover:border-primary/40",
                )}
              >
                {tx}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-2">
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            placeholder="Custom treatment…"
            className="flex-1 rounded-md border border-border bg-background px-2 py-1 text-sm outline-none focus:border-primary"
            disabled={disabled}
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const v = custom.trim();
              if (!v) return;
              toggleTreatment(v);
              setCustom("");
            }}
            disabled={disabled}
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </Button>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card/50 p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          <Stethoscope className="h-3 w-3" /> Surgical Referral
        </div>
        <div className="flex items-center gap-3 text-sm">
          <label className="flex items-center gap-1.5">
            <input
              type="radio"
              checked={referral?.yes !== true}
              onChange={() => setReferral(null)}
              disabled={disabled}
            />
            Not required
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="radio"
              checked={referral?.yes === true}
              onChange={() => setReferral({ yes: true, dept: SURGICAL_DEPARTMENTS[0], reason: "" })}
              disabled={disabled}
            />
            Yes, refer to surgery
          </label>
        </div>
        {referral?.yes && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Department
              </label>
              <select
                value={referral.dept}
                onChange={(e) => setReferral({ ...referral, dept: e.target.value })}
                disabled={disabled}
                className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-primary"
              >
                {SURGICAL_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                Reason
              </label>
              <input
                value={referral.reason}
                onChange={(e) => setReferral({ ...referral, reason: e.target.value })}
                disabled={disabled}
                placeholder="e.g. acute abdomen — query appendicitis"
                className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>
        )}
      </section>

      {showDisposition && (
        <section className="rounded-xl border border-border bg-card/50 p-3">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Disposition
          </div>
          <div className="flex flex-wrap gap-2">
            {DISPOSITIONS.map((d) => {
              const active = disposition === d.key;
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setDisposition(d.key)}
                  disabled={disabled}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-sm font-medium transition",
                    active
                      ? "border-primary/50 bg-primary/10 text-primary"
                      : "border-border bg-background/40 hover:border-primary/40",
                  )}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <Button
        size="lg"
        className="w-full"
        onClick={onFinalize}
        disabled={!canFinalize || disabled}
      >
        <Send className="h-4 w-4" />
        {finalizeLabel}
      </Button>
    </div>
  );
}
