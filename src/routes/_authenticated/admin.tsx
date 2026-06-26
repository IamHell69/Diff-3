import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Mail, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { listFeedback, getAnalyticsSummary } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminPage,
});

type FeedbackRow = {
  id: string;
  category: string;
  message: string;
  email: string | null;
  page_path: string | null;
  os: string | null;
  screen_size: string | null;
  app_version: string | null;
  created_at: string;
};

type Summary = Awaited<ReturnType<typeof getAnalyticsSummary>>;

function AdminPage() {
  const fetchFb = useServerFn(listFeedback);
  const fetchAn = useServerFn(getAnalyticsSummary);
  const [feedback, setFeedback] = useState<FeedbackRow[] | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [fb, an] = await Promise.all([fetchFb(), fetchAn()]);
      setFeedback(fb as FeedbackRow[]);
      setSummary(an);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (error === "Forbidden") {
    return (
      <div className="mx-auto max-w-2xl p-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-400" /> Admin only
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>This page is restricted to admins. Ask the project owner to grant you the <code>admin</code> role.</p>
            <Button variant="outline" asChild><Link to="/dashboard"><ArrowLeft className="h-4 w-4" /> Back</Link></Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const avgSession = summary ? Math.round(summary.avgSessionMs / 1000) : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Admin · Inbox & Analytics</h1>
          <p className="text-sm text-muted-foreground">Feedback also opens in your mail app addressed to helliam74@gmail.com.</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {error && error !== "Forbidden" && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
      )}

      <Tabs defaultValue="feedback">
        <TabsList>
          <TabsTrigger value="feedback">Feedback ({feedback?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="feedback" className="space-y-3">
          {(feedback ?? []).map((row) => (
            <Card key={row.id}>
              <CardContent className="space-y-2 p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <Badge variant="secondary">{row.category}</Badge>
                  <span className="text-muted-foreground">{new Date(row.created_at).toLocaleString()}</span>
                  {row.page_path && <span className="text-muted-foreground">· {row.page_path}</span>}
                  {row.os && <span className="text-muted-foreground">· {row.os}</span>}
                  {row.screen_size && <span className="text-muted-foreground">· {row.screen_size}</span>}
                  {row.app_version && <span className="text-muted-foreground">· v{row.app_version}</span>}
                </div>
                <p className="whitespace-pre-wrap text-sm">{row.message}</p>
                {row.email && (
                  <Button variant="outline" size="sm" asChild>
                    <a href={`mailto:${row.email}?subject=${encodeURIComponent("Re: your Differential feedback")}`}>
                      <Mail className="h-4 w-4" /> Reply to {row.email}
                    </a>
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
          {feedback && feedback.length === 0 && (
            <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">No feedback yet.</CardContent></Card>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          {summary && (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <Stat label="Events (30d)" value={summary.totalEvents.toLocaleString()} />
                <Stat label="Unique sessions" value={summary.uniqueSessions.toLocaleString()} />
                <Stat label="Avg session" value={`${avgSession}s`} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <RankCard title="Top events" rows={summary.topEvents} />
                <RankCard title="Top pages" rows={summary.topPaths} />
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
        <div className="mt-1 text-2xl font-semibold">{value}</div>
      </CardContent>
    </Card>
  );
}

function RankCard({ title, rows }: { title: string; rows: { key: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-sm">{title}</CardTitle></CardHeader>
      <CardContent className="space-y-1.5">
        {rows.length === 0 && <div className="text-xs text-muted-foreground">No data yet.</div>}
        {rows.map((r) => (
          <div key={r.key} className="space-y-0.5">
            <div className="flex justify-between text-xs">
              <span className="truncate pr-2 font-mono">{r.key}</span>
              <span className="tabular-nums text-muted-foreground">{r.count}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded bg-muted">
              <div className="h-full bg-sky-500" style={{ width: `${(r.count / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
