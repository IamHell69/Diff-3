import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Award, BarChart3, GraduationCap, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RankBadge } from "@/components/differential/RankBadge";
import { XPBar } from "@/components/differential/XPBar";
import { useProfile } from "@/hooks/useProfile";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Profile — Differential" },
      { name: "description", content: "Your rank, competencies, and stats." },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { data: profile, isLoading } = useProfile();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Back to hospital
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="text-2xl">
                {isLoading ? <Skeleton className="h-7 w-44" /> : profile?.display_name || "Doctor"}
              </CardTitle>
              {profile?.email && (
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Mail className="h-3.5 w-3.5" />
                  {profile.email}
                </p>
              )}
              {profile?.is_guest && (
                <p className="mt-1 text-xs text-warning-foreground/80">
                  Guest account — sign in with email or Google to keep your progress across devices.
                </p>
              )}
            </div>
            {profile && <RankBadge rank={profile.rank} size="lg" />}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {profile ? <XPBar rank={profile.rank} xp={profile.xp} /> : <Skeleton className="h-10 w-full" />}

          <div className="grid gap-3 sm:grid-cols-3">
            <Stat icon={GraduationCap} label="Total XP" value={profile?.xp ?? 0} />
            <Stat
              icon={BarChart3}
              label="Modes unlocked"
              value={profile?.unlocked_modes.length ?? 0}
            />
            <Stat icon={Award} label="Achievements" value={0} />
          </div>

          <div className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
            Competencies and case statistics appear here once you start treating patients.
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Award;
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
        <Icon className="h-4 w-4" />
      </div>
      <div className="text-2xl font-semibold tracking-tight">{value}</div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}
