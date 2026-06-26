// useCaseSession — single source of truth for an in-progress case.
// Stores: clock, action log, history asked, exam findings, investigations,
// differential picks, treatments, surgical referral, disposition, stage, outcome.

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import type { ModeKey, Vitals } from "./cases";
import {
  applyStage,
  effectiveMinutes,
  progressionFor,
  stageFor,
  type Progression,
  type Stage,
} from "./telemetry";
import { INVESTIGATION_BY_SLUG, resultFor } from "./investigations";

export type ActionType =
  | "history"
  | "exam"
  | "investigation"
  | "treatment"
  | "differential"
  | "disposition"
  | "referral"
  | "diagnosis"
  | "system";

export interface ActionLogEntry {
  id: string;
  type: ActionType;
  title: string;
  detail?: string;
  atMin: number; // game-minute when this happened
  cost: number; // minutes consumed
}

export interface HistoryAsk {
  id: string;
  category: string | null;
  question: string;
  answer: string;
  atMin: number;
}

export interface ExamReveal {
  slug: string;
  system: string;
  label: string;
  finding: string;
  abnormal: boolean;
  atMin: number;
}

export interface InvestigationOrder {
  slug: string;
  orderedAtMin: number;
  resultAtMin: number;
  result: string;
  abnormal: boolean;
}

export type SessionOutcome = "in_progress" | "survived" | "stabilised" | "deceased";

export interface SurgicalReferral {
  yes: boolean;
  dept: string;
  reason: string;
}

export interface CaseSessionState {
  // Identity / inputs
  caseId: string;
  caseSlug: string;
  mode: ModeKey;
  diseaseKey: string;
  correctTreatments: string[];
  correctDiagnosis: string;
  baselineVitals: Vitals;
  progression: Progression;

  // Time / clock
  startedAtMs: number;
  gameMinutes: number; // ward/endless: action-based; ed/night: action + real-time bridge handled by host

  // Telemetry helpers
  treatmentBenefitMin: number; // minutes pushed back by correct tx
  complicationMin: number; // accelerators from wrong tx
  complications: string[];

  // Data captured
  history: HistoryAsk[];
  exams: ExamReveal[];
  investigations: InvestigationOrder[];
  treatments: string[];
  differentialPicks: string[];
  reasoningNotes: string;
  evidenceMap: Record<string, "support" | "oppose" | "neutral">;
  surgicalReferral: SurgicalReferral | null;
  disposition: string | null;
  finalDiagnosis: string | null;

  // Outcome
  stage: Stage;
  outcome: SessionOutcome;
  log: ActionLogEntry[];
}

export interface CaseSessionInit {
  caseId: string;
  caseSlug: string;
  mode: ModeKey;
  diseaseKey: string;
  correctTreatments: string[];
  correctDiagnosis: string;
  baselineVitals: Vitals;
  progression: Progression;
}

const KEY_PREFIX = "differential.session.v3.";
const storageKey = (mode: ModeKey, slug: string) => `${KEY_PREFIX}${mode}.${slug}`;

function freshState(init: CaseSessionInit): CaseSessionState {
  return {
    ...init,
    startedAtMs: Date.now(),
    gameMinutes: 0,
    treatmentBenefitMin: 0,
    complicationMin: 0,
    complications: [],
    history: [],
    exams: [],
    investigations: [],
    treatments: [],
    differentialPicks: [],
    reasoningNotes: "",
    evidenceMap: {},
    surgicalReferral: null,
    disposition: null,
    finalDiagnosis: null,
    stage: "stable",
    outcome: "in_progress",
    log: [
      {
        id: cryptoId(),
        type: "system",
        title: "Patient encounter started",
        atMin: 0,
        cost: 0,
      },
    ],
  };
}

function cryptoId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2);
}

function loadState(mode: ModeKey, slug: string): CaseSessionState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(storageKey(mode, slug));
    return raw ? (JSON.parse(raw) as CaseSessionState) : null;
  } catch {
    return null;
  }
}

function saveState(s: CaseSessionState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(s.mode, s.caseSlug), JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export function clearSession(mode: ModeKey, slug: string) {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(storageKey(mode, slug));
}

export function useCaseSession(init: CaseSessionInit | null) {
  const [state, setState] = useState<CaseSessionState | null>(null);
  const initRef = useRef(init);

  useEffect(() => {
    if (!init) return;
    initRef.current = init;
    const existing = loadState(init.mode, init.caseSlug);
    if (existing && existing.caseId === init.caseId) {
      setState(existing);
    } else {
      const s = freshState(init);
      saveState(s);
      setState(s);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [init?.caseId, init?.caseSlug, init?.mode]);

  // For ED/Night, real-time ticks also advance the clock. We do this by re-rendering every second
  // and computing derived effectiveMinutes outside of state.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!state) return;
    if (state.outcome !== "in_progress") return;
    if (state.mode !== "ed" && state.mode !== "night") return;
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [state?.mode, state?.outcome]);

  const realTimeBridgeMin = useMemo(() => {
    if (!state) return 0;
    if (state.mode === "night") {
      // 30 game-min per real-min
      const realMin = (Date.now() - state.startedAtMs) / 60000;
      return realMin * 30;
    }
    if (state.mode === "ed") {
      // 2.5 game-min per real-min
      const realMin = (Date.now() - state.startedAtMs) / 60000;
      return realMin * 2.5;
    }
    return 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, tick]);

  const rawMinutes = (state?.gameMinutes ?? 0) + realTimeBridgeMin;
  const effMin = state
    ? effectiveMinutes({
        rawMinutes,
        treatmentBenefitMin: state.treatmentBenefitMin,
        complicationMin: state.complicationMin,
      })
    : 0;
  const liveStage: Stage = state ? stageFor(effMin, state.progression) : "stable";
  const liveVitals: Vitals | null = state ? applyStage(state.baselineVitals, liveStage) : null;

  // If patient hits deceased and outcome still in_progress, set outcome.
  useEffect(() => {
    if (!state) return;
    if (state.outcome === "in_progress" && liveStage === "deceased") {
      const next = { ...state, stage: "deceased" as Stage, outcome: "deceased" as SessionOutcome };
      next.log = [
        ...next.log,
        {
          id: cryptoId(),
          type: "system",
          title: "Patient deceased",
          detail: "Cardiopulmonary arrest with no return of circulation.",
          atMin: Math.round(effMin),
          cost: 0,
        },
      ];
      saveState(next);
      setState(next);
    }
  }, [liveStage, state, effMin]);

  const update = useCallback((mut: (s: CaseSessionState) => CaseSessionState) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = mut(prev);
      saveState(next);
      return next;
    });
  }, []);

  // Mutators
  const addAction = useCallback(
    (entry: Omit<ActionLogEntry, "id" | "atMin"> & { atMin?: number }) => {
      update((s) => {
        const atMin = entry.atMin ?? Math.round(s.gameMinutes + realTimeBridgeMin);
        const log: ActionLogEntry = {
          id: cryptoId(),
          type: entry.type,
          title: entry.title,
          detail: entry.detail,
          cost: entry.cost,
          atMin,
        };
        return {
          ...s,
          gameMinutes: s.gameMinutes + entry.cost,
          log: [...s.log, log],
        };
      });
    },
    [update, realTimeBridgeMin],
  );

  const askHistory = useCallback(
    (category: string | null, question: string, answer: string) => {
      update((s) => {
        const ask: HistoryAsk = {
          id: cryptoId(),
          category,
          question,
          answer,
          atMin: Math.round(s.gameMinutes + realTimeBridgeMin),
        };
        return {
          ...s,
          gameMinutes: s.gameMinutes + 1,
          history: [...s.history, ask],
          log: [
            ...s.log,
            {
              id: cryptoId(),
              type: "history",
              title: category ? `History — ${category}` : "History — custom",
              detail: question,
              cost: 1,
              atMin: ask.atMin,
            },
          ],
        };
      });
    },
    [update, realTimeBridgeMin],
  );

  const revealExam = useCallback(
    (item: { slug: string; system: string; label: string; durationMin: number }, finding: string, abnormal: boolean) => {
      update((s) => {
        if (s.exams.some((e) => e.slug === item.slug)) return s;
        const atMin = Math.round(s.gameMinutes + realTimeBridgeMin);
        const reveal: ExamReveal = {
          slug: item.slug,
          system: item.system,
          label: item.label,
          finding,
          abnormal,
          atMin,
        };
        return {
          ...s,
          gameMinutes: s.gameMinutes + item.durationMin,
          exams: [...s.exams, reveal],
          log: [
            ...s.log,
            {
              id: cryptoId(),
              type: "exam",
              title: item.system,
              detail: `Performed: ${item.label}`,
              cost: item.durationMin,
              atMin,
            },
          ],
        };
      });
    },
    [update, realTimeBridgeMin],
  );

  const orderInvestigation = useCallback(
    (slug: string, diseaseKey: string) => {
      update((s) => {
        if (s.investigations.some((i) => i.slug === slug)) return s;
        const inv = INVESTIGATION_BY_SLUG[slug];
        if (!inv) return s;
        const atMin = Math.round(s.gameMinutes + realTimeBridgeMin);
        const { result, abnormal } = resultFor(diseaseKey, inv);
        const order: InvestigationOrder = {
          slug,
          orderedAtMin: atMin,
          resultAtMin: atMin + inv.estMinutes,
          result,
          abnormal,
        };
        return {
          ...s,
          gameMinutes: s.gameMinutes + 1, // ordering itself takes 1 min
          investigations: [...s.investigations, order],
          log: [
            ...s.log,
            {
              id: cryptoId(),
              type: "investigation",
              title: `Ordered ${inv.name}`,
              detail: `Result in ~${inv.estMinutes} min · ₹${inv.costInr}`,
              cost: 1,
              atMin,
            },
          ],
        };
      });
    },
    [update, realTimeBridgeMin],
  );

  const toggleTreatment = useCallback(
    (tx: string) => {
      update((s) => {
        if (s.treatments.includes(tx)) {
          return { ...s, treatments: s.treatments.filter((t) => t !== tx) };
        }
        const isCorrect = s.correctTreatments.some(
          (ct) => ct.toLowerCase() === tx.toLowerCase(),
        );
        const benefit = isCorrect ? 12 : 0; // each correct treatment buys ~12 game-min
        const accel = !isCorrect ? 6 : 0; // wrong tx adds an accelerator
        const complications = !isCorrect
          ? [...s.complications, `Inappropriate treatment: ${tx}`]
          : s.complications;
        const atMin = Math.round(s.gameMinutes + realTimeBridgeMin);
        return {
          ...s,
          gameMinutes: s.gameMinutes + 2,
          treatments: [...s.treatments, tx],
          treatmentBenefitMin: s.treatmentBenefitMin + benefit,
          complicationMin: s.complicationMin + accel,
          complications,
          log: [
            ...s.log,
            {
              id: cryptoId(),
              type: "treatment",
              title: isCorrect ? `Administered ${tx}` : `Administered ${tx} (off-target)`,
              detail: isCorrect ? "Pushed deterioration back." : "Risk of complication.",
              cost: 2,
              atMin,
            },
          ],
        };
      });
    },
    [update, realTimeBridgeMin],
  );

  const setDifferentialPicks = useCallback(
    (picks: string[]) => update((s) => ({ ...s, differentialPicks: picks })),
    [update],
  );
  const setReasoningNotes = useCallback(
    (n: string) => update((s) => ({ ...s, reasoningNotes: n })),
    [update],
  );
  const setEvidence = useCallback(
    (k: string, v: "support" | "oppose" | "neutral") =>
      update((s) => ({ ...s, evidenceMap: { ...s.evidenceMap, [k]: v } })),
    [update],
  );
  const setReferral = useCallback(
    (r: SurgicalReferral | null) => update((s) => ({ ...s, surgicalReferral: r })),
    [update],
  );
  const setDisposition = useCallback(
    (d: string | null) => update((s) => ({ ...s, disposition: d })),
    [update],
  );
  const finalize = useCallback(
    (outcome: SessionOutcome, finalDiagnosis: string | null) =>
      update((s) => ({
        ...s,
        outcome,
        finalDiagnosis,
        stage: outcome === "deceased" ? "deceased" : s.stage,
      })),
    [update],
  );

  const reset = useCallback(() => {
    if (!initRef.current) return;
    const s = freshState(initRef.current);
    saveState(s);
    setState(s);
  }, []);

  return {
    state,
    liveStage,
    liveVitals,
    effectiveMin: effMin,
    addAction,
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
  };
}
