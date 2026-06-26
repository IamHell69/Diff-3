// Unified clinical workstation — drives every mode (ward/ed/night/endless).
// Hides specialty until debrief, uses session-backed state, telemetry monitor,
// action log, shift clock, and rich panels.

import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PatientPortrait } from "@/components/differential/PatientPortrait";
import { PatientTabs, type PatientTabItem } from "@/components/case/PatientTabs";
import { TelemetryMonitor } from "@/components/case/TelemetryMonitor";
import { ShiftClock } from "@/components/case/ShiftClock";
import { ActionLog } from "@/components/case/ActionLog";
import { HistoryPanel } from "@/components/case/HistoryPanel";
import { ExamPanel } from "@/components/case/ExamPanel";
import { InvestigationsPanel } from "@/components/case/InvestigationsPanel";
import { DifferentialBoard } from "@/components/case/DifferentialBoard";
import { ManagementPanel } from "@/components/case/ManagementPanel";
import { CaseDebrief } from "@/components/case/CaseDebrief";
import { SBARHandover } from "@/components/case/SBARHandover";
import {
  getCaseBySlug,
  submitDiagnosis,
  type CaseDetail,
  type ConsultantSignout,
} from "@/lib/cases.functions";
import {
  DIFFICULTY_COLORS,
  DIFFICULTY_LABELS,
  MODE_LABELS,
  type ModeKey,
} from "@/lib/cases";
import { useCaseSession, clearSession } from "@/lib/case-session";
import { applyStage, progressionFor, type Stage } from "@/lib/telemetry";
import { diseaseKeyFor } from "@/lib/investigations";
import { examFindingFor } from "@/lib/exam-findings";
import { acuityFor, deterioratedVitals, loadShift, deferEDPatient, type EDShift } from "@/lib/ed";
import { loadNightShift, deferNightPatient, type NightShift } from "@/lib/night";
import { buildSbar } from "@/components/case/SBARHandover";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const VALID_MODES: ModeKey[] = ["ward", "ed", "night", "endless"];
const DIAGNOSIS_MODES: ModeKey[] = ["ward", "endless"];

export const Route = createFileRoute("/_authenticated/case/$mode/$caseSlug")({
  head: ({ params }) => ({
    meta: [
      { title: `Patient ${params.caseSlug} — Workstation` },
      { name: "description", content: "Live clinical workstation." },
    ],
  }),
  component: Workstation,
});

const TABS = [
  { key: "intake", label: "Intake" },
  { key: "history", label: "History" },
  { key: "exam", label: "Bedside Exam" },
  { key: "labs", label: "Investigations" },
  { key: "differential", label: "Differential" },
  { key: "management", label: "Management" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

function Workstation() {
  const { mode: rawMode, caseSlug } = Route.useParams();
  const mode = (VALID_MODES.includes(rawMode as ModeKey) ? rawMode : "ward") as ModeKey;
  const navigate = useNavigate();
  const router = useRouter();
  const getCaseFn = useServerFn(getCaseBySlug);
  const submitFn = useServerFn(submitDiagnosis);

  const { data, isLoading, error } = useQuery({
    queryKey: ["case", mode, caseSlug],
    queryFn: () => getCaseFn({ data: { mode, slug: caseSlug } }),
  });

  const init = useMemo(() => {
    if (!data) return null;
    const c = data.case;
    return {
      caseId: c.id,
      caseSlug: c.slug,
      mode,
      diseaseKey: diseaseKeyFor(c.slug, c.correct_diagnosis),
      correctTreatments: c.correct_treatments,
      correctDiagnosis: c.correct_diagnosis,
      baselineVitals: c.baseline_vitals,
      progression: progressionFor(undefined, c.difficulty),
    };
  }, [data, mode]);

  const session = useCaseSession(init);
  const {
    state,
    liveStage,
    liveVitals,
    effectiveMin,
    askHistory,
    revealExam,
    orderInvestigation,
    toggleTreatment,
    setDifferentialPicks,
    setReasoningNotes,
    setEvidence,
    setReferral,
    setDisposition,
    finalize,
    reset,
  } = session;

  const [tab, setTab] = useState<TabKey>("intake");
  const [signout, setSignout] = useState<ConsultantSignout | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const evidenceItems = useMemo(() => {
    if (!state) return [];
    const items: { id: string; label: string; sourceTag: string }[] = [];
    for (const h of state.history) {
      items.push({ id: `h:${h.id}`, label: h.answer.slice(0, 160), sourceTag: `History · ${h.category ?? "custom"}` });
    }
    for (const e of state.exams) {
      items.push({ id: `e:${e.slug}`, label: e.finding, sourceTag: `Exam · ${e.system}` });
    }
    for (const i of state.investigations) {
      if (effectiveMin >= i.resultAtMin) {
        items.push({ id: `i:${i.slug}`, label: i.result, sourceTag: `Lab · ${i.slug}` });
      }
    }
    return items;
  }, [state, effectiveMin]);

  const candidates = useMemo(() => {
    if (!data || !state) return [];
    const pool = new Set<string>([...data.candidates, data.case.correct_diagnosis, ...state.differentialPicks]);
    return Array.from(pool).filter(Boolean);
  }, [data, state]);

  const simultaneousPatients = useSimultaneousPatients(mode, caseSlug, liveStage, liveVitals);

  const backHref = mode === "ed" ? "/ed" : mode === "night" ? "/night" : mode === "endless" ? "/endless" : "/ward";

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Patient file unavailable</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We couldn't find <span className="font-mono">{caseSlug}</span> in the {MODE_LABELS[mode]} roster.
          The case may have been removed or never existed in this mode.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Button asChild>
            <Link to={backHref}>Back to {MODE_LABELS[mode]}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/dashboard">Return to hub</Link>
          </Button>
        </div>
      </div>
    );
  }
  if (!state || !init || !liveVitals) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-8">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const c = data.case;
  const backTo = backHref;
  const isDiagnosisMode = DIAGNOSIS_MODES.includes(mode);
  const isManagementMode = !isDiagnosisMode;
  const dead = state.outcome === "deceased";
  const finished = state.outcome !== "in_progress" || !!signout;

  // Finalize handler — submits to consultant + persists outcome.
  const onFinalize = async (forceDx?: string) => {
    if (dead) {
      // Submit anyway so user gets debrief
    }
    const dx = forceDx ?? state.finalDiagnosis ?? state.differentialPicks[0];
    if (isDiagnosisMode && !dx) {
      toast.error("Pick a working diagnosis (tap the heart on a candidate).");
      return;
    }
    setSubmitting(true);
    try {
      finalize(dead ? "deceased" : isManagementMode ? "stabilised" : "survived", dx ?? null);
      const result = await submitFn({
        data: {
          mode,
          caseSlug,
          diagnosis: dx ?? "(no diagnosis)",
          differential: state.differentialPicks,
          treatments: state.treatments,
          investigations: state.investigations.map((i) => i.slug),
          findings: state.exams.map((e) => e.label),
          transcript: state.history.flatMap((h) => [
            { role: "user" as const, content: h.question },
            { role: "assistant" as const, content: h.answer },
          ]),
          userGeminiKey:
            typeof window !== "undefined"
              ? window.localStorage.getItem("differential.geminiKey.v1")
              : null,
        },
      });
      setSignout(result);
      router.invalidate();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmitDiagnosisFromBoard = (dx: string) => {
    finalize("in_progress", dx);
  };

  if (signout) {
    return (
      <CaseDebrief
        signout={signout}
        session={state}
        mode={mode}
        caseSlug={caseSlug}
        specialty={c.specialty}
        patientName={c.patient_name}
        patientAge={c.age}
        patientSex={c.sex}
        nextHref={backTo}
        onPlayAgain={() => {
          clearSession(mode, caseSlug);
          setSignout(null);
          reset();
          if (mode === "ward" || mode === "endless") {
            navigate({ to: backTo });
          } else {
            navigate({ to: backTo });
          }
        }}
      />
    );
  }

  const canFinalize =
    !submitting &&
    !finished &&
    (isManagementMode ? state.treatments.length > 0 || dead : !!state.finalDiagnosis);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to={backTo}>
            <ArrowLeft className="h-4 w-4" /> Back to {MODE_LABELS[mode]}
          </Link>
        </Button>
        <ShiftClock mode={mode} gameMinutes={effectiveMin} outcome={state.outcome} />
      </div>

      {simultaneousPatients.length > 1 && (
        <section className="mt-3 rounded-2xl border border-border bg-card/70 p-3">
          <PatientTabs
            patients={simultaneousPatients.map((p) => p.tab)}
            activeSlug={caseSlug}
            onSelect={(slug) => navigate({ to: "/case/$mode/$caseSlug", params: { mode, caseSlug: slug } })}
          />
          <div className="mt-3 grid gap-2 md:grid-cols-3">
            {simultaneousPatients.map((p) => (
              <MiniPatientMonitor
                key={p.tab.caseSlug}
                patient={p}
                active={p.tab.caseSlug === caseSlug}
                onClick={() =>
                  navigate({ to: "/case/$mode/$caseSlug", params: { mode, caseSlug: p.tab.caseSlug } })
                }
              />
            ))}
          </div>
        </section>
      )}

      {/* Top dossier + telemetry */}
      <header className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="flex gap-4 rounded-2xl border border-border bg-card p-4">
          <PatientPortrait seed={c.portrait_seed} sex={c.sex} size={88} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h1 className="text-xl font-semibold tracking-tight">{c.patient_name}</h1>
              <span className="text-xs text-muted-foreground">
                {c.age}
                {c.sex.toLowerCase()}
              </span>
            </div>
            <p className="mt-0.5 text-sm">
              <span className="text-muted-foreground">Presenting complaint: </span>
              {c.chief_complaint}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-widest">
              <span className={"rounded-full border border-border px-2 py-0.5 " + DIFFICULTY_COLORS[c.difficulty]}>
                {DIFFICULTY_LABELS[c.difficulty]}
              </span>
              <span className="rounded-full border border-border px-2 py-0.5 text-muted-foreground">
                {isDiagnosisMode ? "Diagnose" : "Stabilise & Manage"}
              </span>
              <span className="rounded-full border border-border px-2 py-0.5 text-primary">
                +{c.xp_reward} XP
              </span>
            </div>
          </div>
        </div>
        <TelemetryMonitor
          vitals={liveVitals}
          stage={liveStage}
          rxStatus={
            !state
              ? "neutral"
              : state.complicationMin > state.treatmentBenefitMin
                ? "deteriorating"
                : state.treatmentBenefitMin > 0
                  ? "responding"
                  : "neutral"
          }
        />
      </header>

      {/* Tabs */}
      <div className="mt-5 flex flex-wrap gap-1 border-b border-border">
        {TABS.map((t) => {
          const active = tab === t.key;
          const hidden = isManagementMode && t.key === "differential";
          if (hidden) return null;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={cn(
                "rounded-t-lg border border-b-0 px-3 py-2 text-xs font-semibold uppercase tracking-widest transition",
                active
                  ? "border-border bg-card text-foreground -mb-px"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <main className="min-w-0 rounded-b-2xl rounded-tr-2xl border border-border bg-card/40 p-4">
          {tab === "intake" && (
            <div className="space-y-3 text-sm">
              <Section title="Chief Complaint">{c.chief_complaint}</Section>
              <Section title="History of Presenting Illness">{c.history_summary}</Section>
              <div className="grid gap-3 sm:grid-cols-2">
                <Section title="Risk Factors">
                  {c.risk_factors.length === 0 ? "None recorded." : c.risk_factors.join(" · ")}
                </Section>
                <Section title="Comorbidities">
                  {c.comorbidities.length === 0 ? "None recorded." : c.comorbidities.join(" · ")}
                </Section>
              </div>
            </div>
          )}

          {tab === "history" && (
            <HistoryPanel
              mode={mode}
              caseSlug={caseSlug}
              disabled={finished}
              onAsk={(cat, q, a) => askHistory(cat, q, a)}
            />
          )}

          {tab === "exam" && (
            <ExamPanel
              exams={state.exams}
              disabled={finished}
              onPerform={(item) => {
                const { finding, abnormal } = examFindingFor(init.diseaseKey, item.slug, item.technique);
                revealExam(item, finding, abnormal);
              }}
            />
          )}

          {tab === "labs" && (
            <InvestigationsPanel
              orders={state.investigations}
              currentMin={effectiveMin}
              disabled={finished}
              onOrder={(slug) => orderInvestigation(slug, init.diseaseKey)}
            />
          )}

          {tab === "differential" && (
            <DifferentialBoard
              candidates={candidates}
              picks={state.differentialPicks}
              setPicks={setDifferentialPicks}
              reasoningNotes={state.reasoningNotes}
              setReasoningNotes={setReasoningNotes}
              evidenceItems={evidenceItems}
              evidenceMap={state.evidenceMap}
              setEvidence={setEvidence}
              workingDx={state.finalDiagnosis}
              onSubmitDiagnosis={onSubmitDiagnosisFromBoard}
              disabled={finished}
            />
          )}

          {tab === "management" && (
            <ManagementPanel
              treatments={state.treatments}
              toggleTreatment={toggleTreatment}
              referral={state.surgicalReferral}
              setReferral={setReferral}
              disposition={state.disposition}
              setDisposition={setDisposition}
              showDisposition={isManagementMode}
              onFinalize={() => onFinalize()}
              canFinalize={canFinalize}
              finalizeLabel={
                submitting
                  ? "Calling consultant…"
                  : isManagementMode
                    ? "Sign out patient & end encounter"
                    : "Submit for Consultant Sign-out"
              }
              disabled={finished}
            />
          )}
        </main>

        <aside className="space-y-3">
          <ActionLog entries={state.log} />
          <SBARHandover
            patientName={c.patient_name}
            age={c.age}
            sex={c.sex}
            chiefComplaint={c.chief_complaint}
            comorbidities={c.comorbidities ?? []}
            state={state}
            vitals={liveVitals}
            stage={liveStage}
            elapsedMin={effectiveMin}
          />
          {!finished && (
            <Button
              onClick={() => onFinalize()}
              disabled={!canFinalize}
              className="w-full"
              size="lg"
              variant={isManagementMode ? "default" : "default"}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Calling consultant…
                </>
              ) : (
                <>End encounter & debrief</>
              )}
            </Button>
          )}
          {dead && !signout && (
            <Button onClick={() => onFinalize()} className="w-full" size="lg" variant="destructive">
              View debrief
            </Button>
          )}
          {(mode === "ed" || mode === "night") && !finished && (
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => {
                const sbar = buildSbar({
                  patientName: c.patient_name,
                  age: c.age,
                  sex: c.sex,
                  chiefComplaint: c.chief_complaint,
                  comorbidities: c.comorbidities ?? [],
                  state,
                  vitals: liveVitals,
                  stage: liveStage,
                  elapsedMin: effectiveMin,
                });
                const note = `S: ${sbar.situation}\nA: ${sbar.assessment}\nR: ${sbar.recommendation}`;
                if (mode === "ed") deferEDPatient(caseSlug, note);
                else deferNightPatient(caseSlug, note);
                toast.success("Patient deferred to colleague with SBAR attached.");
                navigate({ to: backTo });
              }}
            >
              Defer to colleague
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}

interface SimultaneousPatient {
  tab: PatientTabItem;
  chiefComplaint: string;
  vitals: NonNullable<ReturnType<typeof applyStage>>;
}

function useSimultaneousPatients(
  mode: ModeKey,
  activeSlug: string,
  activeStage: Stage,
  activeVitals: NonNullable<ReturnType<typeof applyStage>> | null,
) {
  const [now, setNow] = useState(Date.now());
  const [edShift, setEdShift] = useState<EDShift | null>(null);
  const [nightShift, setNightShift] = useState<NightShift | null>(null);

  useEffect(() => {
    if (mode !== "ed" && mode !== "night") return;
    const sync = () => {
      setEdShift(mode === "ed" ? loadShift() : null);
      setNightShift(mode === "night" ? loadNightShift() : null);
    };
    sync();
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [mode]);

  return useMemo<SimultaneousPatient[]>(() => {
    if (mode === "ed") {
      return (edShift?.patients ?? []).map((p) => {
        const acuity = acuityFor(p, now);
        const stage: Stage = p.caseSlug === activeSlug ? activeStage : acuity === "critical" ? "critical" : acuity === "worsening" ? "worsening" : "stable";
        const vitals = p.caseSlug === activeSlug && activeVitals ? activeVitals : deterioratedVitals(p, now);
        return {
          tab: {
            caseSlug: p.caseSlug,
            patientName: p.patientName,
            age: p.age,
            sex: p.sex,
            portraitSeed: p.portraitSeed,
            stage,
            outcome: p.status === "dispositioned" ? "stabilised" : stage === "deceased" ? "deceased" : "in_progress",
          },
          chiefComplaint: p.chiefComplaint,
          vitals,
        };
      });
    }
    if (mode === "night") {
      return (nightShift?.patients ?? []).map((p) => {
        const elapsedMin = Math.max(0, (now - p.arrivedAtMs) / 60000) * 30;
        const stage: Stage = p.caseSlug === activeSlug ? activeStage : elapsedMin >= 90 ? "critical" : elapsedMin >= 45 ? "worsening" : "stable";
        const vitals = p.caseSlug === activeSlug && activeVitals ? activeVitals : applyStage(p.baselineVitals, stage);
        return {
          tab: {
            caseSlug: p.caseSlug,
            patientName: p.patientName,
            age: p.age,
            sex: p.sex,
            portraitSeed: p.portraitSeed,
            stage,
            outcome: p.status === "dispositioned" ? "stabilised" : stage === "deceased" ? "deceased" : "in_progress",
          },
          chiefComplaint: p.chiefComplaint,
          vitals,
        };
      });
    }
    return [];
  }, [mode, edShift, nightShift, activeSlug, activeStage, activeVitals, now]);
}

function MiniPatientMonitor({ patient, active, onClick }: { patient: SimultaneousPatient; active: boolean; onClick?: () => void }) {
  const v = patient.vitals;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "min-w-0 rounded-xl border p-3 text-left transition",
        active ? "border-primary bg-primary/10" : "border-border bg-background/50 hover:bg-background/80",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{patient.tab.patientName}</div>
          <div className="truncate text-xs text-muted-foreground">{patient.chiefComplaint}</div>
        </div>
        <span className={cn("shrink-0 text-[10px] font-bold uppercase tracking-widest", patient.tab.stage === "stable" ? "text-emerald-400" : patient.tab.stage === "worsening" ? "text-amber-400" : "text-rose-400")}>
          {patient.tab.stage}
        </span>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-1 rounded-lg border border-border bg-card/50 p-2 text-center font-mono text-[11px] tabular-nums">
        <MiniVital label="HR" value={v.hr} />
        <MiniVital label="BP" value={`${v.bp_sys}/${v.bp_dia}`} />
        <MiniVital label="SpO₂" value={v.spo2} />
        <MiniVital label="RR" value={v.rr} />
        <MiniVital label="T" value={v.temp_c.toFixed(1)} />
      </div>
    </button>
  );
}

function MiniVital({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="min-w-0">
      <div className="text-[8px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="truncate font-semibold">{value}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-background/40 p-3">
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        {title}
      </div>
      <div className="text-sm leading-relaxed">{children}</div>
    </section>
  );
}
