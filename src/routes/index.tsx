import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, Brain, HeartPulse, Stethoscope, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Differential — Clinical Reasoning Simulator" },
      {
        name: "description",
        content:
          "Interview patients, build differentials, prescribe treatment. Progress from Medical Student to Consultant in a realistic hospital simulator.",
      },
      { property: "og:title", content: "Differential — Clinical Reasoning Simulator" },
      {
        property: "og:description",
        content:
          "A realistic hospital simulator. Reason through real presentations. Save patients. Become a consultant.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <header className="border-b border-border/60">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Activity className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight">Differential</span>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/auth">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/auth">
                Start training <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,oklch(0.52_0.16_245/0.18),transparent_60%)]" />
        <div className="mx-auto max-w-6xl px-4 py-20 md:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              A realistic clinical simulator — not a quiz app
            </div>
            <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">
              There is a real patient.
              <br />
              <span className="text-primary">Depending on your decisions.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base text-muted-foreground md:text-lg">
              Differential drops you into the ward. Interview patients, examine, order
              investigations, build a differential, prescribe, and learn from a consultant who
              actually read your notes. Progress from Medical Student to Consultant.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg">
                <Link to="/auth">
                  Enter the hospital <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/auth">Continue as guest</Link>
              </Button>
            </div>
          </div>

          {/* Feature triplet */}
          <div className="mx-auto mt-20 grid max-w-4xl gap-4 md:grid-cols-3">
            {[
              {
                icon: Stethoscope,
                title: "Real presentations",
                body: "Cases begin with symptoms, never a specialty label. Same disease, different patient — never the same case twice.",
              },
              {
                icon: Brain,
                title: "Reason, don't recall",
                body: "Order investigations with realistic turnaround. Build your differential. Pick a treatment. Defend it.",
              },
              {
                icon: HeartPulse,
                title: "Consequences that matter",
                body: "Patients deteriorate. Missed diagnoses end shifts. Every promotion is earned.",
              },
            ].map(({ icon: Icon, title, body }) => (
              <div
                key={title}
                className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/30"
              >
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border/60 py-6">
        <div className="mx-auto max-w-6xl px-4 text-center text-xs text-muted-foreground">
          Differential is a training simulator. It is not a medical device and does not provide
          medical advice.
        </div>
      </footer>
    </div>
  );
}
