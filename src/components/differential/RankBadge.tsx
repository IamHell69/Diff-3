import { Stethoscope } from "lucide-react";
import { RANK_LABELS, type PlayerRank } from "@/lib/differential";
import { cn } from "@/lib/utils";

interface RankBadgeProps {
  rank: PlayerRank;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function RankBadge({ rank, className, size = "md" }: RankBadgeProps) {
  const sizes = {
    sm: "text-xs px-2 py-0.5 gap-1",
    md: "text-sm px-3 py-1 gap-1.5",
    lg: "text-base px-4 py-1.5 gap-2",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border border-primary/20 bg-primary/10 font-medium text-primary",
        sizes[size],
        className,
      )}
    >
      <Stethoscope className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} />
      {RANK_LABELS[rank]}
    </span>
  );
}
