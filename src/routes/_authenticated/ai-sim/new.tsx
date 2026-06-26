// /ai-sim/new — pick difficulty + specialty, then start a session.

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { startAiSimSession } from "@/lib/ai-sim.functions";
import { getUserGeminiKey } from "@/lib/user-gemini";
import { useAiEnabled } from "@/lib/ai-availability";
import { AiLockedCard } from "@/components/differential/AiLockedCard";

export const Route = createFileRoute("/_authenticated/ai-sim/new")({
  head: () => ({ meta: [{ title: "New AI Patient — Differential" }] }),
  validateSearch: (s: Record<string, unknown>) => ({
    specialty: typeof s.specialty === "string" ? s.specialty : undefined,
  }),
  component: NewSim,
});

type Difficulty = "medical_student" | "intern" | "resident" | "consultant";

const LEVELS: { id: Difficulty; label: string; blurb: string }[] = [
  { id: "medical_student", label: "Medical Student", blurb: "Classic presentations, few distractions." },
  { id: "intern", label: "Intern", blurb: "Some misleading features, common diseases." },
  { id: "resident", label: "Resident", blurb: "Co-morbidities and atypical features." },
  { id: "consultant", label: "Consultant", blurb: "Rare presentations, diagnostic uncertainty." },
];

const SPECIALTIES = [
  { id: undefined, label: "Any" },
  { id: "cardiology", label: "Cardiology" },
  { id: "respiratory", label: "Respiratory" },
  { id: "endocrine", label: "Endocrine" },
  { id: "general_surgery", label: "Surgery" },
  { id: "neurology", label: "Neurology" },
] as const;

function NewSim() {
  const aiEnabled = useAiEnabled();
  const navigate = useNavigate();
  const startFn = useServerFn(startAiSimSession);
  const search = Route.useSearch();
  const [difficulty, setDifficulty] = useState<Difficulty>("intern");
  const [specialty, setSpecialty] = useState<string | undefined>(search.specialty);

  const startMut = useMutation({
    mutationFn: async () => {
      const userKey = getUserGeminiKey();
      if (!userKey) throw new Error("Add your Gemini API key in Settings first.");
      return startFn({ data: { difficulty, specialty, userKey } });
    },
    onSuccess: (session) => {
      navigate({ to: "/ai-sim/$sessionId", params: { sessionId: session.sessionId } });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to start session"),
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 text-muted-foreground">
        <Link to="/live"><ArrowLeft className="h-4 w-4" /> Live Patients</Link>
      </Button>
      <header className="mb-6">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-sky-400" />
          <h1 className="text-3xl font-semibold tracking-tight">New AI Patient</h1>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          A patient will be waiting in the bay. You'll only know their name, age, sex, and chief complaint. Everything else is yours to uncover.
        </p>
      </header>

      {!aiEnabled ? (
        <AiLockedCard feature="AI Clinical Simulator" />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Difficulty</CardTitle>
              <CardDescription>Sets case complexity, distractors, and time pressure.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {LEVELS.map((l) => {
                const active = difficulty === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setDifficulty(l.id)}
                    className={
                      "rounded-xl border p-3 text-left transition " +
                      (active
                        ? "border-primary bg-primary/5"
                        : "border-border bg-card/40 hover:border-primary/40")
                    }
                  >
                    <div className="text-sm font-semibold">{l.label}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{l.blurb}</div>
                  </button>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Specialty focus (optional)</CardTitle>
              <CardDescription>"Any" lets the engine sample across all available pools.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {SPECIALTIES.map((s) => {
                const active = specialty === s.id;
                return (
                  <Badge
                    key={s.label}
                    onClick={() => setSpecialty(s.id)}
                    variant={active ? "default" : "outline"}
                    className="cursor-pointer text-xs"
                  >
                    {s.label}
                  </Badge>
                );
              })}
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button onClick={() => startMut.mutate()} disabled={startMut.isPending} size="lg">
              {startMut.isPending ? (
                <><Loader2 className="h-4 w-4 animate-spin" /> Calling the patient…</>
              ) : (
                <>Walk into the room</>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
