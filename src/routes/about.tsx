import { createFileRoute, Link } from "@tanstack/react-router";
import { Heart, ArrowLeft, Stethoscope, Brain, Users2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Differential" },
      {
        name: "description",
        content:
          "Why we built Differential — closing the gap between memorising medicine and practicing clinical reasoning.",
      },
      { property: "og:title", content: "About Differential" },
      {
        property: "og:description",
        content:
          "Closing the gap between memorising medicine and practicing clinical reasoning.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <Heart className="h-7 w-7 text-rose-400" />
          <h1 className="text-3xl font-semibold tracking-tight">About Differential</h1>
        </div>

        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          We built Differential because there's a gap between memorising medicine and
          practising it. Textbooks teach disease. Wards teach decisions. Most students don't
          get enough of the second one until it's already real.
        </p>

        <p className="mt-4 text-base leading-relaxed text-muted-foreground">
          Differential is a clinical reasoning simulator. You take a history, examine the
          patient, order the right investigations, weigh a differential, prescribe treatment,
          and live with the consequences — guided by a consultant who gives you honest
          feedback at the end. It's the rehearsal we wish we'd had.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: Stethoscope,
              title: "Real reasoning",
              body: "Every choice has consequences. The vitals drift. Patients deteriorate.",
            },
            {
              icon: Brain,
              title: "Adaptive learning",
              body: "Your weak specialties surface. The tutor meets you where you are.",
            },
            {
              icon: Users2,
              title: "Built with clinicians",
              body: "Cases reviewed by doctors. Designed for medical students and junior doctors.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-border bg-card/60 p-5"
            >
              <f.icon className="h-5 w-5 text-sky-400" />
              <div className="mt-3 text-sm font-semibold">{f.title}</div>
              <p className="mt-1 text-xs text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-2xl border border-border bg-card/60 p-6">
          <h2 className="text-lg font-semibold">Our promise</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            We will never replace a teacher, a patient, or a real ward round. We just want to
            give you somewhere safe to think hard, fail fast, and come back sharper.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild size="sm">
              <Link to="/auth">Start a case</Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/privacy">Privacy</Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/terms">Terms</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
