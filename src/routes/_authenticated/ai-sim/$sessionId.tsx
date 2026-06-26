// /ai-sim/$sessionId — AI clinical encounter with student-ward style permanent menus.
// Patient chat = AI (BYOK). Exams + Investigations + Diagnosis = deterministic dropdowns.

import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft, Send, Loader2, Stethoscope, FlaskConical, MessageCircle,
  ClipboardCheck, Sparkles, AlertTriangle, Clock, CheckCircle2, ChevronDown,
  Activity, Heart, Wind, Thermometer, Brain,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  loadAiSimSession, performExamSlug, orderInvestigationSlug,
  pollAiSimOrders, submitAiSimManagement, DIAGNOSIS_OPTIONS,
} from "@/lib/ai-sim.functions";
import { EXAM_SYSTEMS, TOTAL_EXAM_COUNT } from "@/lib/exam-catalog";
import { INVESTIGATIONS } from "@/lib/investigations";
import { userKeyHeaders, getUserGeminiKey } from "@/lib/user-gemini";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/ai-sim/$sessionId")({
  head: () => ({ meta: [{ title: "AI Patient — Differential" }] }),
  component: SimRoom,
});

type Tab = "patient" | "exam" | "investigations";

interface ExamOrderResult {
  slug: string;
  region: string;
  finding: string;
  abnormal: boolean;
}

function SimRoom() {
  const { sessionId } = useParams({ from: "/_authenticated/ai-sim/$sessionId" });
  const loadFn = useServerFn(loadAiSimSession);
  const examFn = useServerFn(performExamSlug);
  const invFn = useServerFn(orderInvestigationSlug);
  const pollFn = useServerFn(pollAiSimOrders);
  const submitFn = useServerFn(submitAiSimManagement);

  const { data: loaded, refetch: refetchSession } = useQuery({
    queryKey: ["ai-sim", sessionId],
    queryFn: () => loadFn({ data: { sessionId } }),
  });

  const ordersQuery = useQuery({
    queryKey: ["ai-sim-orders", sessionId],
    queryFn: () => pollFn({ data: { sessionId } }),
    refetchInterval: 10_000,
  });

  const [tab, setTab] = useState<Tab>("patient");
  const completed = loaded?.session.status === "completed";
  const orders = ordersQuery.data?.orders ?? [];
  const examOrders = orders.filter((o) => o.kind === "exam");
  const invOrders = orders.filter((o) => o.kind === "investigation");

  const examLookup = useMemo(() => {
    const m = new Map<string, ExamOrderResult>();
    for (const o of examOrders) {
      const r = o.result as ExamOrderResult | null;
      if (r?.slug) m.set(r.slug, r);
    }
    return m;
  }, [examOrders]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2 text-muted-foreground">
        <Link to="/live"><ArrowLeft className="h-4 w-4" /> Leave room</Link>
      </Button>

      {/* Patient header card */}
      <Card className="mb-4">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-sky-400">
                <Sparkles className="h-3.5 w-3.5" /> AI Clinical Simulator
              </div>
              <CardTitle className="mt-1 text-2xl">
                {loaded?.patient.name ?? "—"}{" "}
                <span className="text-base font-normal text-muted-foreground">
                  ({loaded?.patient.age} {loaded?.patient.sex === "F" ? "F" : "M"})
                </span>
              </CardTitle>
              {loaded && (
                <p className="mt-2 max-w-2xl text-sm italic text-foreground/80">
                  "{loaded.patient.chief_complaint}"
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge variant="outline" className="text-[10px] uppercase tracking-wider">
                {loaded?.session.difficulty?.replace("_", " ") ?? "—"}
              </Badge>
              {!completed ? (
                <SubmitManagementButton
                  sessionId={sessionId}
                  onComplete={() => refetchSession()}
                  submitFn={submitFn}
                />
              ) : (
                <Badge className="text-[10px] uppercase tracking-wider">Completed</Badge>
              )}
            </div>
          </div>

          {loaded?.vitals && (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
              <VitalTile icon={Heart} label="HR" value={`${loaded.vitals.hr}`} unit="bpm" />
              <VitalTile icon={Activity} label="BP" value={`${loaded.vitals.sbp}/${loaded.vitals.dbp}`} unit="mmHg" />
              <VitalTile icon={Wind} label="RR / SpO₂" value={`${loaded.vitals.rr} · ${loaded.vitals.spo2}%`} unit="" />
              <VitalTile icon={Thermometer} label="Temp" value={`${loaded.vitals.temp}`} unit="°C" />
              <VitalTile icon={Brain} label="GCS" value={`${loaded.vitals.gcs}`} unit="/15" />
            </div>
          )}
        </CardHeader>
      </Card>

      {/* Tabs */}
      <div className="mb-3 flex gap-2 border-b border-border">
        <TabBtn id="patient" tab={tab} setTab={setTab} icon={MessageCircle} label="Interview" />
        <TabBtn id="exam" tab={tab} setTab={setTab} icon={Stethoscope} label={`Examination (${examOrders.length}/${TOTAL_EXAM_COUNT})`} />
        <TabBtn id="investigations" tab={tab} setTab={setTab} icon={FlaskConical} label={`Investigations (${invOrders.length})`} />
      </div>

      {tab === "patient" && (
        <PatientChat sessionId={sessionId} disabled={completed} />
      )}
      {tab === "exam" && (
        <ExamFixedPanel
          examLookup={examLookup}
          disabled={completed}
          onPerform={async (args) => {
            try {
              await examFn({ data: { sessionId, ...args } });
              await ordersQuery.refetch();
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Exam failed");
            }
          }}
        />
      )}
      {tab === "investigations" && (
        <InvestigationFixedPanel
          orders={invOrders}
          disabled={completed}
          onOrder={async (slug) => {
            try {
              await invFn({ data: { sessionId, slug } });
              await ordersQuery.refetch();
            } catch (e) {
              toast.error(e instanceof Error ? e.message : "Order failed");
            }
          }}
        />
      )}

      {completed && loaded?.session.debrief && (
        <DebriefCard debrief={loaded.session.debrief as Debrief} />
      )}
    </div>
  );
}

function TabBtn({ id, tab, setTab, icon: Icon, label }: {
  id: Tab; tab: Tab; setTab: (t: Tab) => void; icon: typeof MessageCircle; label: string;
}) {
  const active = tab === id;
  return (
    <button
      type="button"
      onClick={() => setTab(id)}
      className={cn(
        "flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm transition",
        active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="h-4 w-4" /> {label}
    </button>
  );
}

function VitalTile({ icon: Icon, label, value, unit }: { icon: typeof Heart; label: string; value: string; unit: string }) {
  return (
    <div className="rounded-lg border border-border bg-background/40 px-3 py-2">
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-widest text-muted-foreground">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <div className="mt-0.5 text-base font-semibold">{value} <span className="text-[10px] font-normal text-muted-foreground">{unit}</span></div>
    </div>
  );
}

// ----- Patient chat (streaming) -----

function PatientChat({ sessionId, disabled }: { sessionId: string; disabled?: boolean }) {
  const transport = useMemo(
    () => new DefaultChatTransport({
      api: "/api/ai-sim-patient",
      body: { sessionId },
      headers: () => userKeyHeaders(),
    }),
    [sessionId],
  );
  const { messages, sendMessage, status } = useChat({
    id: `ai-sim-${sessionId}`,
    transport,
    onError: (e) => toast.error(e.message),
  });
  const [input, setInput] = useState("");
  const isLoading = status === "submitted" || status === "streaming";

  const onSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || disabled) return;
    setInput("");
    await sendMessage({ text: q });
  };

  return (
    <Card>
      <CardContent className="flex h-[28rem] flex-col p-0">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="grid h-full place-items-center text-center text-xs text-muted-foreground">
              The patient is waiting. Try: "Hi, I'm Dr ___, can you tell me what brought you in today?"
            </div>
          )}
          {messages.map((m) => {
            const text = m.parts.filter((p) => p.type === "text")
              .map((p) => ("text" in p ? p.text : "")).join("");
            const isUser = m.role === "user";
            return (
              <div key={m.id} className={cn("flex", isUser ? "justify-end" : "justify-start")}>
                <div className={cn(
                  "max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-snug",
                  isUser ? "bg-primary text-primary-foreground" : "border border-border bg-card",
                )}>
                  <div className="mb-0.5 text-[9px] font-semibold uppercase tracking-widest opacity-70">
                    {isUser ? "You (Doctor)" : "Patient"}
                  </div>
                  {text || <span className="opacity-50">…</span>}
                </div>
              </div>
            );
          })}
          {isLoading && (
            <div className="flex justify-start">
              <div className="rounded-2xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
                <Loader2 className="inline h-3 w-3 animate-spin" /> Patient thinking…
              </div>
            </div>
          )}
        </div>
        <form onSubmit={onSend} className="flex gap-2 border-t border-border p-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading || disabled}
            placeholder={disabled ? "Encounter complete" : "Ask the patient anything…"}
            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <Button type="submit" size="sm" disabled={isLoading || !input.trim() || disabled}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// ----- Exam panel (permanent dropdowns, mirrors student ward) -----

const TECHNIQUE_TONE: Record<string, string> = {
  INSPECTION: "text-sky-400 border-sky-500/30 bg-sky-500/10",
  PALPATION: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  PERCUSSION: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  AUSCULTATION: "text-violet-400 border-violet-500/30 bg-violet-500/10",
};

function ExamFixedPanel({
  examLookup, disabled, onPerform,
}: {
  examLookup: Map<string, ExamOrderResult>;
  disabled?: boolean;
  onPerform: (args: { systemKey: string; systemLabel: string; itemSlug: string; itemLabel: string; technique: string }) => Promise<void>;
}) {
  const [openKey, setOpenKey] = useState<string | null>("general");
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Bedside Examination</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {EXAM_SYSTEMS.map((sys) => {
          const open = openKey === sys.key;
          const done = sys.items.filter((i) => examLookup.has(i.slug)).length;
          return (
            <div key={sys.key} className="rounded-xl border border-border bg-card/50">
              <button
                type="button"
                onClick={() => setOpenKey(open ? null : sys.key)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
              >
                <div className="flex items-center gap-2">
                  <Stethoscope className="h-4 w-4 text-primary" />
                  <span className="text-sm font-semibold">{sys.label}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                    {done} / {sys.items.length}
                  </span>
                  <ChevronDown className={cn("h-4 w-4 transition", open && "rotate-180 text-primary")} />
                </div>
              </button>
              {open && (
                <div className="border-t border-border p-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    {sys.items.map((it) => {
                      const revealed = examLookup.get(it.slug);
                      const tone = TECHNIQUE_TONE[it.technique];
                      return (
                        <div key={it.slug} className="rounded-lg border border-border bg-background/40 p-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-sm font-medium">{it.label}</div>
                              <div className="mt-1 flex items-center gap-1.5">
                                <span className={cn(
                                  "rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-widest",
                                  tone,
                                )}>{it.technique}</span>
                              </div>
                            </div>
                            {revealed ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-emerald-400">
                                <CheckCircle2 className="h-3 w-3" /> Done
                              </span>
                            ) : (
                              <Button size="sm" variant="outline" disabled={disabled}
                                onClick={() => onPerform({
                                  systemKey: sys.key, systemLabel: sys.label,
                                  itemSlug: it.slug, itemLabel: it.label, technique: it.technique,
                                })}>
                                Perform
                              </Button>
                            )}
                          </div>
                          {revealed && (
                            <div className={cn(
                              "mt-2 rounded-md border-l-4 px-3 py-2 text-sm font-semibold leading-snug shadow-sm",
                              revealed.abnormal
                                ? "border-amber-500 bg-amber-100 text-amber-950 dark:bg-amber-500/25 dark:text-amber-50"
                                : "border-emerald-500 bg-emerald-100 text-emerald-950 dark:bg-emerald-500/25 dark:text-emerald-50",
                            )}>
                              {revealed.finding}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

// ----- Investigation panel (permanent catalog) -----

interface OrderRow {
  id: string; kind: string; label: string;
  ordered_at: string; available_at: string;
  result: unknown; resolved: boolean;
}

function InvestigationFixedPanel({
  orders, disabled, onOrder,
}: {
  orders: OrderRow[];
  disabled?: boolean;
  onOrder: (slug: string) => Promise<void>;
}) {
  const orderedSlugs = useMemo(() => {
    const m = new Map<string, OrderRow>();
    for (const o of orders) {
      const r = (o.result as Record<string, unknown> | null) ?? {};
      const slug = (r.slug as string | undefined) ?? o.label;
      m.set(slug, o);
    }
    return m;
  }, [orders]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof INVESTIGATIONS>();
    for (const inv of INVESTIGATIONS) {
      const list = map.get(inv.category) ?? [];
      list.push(inv);
      map.set(inv.category, list);
    }
    return Array.from(map.entries());
  }, []);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Investigations Catalog — {INVESTIGATIONS.length} tests</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {grouped.map(([cat, list]) => (
          <div key={cat} className="rounded-xl border border-border bg-card/40">
            <div className="border-b border-border px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              {cat}
            </div>
            <div className="grid gap-2 p-3 sm:grid-cols-2">
              {list.map((inv) => {
                const order = orderedSlugs.get(inv.slug);
                return (
                  <InvestigationRow
                    key={inv.slug}
                    label={inv.name}
                    description={inv.description}
                    estMinutes={inv.estMinutes}
                    order={order}
                    disabled={disabled}
                    onOrder={() => onOrder(inv.slug)}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function InvestigationRow({
  label, description, estMinutes, order, disabled, onOrder,
}: {
  label: string; description: string; estMinutes: number;
  order?: OrderRow; disabled?: boolean; onOrder: () => void;
}) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!order || order.resolved) return;
    const t = setInterval(() => setTick((x) => x + 1), 5_000);
    return () => clearInterval(t);
  }, [order]);

  const result = order?.result as { result?: string; flag?: string } | null;
  const isPending = order && !order.resolved;
  const dueIn = isPending && order
    ? Math.max(0, Math.round((new Date(order.available_at).getTime() - Date.now()) / 1000))
    : 0;

  return (
    <div className={cn(
      "rounded-lg border bg-background/40 p-3",
      order ? "border-primary/40" : "border-border",
    )}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <FlaskConical className="h-3.5 w-3.5 text-primary" />
            <span className="text-sm font-medium">{label}</span>
          </div>
          <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{description}</p>
          <div className="mt-1.5 flex items-center gap-3 text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {estMinutes}m</span>
          </div>
        </div>
        {!order && (
          <Button size="sm" variant="outline" onClick={onOrder} disabled={disabled}>Order</Button>
        )}
        {isPending && (
          <Badge variant="outline" className="text-[10px]">
            <Clock className="mr-1 h-3 w-3" />
            {dueIn > 60 ? `${Math.ceil(dueIn / 60)}m` : `${dueIn}s`}
          </Badge>
        )}
        {order && order.resolved && !result?.result && (
          <Badge variant="destructive" className="text-[10px]"><AlertTriangle className="mr-1 h-3 w-3" /> Err</Badge>
        )}
        {order && order.resolved && result?.result && (
          <Badge className={cn(
            "text-[10px]",
            result.flag === "critical" && "bg-rose-600 text-white",
            result.flag === "high" && "bg-amber-500 text-white",
            result.flag === "low" && "bg-amber-500 text-white",
            result.flag === "normal" && "bg-emerald-600 text-white",
          )}>
            {(result.flag ?? "result").toUpperCase()}
          </Badge>
        )}
      </div>
      {order && order.resolved && result?.result && (
        <div className={cn(
          "mt-2 rounded-md border-l-4 px-3 py-2 text-sm font-medium leading-snug shadow-sm",
          result.flag === "normal"
            ? "border-emerald-400 bg-emerald-500/15 text-emerald-50"
            : "border-amber-400 bg-amber-500/15 text-amber-50",
        )}>
          {result.result}
        </div>
      )}
    </div>
  );
}

// ----- Submit management (dropdown diagnosis) -----

type Disposition = "admit" | "discharge" | "refer" | "emergency_intervention" | "icu";

function SubmitManagementButton({
  sessionId, onComplete, submitFn,
}: {
  sessionId: string;
  onComplete: () => void;
  submitFn: ReturnType<typeof useServerFn<typeof submitAiSimManagement>>;
}) {
  const [open, setOpen] = useState(false);
  const [differentials, setDifferentials] = useState("");
  const [working, setWorking] = useState(DIAGNOSIS_OPTIONS[0]);
  const [plan, setPlan] = useState("");
  const [disposition, setDisposition] = useState<Disposition>("admit");

  const submitMut = useMutation({
    mutationFn: async () => {
      const userKey = getUserGeminiKey();
      if (!userKey) throw new Error("Add your API key first.");
      const diffList = differentials.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
      return submitFn({
        data: {
          sessionId, userKey,
          submission: {
            differentials: diffList,
            working_diagnosis: working,
            management_plan: plan,
            disposition,
          },
        },
      });
    },
    onSuccess: () => {
      toast.success("Debrief ready.");
      setOpen(false);
      onComplete();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Submission failed"),
  });

  if (!open) {
    return (
      <Button size="sm" onClick={() => setOpen(true)}>
        <ClipboardCheck className="h-4 w-4" /> Submit management
      </Button>
    );
  }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/80 p-4 backdrop-blur">
      <Card className="w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-base">Submit your management</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Field label="Working diagnosis">
            <select
              value={working} onChange={(e) => setWorking(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {DIAGNOSIS_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>
          <Field label="Differentials (comma- or newline-separated)">
            <Textarea rows={2} value={differentials} onChange={(e) => setDifferentials(e.target.value)} />
          </Field>
          <Field label="Management plan">
            <Textarea rows={4} value={plan} onChange={(e) => setPlan(e.target.value)} />
          </Field>
          <Field label="Disposition">
            <select
              value={disposition} onChange={(e) => setDisposition(e.target.value as Disposition)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              <option value="admit">Admit to ward</option>
              <option value="icu">Admit to ICU</option>
              <option value="discharge">Discharge</option>
              <option value="refer">Refer to another team</option>
              <option value="emergency_intervention">Emergency intervention</option>
            </select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={submitMut.isPending}>Cancel</Button>
            <Button
              onClick={() => submitMut.mutate()}
              disabled={submitMut.isPending || !plan.trim()}
            >
              {submitMut.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Calling attending…</> : "Finish & get debrief"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}

interface Debrief {
  hidden_diagnosis: string;
  working_diagnosis: string;
  correct: boolean;
  narrative: string;
  submission: {
    differentials: string[]; working_diagnosis: string;
    management_plan: string; disposition: string;
  };
  generated_at: string;
}

function DebriefCard({ debrief }: { debrief: Debrief }) {
  return (
    <Card className="mt-4 border-sky-500/30">
      <CardHeader>
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-sky-400">
          <Sparkles className="h-3.5 w-3.5" /> AI Attending Debrief
        </div>
        <CardTitle className="text-base">
          {debrief.correct ? "On the money: " : "Hidden diagnosis: "}
          <span className="text-primary">{debrief.hidden_diagnosis}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
          {debrief.narrative}
        </div>
      </CardContent>
    </Card>
  );
}
