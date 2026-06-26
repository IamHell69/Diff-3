// Live telemetry monitor: animated ECG strip + 5 vitals tiles.

import { useEffect, useRef, useState } from "react";
import { Activity, TrendingDown, TrendingUp } from "lucide-react";
import type { Vitals } from "@/lib/cases";
import { toneFor } from "@/lib/cases";
import { RHYTHM_BY_STAGE, type Stage } from "@/lib/telemetry";
import { cn } from "@/lib/utils";

export type RxStatus = "neutral" | "responding" | "deteriorating";

interface Props {
  vitals: Vitals;
  stage: Stage;
  rxStatus?: RxStatus;
}

const TONE_CLASSES: Record<"ok" | "warn" | "crit", string> = {
  ok: "text-emerald-400",
  warn: "text-amber-400",
  crit: "text-rose-400",
};

export function TelemetryMonitor({ vitals, stage, rxStatus = "neutral" }: Props) {
  const rhythm = RHYTHM_BY_STAGE[stage];
  const isDead = stage === "deceased";

  return (
    <div className="rounded-2xl border border-emerald-900/40 bg-[#020611] p-3 shadow-inner">
      <EcgStrip stage={stage} />
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        <Tile label="TEMP" unit="°C" value={isDead ? "—" : vitals.temp_c.toFixed(1)} tone={toneFor("temp_c", vitals.temp_c)} dead={isDead} />
        <Tile label="HR" unit="bpm" value={isDead ? "—" : String(vitals.hr)} tone={toneFor("hr", vitals.hr)} dead={isDead} />
        <Tile label="BP" unit="mmHg" value={isDead ? "—" : `${vitals.bp_sys}/${vitals.bp_dia}`} tone={toneFor("bp_sys", vitals.bp_sys)} dead={isDead} />
        <Tile label="SpO₂" unit="%" value={isDead ? "—" : String(vitals.spo2)} tone={toneFor("spo2", vitals.spo2)} dead={isDead} />
        <Tile label="RR" unit="/min" value={isDead ? "—" : String(vitals.rr)} tone={toneFor("rr", vitals.rr)} dead={isDead} />
      </div>
      <div className="mt-2 flex items-center justify-between px-1 text-[10px] uppercase tracking-widest text-emerald-500/70">
        <span className="inline-flex items-center gap-1">
          <Activity className="h-3 w-3" /> Telemetry feed (Lead II) — {rhythm}
        </span>
        <div className="flex items-center gap-2">
          {!isDead && rxStatus === "responding" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
              <TrendingUp className="h-3 w-3" /> Responding to Rx
            </span>
          )}
          {!isDead && rxStatus === "deteriorating" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 font-semibold text-rose-300">
              <TrendingDown className="h-3 w-3" /> Deteriorating
            </span>
          )}
          <span className="font-mono text-emerald-500/60">{isDead ? "ASYSTOLE" : "● LIVE"}</span>
        </div>
      </div>
    </div>
  );
}

function Tile({
  label,
  value,
  unit,
  tone,
  dead,
}: {
  label: string;
  value: string;
  unit: string;
  tone: "ok" | "warn" | "crit";
  dead: boolean;
}) {
  return (
    <div className="rounded-xl border border-emerald-900/40 bg-[#030a1a] px-3 py-2 text-center">
      <div className="text-[9px] font-medium uppercase tracking-widest text-emerald-300/70">{label}</div>
      <div
        className={cn(
          "mt-0.5 font-mono text-xl font-bold tabular-nums",
          dead ? "text-rose-600" : TONE_CLASSES[tone],
        )}
      >
        {value}
      </div>
      <div className="text-[9px] text-emerald-700/80">{unit}</div>
    </div>
  );
}

function EcgStrip({ stage }: { stage: Stage }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [w, setW] = useState(800);

  useEffect(() => {
    const el = ref.current?.parentElement;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const H = 80;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = H * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${H}px`;
    ctx.scale(dpr, dpr);

    let raf = 0;
    let offset = 0;
    const speed = stage === "deceased" ? 0 : stage === "unstable" ? 2.4 : stage === "critical" ? 1.8 : stage === "worsening" ? 1.6 : 1.4;

    const drawGrid = () => {
      ctx.fillStyle = "#020611";
      ctx.fillRect(0, 0, w, H);
      ctx.strokeStyle = "rgba(16, 185, 129, 0.15)";
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
      for (let y = 0; y < H; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    };

    const ecgY = (xRaw: number, stg: Stage) => {
      const mid = H / 2;
      if (stg === "deceased") return mid; // flatline
      const period = stg === "unstable" ? 36 : stg === "critical" ? 50 : stg === "worsening" ? 60 : 80;
      const x = ((xRaw % period) + period) % period;
      const amp = stg === "unstable" ? 18 : 22;
      if (stg === "unstable") {
        // chaotic VT-ish: sine + noise
        return mid + Math.sin(xRaw * 0.5) * amp + Math.sin(xRaw * 1.3) * 8;
      }
      // PQRST-ish
      const p = period * 0.15;
      const q = period * 0.4;
      const r = period * 0.45;
      const s = period * 0.5;
      const t = period * 0.75;
      if (x < p) return mid - Math.sin((x / p) * Math.PI) * 4; // P wave
      if (x < q) return mid; // PR segment
      if (x < r) return mid + ((x - q) / (r - q)) * 10; // Q dip
      if (x < s) return mid - ((x - r) / (s - r)) * amp * 2 + 10; // R peak
      if (x < t) return mid + ((x - s) / (t - s)) * 6; // S
      if (x < t + 12) return mid - Math.sin(((x - t) / 12) * Math.PI) * 6; // T
      return mid;
    };

    const tick = () => {
      drawGrid();
      offset += speed;
      ctx.strokeStyle = stage === "deceased" ? "#9f1239" : "#34d399";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let x = 0; x < w; x++) {
        const y = ecgY(x + offset, stage);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [w, stage]);

  return (
    <div className="overflow-hidden rounded-xl border border-emerald-900/40">
      <canvas ref={ref} />
    </div>
  );
}
