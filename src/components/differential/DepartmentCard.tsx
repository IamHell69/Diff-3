import { Link } from "@tanstack/react-router";
import { Infinity as InfinityIcon, Lock, Moon, Siren, Stethoscope } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RANK_LABELS, type DepartmentMeta } from "@/lib/differential";
import { cn } from "@/lib/utils";

const ICONS = {
  stethoscope: Stethoscope,
  siren: Siren,
  moon: Moon,
  infinity: InfinityIcon,
};

const ROUTES = {
  student_ward: "/ward",
  emergency_department: "/ed",
  night_shift: "/night",
  endless_shift: "/endless",
} as const;

interface DepartmentCardProps {
  department: DepartmentMeta;
  unlocked: boolean;
}

export function DepartmentCard({ department, unlocked }: DepartmentCardProps) {
  const Icon = ICONS[department.icon];
  const to = ROUTES[department.mode];

  const inner = (
    <Card
      className={cn(
        "group relative h-full overflow-hidden transition-all duration-300",
        unlocked
          ? "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5"
          : "opacity-60",
      )}
    >
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-1 bg-gradient-to-r transition-opacity",
          unlocked ? "from-primary/80 to-primary/30" : "from-muted to-muted",
        )}
      />
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
            {unlocked ? <Icon className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
          </div>
          {!unlocked && (
            <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
              Requires {RANK_LABELS[department.requiredRank]}
            </Badge>
          )}
        </div>
        <CardTitle className="mt-3 text-lg">{department.name}</CardTitle>
        <CardDescription className="font-medium text-foreground/70">
          {department.tagline}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-relaxed text-muted-foreground">{department.description}</p>
      </CardContent>
    </Card>
  );

  if (!unlocked) return inner;
  return (
    <Link to={to} className="block h-full">
      {inner}
    </Link>
  );
}
