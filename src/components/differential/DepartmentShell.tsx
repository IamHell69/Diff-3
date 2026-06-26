import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ReactNode } from "react";

interface DepartmentShellProps {
  name: string;
  tagline: string;
  description: string;
  tone?: "calm" | "alert" | "night" | "endless";
  children: ReactNode;
}

const TONES = {
  calm: "from-primary/15 via-primary/5 to-transparent",
  alert: "from-destructive/15 via-destructive/5 to-transparent",
  night: "from-indigo-500/15 via-primary/5 to-transparent",
  endless: "from-emerald-500/15 via-primary/5 to-transparent",
} as const;

export function DepartmentShell({
  name,
  tagline,
  description,
  tone = "calm",
  children,
}: DepartmentShellProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Back to hospital
          </Link>
        </Button>
      </div>

      <div className={`relative mb-8 overflow-hidden rounded-2xl border border-border bg-gradient-to-br ${TONES[tone]} p-8`}>
        <Badge variant="outline" className="mb-3 bg-background/60 text-[10px] uppercase tracking-widest">
          Department
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{name}</h1>
        <p className="mt-2 text-base font-medium text-foreground/80">{tagline}</p>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">{description}</p>
      </div>

      {children}
    </div>
  );
}

export function ComingSoonPanel({ items }: { items: string[] }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card/40 p-8 text-center">
      <div className="mx-auto max-w-md">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <span className="text-lg">·</span>
        </div>
        <h3 className="text-lg font-semibold tracking-tight">Doors open in the next phase</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          This department's exam rooms aren't staffed yet. Here's what's being prepared:
        </p>
        <ul className="mx-auto mt-5 max-w-sm space-y-2 text-left text-sm">
          {items.map((item) => (
            <li key={item} className="flex items-start gap-2 text-foreground/80">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
