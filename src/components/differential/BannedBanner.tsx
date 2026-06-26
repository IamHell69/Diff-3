import { ShieldAlert } from "lucide-react";
import { Card } from "@/components/ui/card";

export function BannedBanner({ banExpiresAt }: { banExpiresAt: string | null }) {
  const expires = banExpiresAt ? new Date(banExpiresAt) : null;
  const permanent = !expires;
  return (
    <Card className="border-red-500/50 bg-red-950/40 p-6 text-red-50">
      <div className="flex items-start gap-3">
        <ShieldAlert className="h-6 w-6 text-red-300 mt-0.5" />
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">AI access suspended</h3>
          <p className="text-sm text-red-100/90">
            Your account has been {permanent ? "permanently" : "temporarily"} restricted from AI features for violating Differential's clinical conduct policy.
          </p>
          {expires && (
            <p className="text-xs text-red-200/80">Access restored on {expires.toLocaleString()}.</p>
          )}
          <p className="text-xs text-red-200/80">
            To appeal, email <a className="underline" href="mailto:support@differential.app">support@differential.app</a>.
          </p>
        </div>
      </div>
    </Card>
  );
}
