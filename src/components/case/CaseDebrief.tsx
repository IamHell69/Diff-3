// CaseDebrief — full-screen post-game report.

import { Link } from "@tanstack/react-router";
import {
  Award,
  CheckCircle2,
  XCircle,
  Skull,
  HeartPulse,
  ListChecks,
  Activity,
  RefreshCcw,
  Home,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ConsultantSignout } from "@/lib/cases.functions";
import type { CaseSessionState } from "@/lib/case-session";
import { STAGE_NARRATIVE } from "@/lib/telemetry";
import { displaySpecialty, MODE_LABELS, type ModeKey } from "@/lib/cases";
import { cn } from "@/lib/utils";
import { TeachingCardPanel } from "./TeachingCardPanel";
import { BookmarkButton } from "./BookmarkButton";
import { AiLockedCard } from "@/components/differential/AiLockedCard";


interface Props {
  signout: ConsultantSignout;
  session: CaseSessionState;
  mode: ModeKey;
  caseSlug: string;
  specialty: string;
  patientName: string;
  patientAge: number;
  patientSex: "M" | "F" | "X";
  onPlayAgain: () => void;
  nextHref: string;
}

export function CaseDebrief({
  signout,
  session,
  mode,
  caseSlug,
  specialty,
  patientName,
  patientAge,
  patientSex,
  onPlayAgain,
  nextHref,
}: Props) {
  const died = session.outcome === "deceased";
  const correct = signout.correct;
  const grade = died ? "F" : signout.score >= 85 ? "A" : signout.score >= 70 ? "B" : signout.score >= 55 ? "C" : "D";

  const correctActions = buildCorrectActions(session, signout);
  const errors = buildErrors(session, signout, died);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* Banner */}
      <div
        className={cn(
          "relative overflow-hidden rounded-3xl border p-6 sm:p-8",
          died
            ? "border-rose-500/40 bg-gradient-to-br from-rose-950 via-background to-background"
            : correct
              ? "border-emerald-500/40 bg-gradient-to-br from-emerald-950/40 via-background to-background"
              : "border-amber-500/40 bg-gradient-to-br from-amber-950/30 via-background to-background",
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              {MODE_LABELS[mode]} · Case Debrief
            </div>
            <h1
              className={cn(
                "mt-1 text-3xl font-bold tracking-tight sm:text-4xl",
                died ? "text-rose-300" : correct ? "text-emerald-300" : "text-amber-300",
              )}
            >
              {died
                ? "Patient deceased."
                : correct
                  ? "Diagnosis confirmed."
                  : "Diagnosis missed."}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {patientName} · {patientAge}
              {patientSex.toLowerCase()} · {displaySpecialty(specialty)}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Grade</div>
              <div
                className={cn(
                  "text-4xl font-bold leading-none",
                  died ? "text-rose-400" : grade === "A" ? "text-emerald-400" : grade === "B" ? "text-sky-400" : grade === "C" ? "text-amber-400" : "text-rose-400",
                )}
              >
                {grade}
              </div>
            </div>
            <div className="text-center">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Score</div>
              <div className="text-2xl font-bold tabular-nums">{signout.score}</div>
            </div>
            <div className="text-center">
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">XP</div>
              <div className="inline-flex items-center gap-1 text-2xl font-bold tabular-nums text-primary">
                <Award className="h-5 w-5" /> +{signout.xpAwarded}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <KV
            icon={died ? <Skull className="h-4 w-4" /> : <HeartPulse className="h-4 w-4" />}
            label="Outcome"
            value={died ? "Deceased" : session.outcome === "stabilised" ? "Stabilised" : correct ? "Survived" : "Survived (misdiagnosis)"}
            tone={died ? "rose" : correct ? "emerald" : "amber"}
          />
          <KV
            icon={<Activity className="h-4 w-4" />}
            label="Working Dx"
            value={session.finalDiagnosis ?? "—"}
            tone={correct ? "emerald" : "amber"}
          />
          <KV
            icon={<Sparkles className="h-4 w-4" />}
            label="Actual Dx"
            value={signout.correctDiagnosis}
            tone="primary"
          />
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {/* Correct actions */}
        <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <div className="mb-3 flex items-center gap-2 text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <h2 className="text-sm font-semibold uppercase tracking-widest">What went well</h2>
          </div>
          {correctActions.length === 0 ? (
            <p className="text-xs text-muted-foreground">No correct actions captured.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {correctActions.map((c, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-emerald-400">✓</span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Grave errors */}
        <section className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4">
          <div className="mb-3 flex items-center gap-2 text-rose-300">
            <AlertTriangle className="h-4 w-4" />
            <h2 className="text-sm font-semibold uppercase tracking-widest">Grave errors & misses</h2>
          </div>
          {errors.length === 0 ? (
            <p className="text-xs text-muted-foreground">No grave errors recorded. Clean run.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {errors.map((c, i) => (
                <li key={i} className="flex gap-2">
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Progression narrative */}
      <section className="mt-4 rounded-2xl border border-border bg-card/40 p-4">
        <div className="mb-3 flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">
            Disease progression — how it played out
          </h2>
        </div>
        <ol className="space-y-2 text-sm">
          {progressionTimeline(session).map((p, i) => (
            <li key={i} className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-6 w-12 shrink-0 items-center justify-center rounded-md border border-border bg-background font-mono text-[11px] tabular-nums text-muted-foreground">
                {p.at}m
              </span>
              <div>
                <div className={cn("text-sm font-medium", p.tone)}>{p.headline}</div>
                <div className="text-xs text-muted-foreground">{p.body}</div>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Consultant feedback */}
      <section className="mt-4 rounded-2xl border border-primary/30 bg-primary/5 p-5">
        <div className="mb-2 flex items-center gap-2 text-primary">
          <ListChecks className="h-4 w-4" />
          <h2 className="text-sm font-semibold uppercase tracking-widest">Consultant sign-out</h2>
        </div>
        {signout.feedback === "__AI_LOCKED__" ? (
          <AiLockedCard
            feature="Consultant sign-out"
            detail="The consultant won't write your debrief paragraph until you add your Gemini key. Your score, correctness, and teaching points below are still saved."
            compact
          />
        ) : (
          <p className="whitespace-pre-line text-sm leading-relaxed">{signout.feedback}</p>
        )}

        {signout.teachingPoints.length > 0 && (
          <ul className="mt-3 space-y-1 border-t border-primary/20 pt-3 text-sm">
            {signout.teachingPoints.map((tp, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-primary">•</span>
                <span>{tp}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Teaching card (AI-generated, cached) */}
      <TeachingCardPanel
        mode={mode}
        caseSlug={caseSlug}
        diagnosis={signout.correctDiagnosis}
        specialty={specialty}
      />

      <div className="mt-6 flex flex-wrap gap-3">
        <Button size="lg" onClick={onPlayAgain}>
          <RefreshCcw className="h-4 w-4" /> Start a new case
        </Button>
        <BookmarkButton mode={mode} caseSlug={caseSlug} />
        <Button asChild size="lg" variant="outline">
          <Link to={nextHref}>
            <Home className="h-4 w-4" /> Back to {MODE_LABELS[mode]}
          </Link>
        </Button>
      </div>
    </div>
  );
}

function KV({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: "rose" | "emerald" | "amber" | "primary";
}) {
  const toneCls = {
    rose: "border-rose-500/40 bg-rose-500/10 text-rose-300",
    emerald: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
    amber: "border-amber-500/40 bg-amber-500/10 text-amber-300",
    primary: "border-primary/40 bg-primary/10 text-primary",
  }[tone];
  return (
    <div className={cn("flex items-center gap-3 rounded-xl border px-3 py-2", toneCls)}>
      {icon}
      <div className="min-w-0">
        <div className="text-[9px] font-semibold uppercase tracking-widest opacity-80">{label}</div>
        <div className="truncate text-sm font-semibold">{value}</div>
      </div>
    </div>
  );
}

function buildCorrectActions(session: CaseSessionState, signout: ConsultantSignout): string[] {
  const out: string[] = [];
  if (signout.correct) out.push(`Correctly identified ${signout.correctDiagnosis} as the working diagnosis.`);
  const correctTx = session.treatments.filter((t) =>
    session.correctTreatments.some((c) => c.toLowerCase() === t.toLowerCase()),
  );
  if (correctTx.length) out.push(`Administered appropriate therapy: ${correctTx.join(", ")}.`);
  if (session.history.length >= 4) out.push(`Took a structured history (${session.history.length} probes).`);
  if (session.exams.length >= 6) out.push(`Performed a thorough bedside examination (${session.exams.length} sub-exams).`);
  const abnormalInv = session.investigations.filter((i) => i.abnormal).map((i) => i.slug);
  if (abnormalInv.length) out.push(`Targeted the right investigations — ${abnormalInv.length} returned positive abnormal findings.`);
  if (session.differentialPicks.length >= 2) out.push(`Built a real differential (${session.differentialPicks.length} candidates).`);
  return out;
}

function buildErrors(session: CaseSessionState, signout: ConsultantSignout, died: boolean): string[] {
  const out: string[] = [];
  if (died) out.push("Failed to stabilise — patient progressed to cardiopulmonary arrest.");
  if (!signout.correct) out.push(`Working diagnosis was ${session.finalDiagnosis ?? "—"}; the patient actually had ${signout.correctDiagnosis}.`);
  if (session.complications.length) out.push(...session.complications.map((c) => `Off-target intervention: ${c.replace(/^Inappropriate treatment: /, "")}.`));
  const missed = session.correctTreatments.filter(
    (ct) => !session.treatments.some((t) => t.toLowerCase() === ct.toLowerCase()),
  );
  if (missed.length) out.push(`Did not give: ${missed.join(", ")}.`);
  if (session.history.length < 3) out.push("History was thin — fewer than 3 directed probes.");
  if (session.exams.length < 4) out.push("Bedside examination was minimal.");
  if (!session.investigations.length) out.push("No investigations were ordered.");
  return out;
}

function progressionTimeline(s: CaseSessionState): { at: string; headline: string; body: string; tone: string }[] {
  const p = s.progression;
  const entries: { at: number; headline: string; body: string; tone: string }[] = [
    { at: 0, headline: "Patient arrives — Stable", body: STAGE_NARRATIVE.stable, tone: "text-emerald-300" },
    { at: p.worseningMin, headline: "Compensation begins to fail — Worsening", body: STAGE_NARRATIVE.worsening, tone: "text-amber-300" },
    { at: p.criticalMin, headline: "Critical physiology", body: STAGE_NARRATIVE.critical, tone: "text-orange-300" },
    { at: p.unstableMin, headline: "Unstable — peri-arrest", body: STAGE_NARRATIVE.unstable, tone: "text-rose-300" },
  ];
  if (s.outcome === "deceased") {
    entries.push({ at: p.deceasedMin, headline: "Asystole — deceased", body: STAGE_NARRATIVE.deceased, tone: "text-rose-400" });
  }
  return entries.map((e) => ({ ...e, at: String(Math.round(e.at)) }));
}
