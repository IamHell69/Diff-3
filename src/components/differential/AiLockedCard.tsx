// Empty state shown wherever an AI feature would render when the user
// hasn't supplied a Gemini API key.
import { Link } from "@tanstack/react-router";
import { KeyRound, Sparkles, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Props {
  feature: string;
  detail?: string;
  className?: string;
  compact?: boolean;
}

export function AiLockedCard({ feature, detail, className, compact }: Props) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-dashed border-sky-500/40 bg-sky-500/5 text-sm",
        compact ? "p-3" : "p-5",
        className,
      )}
    >
      <div className="flex items-center gap-2 text-sky-400">
        <Sparkles className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
        <div
          className={cn(
            "font-semibold uppercase tracking-widest",
            compact ? "text-[10px]" : "text-xs",
          )}
        >
          {feature} is locked
        </div>
      </div>
      <p className={cn("mt-2 text-muted-foreground", compact ? "text-xs" : "text-sm")}>
        {detail ??
          "AI features require your personal Google Gemini API key. The free tier covers most play sessions and nothing is billed to Differential."}
      </p>
      <div className={cn("mt-3 flex flex-wrap items-center gap-2", compact && "mt-2")}>
        <Button asChild size={compact ? "sm" : "default"}>
          <Link to="/settings" hash="ai-provider">
            <KeyRound className="h-4 w-4" /> Add your Gemini key
          </Link>
        </Button>
        <Button asChild variant="ghost" size={compact ? "sm" : "default"}>
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noreferrer noopener"
          >
            Get a free key <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Button>
      </div>
    </div>
  );
}
