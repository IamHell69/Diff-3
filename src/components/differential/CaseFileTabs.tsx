import { useState, type ReactNode } from "react";
import { ClipboardList, MessageCircle, Stethoscope, FlaskConical, BrainCircuit, Pill } from "lucide-react";
import { cn } from "@/lib/utils";

export type CaseTab = "intake" | "interview" | "exam" | "diagnostics" | "differential" | "treatment";

const TABS: { id: CaseTab; label: string; icon: typeof ClipboardList }[] = [
  { id: "intake", label: "Intake File", icon: ClipboardList },
  { id: "interview", label: "Interview", icon: MessageCircle },
  { id: "exam", label: "Bedside Exam", icon: Stethoscope },
  { id: "diagnostics", label: "Diagnostics & Labs", icon: FlaskConical },
  { id: "differential", label: "Differential Board", icon: BrainCircuit },
  { id: "treatment", label: "Treatment", icon: Pill },
];

interface CaseFileTabsProps {
  defaultTab?: CaseTab;
  renderTab: (tab: CaseTab) => ReactNode;
}

export function CaseFileTabs({ defaultTab = "intake", renderTab }: CaseFileTabsProps) {
  const [active, setActive] = useState<CaseTab>(defaultTab);

  return (
    <div className="rounded-2xl border border-border bg-card/50">
      <div
        className="flex items-center gap-1 overflow-x-auto border-b border-border px-2"
        role="tablist"
      >
        {TABS.map((t) => {
          const Icon = t.icon;
          const isActive = active === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActive(t.id)}
              className={cn(
                "relative flex shrink-0 items-center gap-1.5 px-3 py-3 text-xs font-medium uppercase tracking-wider transition-colors",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
              {isActive && (
                <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary" />
              )}
            </button>
          );
        })}
      </div>

      <div className="p-5">{renderTab(active)}</div>
    </div>
  );
}
