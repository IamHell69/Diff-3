// SBAR handover sheet — generates a structured nursing/medical handover
// from the live session state. No AI required; pure derivation.

import { useMemo, useState } from "react";
import { ClipboardCheck, Copy, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { CaseSessionState } from "@/lib/case-session";
import type { Vitals } from "@/lib/cases";
import type { Stage } from "@/lib/telemetry";
import { toast } from "sonner";

interface Props {
  patientName: string;
  age: number;
  sex: "M" | "F" | "X";
  chiefComplaint: string;
  comorbidities: string[];
  state: CaseSessionState;
  vitals: Vitals;
  stage: Stage;
  elapsedMin: number;
}

function vitalsLine(v: Vitals) {
  return `HR ${v.hr} · BP ${v.bp_sys}/${v.bp_dia} · SpO₂ ${v.spo2}% · RR ${v.rr} · T ${v.temp_c.toFixed(1)}°C`;
}

function stageWord(s: Stage) {
  if (s === "stable") return "stable";
  if (s === "worsening") return "deteriorating";
  if (s === "critical" || s === "unstable") return "critical and unstable";
  return "deceased";
}

export function buildSbar(p: Props): { situation: string; background: string; assessment: string; recommendation: string } {
  const sexWord = p.sex === "F" ? "F" : p.sex === "M" ? "M" : "patient";
  const situation =
    `${p.patientName}, ${p.age}${sexWord}, presenting with ${p.chiefComplaint}. ` +
    `Currently ${stageWord(p.stage)}. Vitals: ${vitalsLine(p.vitals)}. ` +
    `Encounter time so far: ${Math.round(p.elapsedMin)} min.`;

  const comorbidText = p.comorbidities.length ? p.comorbidities.join(", ") : "none documented";
  const keyHistory = p.state.history
    .slice(-4)
    .map((h) => `• ${h.question.replace(/\?$/, "")}: ${h.answer}`)
    .join("\n");
  const background =
    `Past medical history: ${comorbidText}.\n` +
    (keyHistory ? `Recent interview highlights:\n${keyHistory}` : "No history taken yet.");

  const positiveExams = p.state.exams.filter((e) => e.abnormal).slice(0, 6);
  const resultedLabs = p.state.investigations
    .filter((i) => i.result && p.elapsedMin >= i.resultAtMin)
    .slice(0, 8);
  const examLine = positiveExams.length
    ? positiveExams.map((e) => `• ${e.system} — ${e.finding}`).join("\n")
    : "No abnormal examination findings recorded.";
  const labLine = resultedLabs.length
    ? resultedLabs.map((i) => `• ${i.slug}: ${i.result}${i.abnormal ? " (abnormal)" : ""}`).join("\n")
    : "No investigations resulted.";
  const dxLine = p.state.finalDiagnosis
    ? `Working diagnosis: ${p.state.finalDiagnosis}.`
    : p.state.differentialPicks.length
      ? `Differential considered: ${p.state.differentialPicks.join(", ")}.`
      : "No working diagnosis yet.";
  const assessment =
    `${dxLine}\n\nExamination:\n${examLine}\n\nInvestigations:\n${labLine}`;

  const txLine = p.state.treatments.length
    ? p.state.treatments.map((t) => `• ${t}`).join("\n")
    : "• No treatment given yet";
  const dispoLine = p.state.disposition
    ? `Plan: ${p.state.disposition}.`
    : p.stage === "critical" || p.stage === "unstable"
      ? "Plan: escalate to senior immediately, prepare for resus / HDU."
      : p.stage === "worsening"
        ? "Plan: continue active monitoring, repeat vitals q15 min, escalate if no response."
        : "Plan: monitor, reassess after current interventions take effect.";
  const referralLine = p.state.surgicalReferral?.yes
    ? `Referral: ${p.state.surgicalReferral.dept} — ${p.state.surgicalReferral.reason}.`
    : "";
  const recommendation =
    `Treatments given:\n${txLine}\n\n${dispoLine}${referralLine ? `\n${referralLine}` : ""}`;

  return { situation, background, assessment, recommendation };
}

export function SBARHandover(props: Props) {
  const [open, setOpen] = useState(false);
  const sbar = useMemo(() => buildSbar(props), [props]);

  const fullText =
    `SBAR HANDOVER — ${props.patientName}\n\n` +
    `S — Situation\n${sbar.situation}\n\n` +
    `B — Background\n${sbar.background}\n\n` +
    `A — Assessment\n${sbar.assessment}\n\n` +
    `R — Recommendation\n${sbar.recommendation}\n`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fullText);
      toast.success("SBAR copied to clipboard");
    } catch {
      toast.error("Couldn't access clipboard");
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="w-full gap-2">
          <Radio className="h-4 w-4" /> SBAR Handover
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full max-w-lg overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary" />
            SBAR handover — {props.patientName}
          </SheetTitle>
          <SheetDescription>
            Structured handover generated live from this encounter. Use it when calling a senior, transferring to ward, or signing out at end of shift.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-3 px-4 pb-6 text-sm">
          <SbarBlock letter="S" title="Situation" body={sbar.situation} />
          <SbarBlock letter="B" title="Background" body={sbar.background} />
          <SbarBlock letter="A" title="Assessment" body={sbar.assessment} />
          <SbarBlock letter="R" title="Recommendation" body={sbar.recommendation} />

          <Button onClick={copy} className="w-full gap-2" size="sm">
            <Copy className="h-4 w-4" /> Copy full SBAR
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function SbarBlock({ letter, title, body }: { letter: string; title: string; body: string }) {
  return (
    <div className="rounded-xl border border-border bg-card/60 p-3">
      <div className="flex items-baseline gap-2">
        <span className="rounded-md bg-primary/15 px-2 py-0.5 font-mono text-sm font-bold text-primary">
          {letter}
        </span>
        <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          {title}
        </span>
      </div>
      <pre className="mt-2 whitespace-pre-wrap font-sans text-[13px] leading-relaxed text-foreground">
        {body}
      </pre>
    </div>
  );
}
