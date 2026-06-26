// Triage category logic — derives Red/Amber/Green from baseline vitals
// and chief-complaint severity heuristics. Used by ED + Night queue panels
// and the end-of-shift report's "triage accuracy" metric.

import type { Vitals } from "./cases";

export type TriageCategory = "red" | "amber" | "green";

const RED_KEYWORDS = [
  "chest pain", "stroke", "shortness of breath", "anaphyl", "shock",
  "unresponsive", "cardiac arrest", "stemi", "sepsis", "bleed",
  "haemorrhage", "hemorrhage", "seizure", "trauma", "overdose",
];
const AMBER_KEYWORDS = [
  "fever", "abdominal pain", "vomit", "headache", "fracture",
  "asthma", "dyspnoea", "dehydration", "dizziness",
];

export function triageFor(vitals: Vitals, chiefComplaint: string): TriageCategory {
  const cc = chiefComplaint.toLowerCase();

  // Hard physiological red flags.
  if (
    vitals.spo2 < 90 ||
    vitals.bp_sys < 90 ||
    vitals.hr > 130 ||
    vitals.rr > 30 ||
    vitals.temp_c >= 39.5 ||
    vitals.temp_c <= 35
  ) {
    return "red";
  }
  if (RED_KEYWORDS.some((k) => cc.includes(k))) return "red";

  // Amber if any single vital is sub-threshold or amber keyword present.
  if (
    vitals.spo2 < 94 ||
    vitals.bp_sys < 100 ||
    vitals.hr > 110 ||
    vitals.rr > 22 ||
    vitals.temp_c >= 38.5
  ) {
    return "amber";
  }
  if (AMBER_KEYWORDS.some((k) => cc.includes(k))) return "amber";

  return "green";
}

export function triageLabel(t: TriageCategory): string {
  if (t === "red") return "RED · Resus";
  if (t === "amber") return "AMBER · Urgent";
  return "GREEN · Standard";
}

export function triageDot(t: TriageCategory): string {
  if (t === "red") return "bg-rose-500";
  if (t === "amber") return "bg-amber-500";
  return "bg-emerald-500";
}

export function triageBorder(t: TriageCategory): string {
  if (t === "red") return "border-l-rose-500";
  if (t === "amber") return "border-l-amber-500";
  return "border-l-emerald-500";
}

export function triageText(t: TriageCategory): string {
  if (t === "red") return "text-rose-500";
  if (t === "amber") return "text-amber-500";
  return "text-emerald-500";
}

export function triageRank(t: TriageCategory): number {
  if (t === "red") return 0;
  if (t === "amber") return 1;
  return 2;
}
