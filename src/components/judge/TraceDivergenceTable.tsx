"use client";

import React from "react";

export interface TraceStepItem {
  step: number;
  line: number;
  symbol: string;
  originalValue: string;
  mutatedValue: string;
  diverged: boolean;
}

export interface TraceDivergenceTableProps {
  passingInput?: unknown;
  failingInput?: unknown;
  expectedReturn?: string;
  mutatedReturn?: string;
  divergenceStep?: number;
  lineNo?: number;
  firstDivergence?: Record<string, unknown>;
  steps?: TraceStepItem[];
}

function formatValue(val: unknown): string {
  if (val === undefined) return "—";
  if (typeof val === "string") return val;
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

const DEFAULT_STEPS: TraceStepItem[] = [
  { step: 1, line: 2, symbol: "left, right", originalValue: "0, 4", mutatedValue: "0, 4", diverged: false },
  { step: 4, line: 4, symbol: "mid", originalValue: "2", mutatedValue: "2", diverged: false },
  { step: 6, line: 8, symbol: "left", originalValue: "3", mutatedValue: "3", diverged: false },
  { step: 10, line: 8, symbol: "left", originalValue: "4", mutatedValue: "4", diverged: false },
  {
    step: 14,
    line: 3,
    symbol: "while_cond",
    originalValue: "True (4 <= 4)",
    mutatedValue: "False (4 < 4)",
    diverged: true,
  },
  { step: 15, line: 11, symbol: "return", originalValue: "4", mutatedValue: "-1", diverged: true },
];

export default function TraceDivergenceTable({
  passingInput = [[1, 3, 5, 7, 9], 5],
  failingInput = [[1, 3, 5, 7, 9], 9],
  expectedReturn = "4",
  mutatedReturn = "-1",
  divergenceStep = 14,
  lineNo = 3,
  firstDivergence,
  steps,
}: TraceDivergenceTableProps) {
  const resolvedSteps: TraceStepItem[] = React.useMemo(() => {
    if (steps && steps.length > 0) return steps;

    if (firstDivergence && typeof firstDivergence === "object") {
      const entries = Object.entries(firstDivergence);
      if (entries.length > 0) {
        return entries.map(([key, val], idx) => {
          const record = val && typeof val === "object" ? (val as Record<string, unknown>) : null;
          const orig = record && "original" in record ? formatValue(record.original) : formatValue(val);
          const mut = record && "mutated" in record ? formatValue(record.mutated) : "Diverged";
          return {
            step: (divergenceStep ?? 1) + idx,
            line: lineNo ?? 3,
            symbol: key,
            originalValue: orig,
            mutatedValue: mut,
            diverged: orig !== mut,
          };
        });
      }
    }

    return DEFAULT_STEPS;
  }, [steps, firstDivergence, divergenceStep, lineNo]);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#0F1420] shadow-lg">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/90 px-6 py-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-100">
            Execution State Divergence Matrix
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Selective-failure proof captured via <code className="text-slate-300">sys.settrace</code> state snapshots
          </p>
        </div>

        <span className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-1 font-mono text-xs font-medium tabular-nums text-rose-300">
          First Divergence: Step #{divergenceStep} (Line {lineNo})
        </span>
      </div>

      {/* Passing vs Failing Input Summary Strip */}
      <div className="grid grid-cols-1 divide-y divide-slate-800/90 border-b border-slate-800/90 bg-[#090D16]/70 md:grid-cols-2 md:divide-x md:divide-y-0">
        <div className="px-6 py-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Control Input (Passes Both)
            </span>
            <span className="font-mono text-xs text-slate-400">
              Output: <strong className="text-emerald-300">Invariant</strong>
            </span>
          </div>
          <p className="mt-1.5 truncate font-mono text-xs text-slate-200">
            {formatValue(passingInput)}
          </p>
        </div>

        <div className="px-6 py-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-400">
              Counterexample Input (Diverges)
            </span>
            <span className="font-mono text-xs text-slate-400">
              Expected <strong className="text-emerald-300">{expectedReturn}</strong> → Got{" "}
              <strong className="text-rose-300">{mutatedReturn}</strong>
            </span>
          </div>
          <p className="mt-1.5 truncate font-mono text-xs text-slate-200">
            {formatValue(failingInput)}
          </p>
        </div>
      </div>

      {/* State Comparison Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <th className="px-6 py-3">Step</th>
              <th className="px-4 py-3">Line</th>
              <th className="px-4 py-3">Symbol / Frame</th>
              <th className="px-4 py-3">Original Execution</th>
              <th className="px-4 py-3">Mutated Execution</th>
              <th className="px-6 py-3 text-right">State</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 font-mono">
            {resolvedSteps.map((row) => (
              <tr
                key={`${row.step}-${row.symbol}`}
                className={
                  row.diverged
                    ? "bg-rose-500/10 text-slate-100"
                    : "text-slate-300 transition hover:bg-slate-800/30"
                }
              >
                <td className="px-6 py-3 tabular-nums text-slate-400">#{row.step}</td>
                <td className="px-4 py-3 tabular-nums text-slate-400">L{row.line}</td>
                <td className="px-4 py-3 font-semibold text-slate-200">{row.symbol}</td>
                <td className="px-4 py-3 text-emerald-300">{row.originalValue}</td>
                <td
                  className={`px-4 py-3 ${
                    row.diverged ? "font-semibold text-rose-300" : "text-slate-300"
                  }`}
                >
                  {row.mutatedValue}
                </td>
                <td className="px-6 py-3 text-right font-sans">
                  {row.diverged ? (
                    <span className="inline-flex items-center rounded border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-300">
                      Diverged
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded border border-slate-700/80 bg-slate-800/70 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-400">
                      Match
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}