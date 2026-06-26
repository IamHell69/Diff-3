import { rankProgress, RANK_LABELS, type PlayerRank } from "@/lib/differential";

interface XPBarProps {
  rank: PlayerRank;
  xp: number;
}

export function XPBar({ rank, xp }: XPBarProps) {
  const p = rankProgress(rank, xp);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-medium text-foreground">
          {p.next ? `Progress to ${RANK_LABELS[p.next]}` : "Fully qualified"}
        </span>
        <span>
          {p.next ? `${p.current.toLocaleString()} / ${p.needed.toLocaleString()} XP` : `${xp.toLocaleString()} XP`}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${p.percent}%` }}
        />
      </div>
    </div>
  );
}
