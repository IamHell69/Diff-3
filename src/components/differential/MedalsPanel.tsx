import { Award, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

interface Medal {
  key: string;
  title: string;
  description: string;
  unlocked: boolean;
}

interface MedalsPanelProps {
  medals?: Medal[];
}

const DEFAULTS: Omit<Medal, "unlocked">[] = [
  {
    key: "first_save",
    title: "First Patient Saved",
    description: "Successfully diagnosed and treated your first clinical case.",
  },
  {
    key: "perfect_shift",
    title: "Perfect Shift",
    description: "Complete a full shift with zero misdiagnoses.",
  },
  {
    key: "diagnostic_master",
    title: "Diagnostic Master",
    description: "Diagnose a critical case using minimal investigations.",
  },
  {
    key: "emergency_expert",
    title: "Emergency Expert",
    description: "Intervened successfully during an acute cardiac arrest.",
  },
];

export function MedalsPanel({ medals }: MedalsPanelProps) {
  const list: Medal[] =
    medals ?? DEFAULTS.map((m) => ({ ...m, unlocked: false }));

  return (
    <section className="rounded-2xl border border-border bg-card/50 p-5">
      <header className="mb-3 flex items-center gap-2">
        <Award className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold tracking-tight">Unlocked Medals</h3>
      </header>

      <ul className="space-y-2">
        {list.map((m) => (
          <li
            key={m.key}
            className={cn(
              "rounded-xl border p-3 transition-colors",
              m.unlocked
                ? "border-amber-500/30 bg-amber-500/5"
                : "border-border bg-background/30",
            )}
          >
            <div className="flex items-start gap-2">
              <div
                className={cn(
                  "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                  m.unlocked ? "bg-amber-500/15 text-amber-500" : "bg-muted text-muted-foreground",
                )}
              >
                {m.unlocked ? <Award className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold">{m.title}</div>
                <div className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                  {m.description}
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
