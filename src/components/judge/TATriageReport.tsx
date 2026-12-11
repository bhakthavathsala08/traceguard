"use client";

import React from "react";

export type TriageStatus =
  | "Verified"
  | "Concept Gap Identified"
  | "Oral Spot-Check Recommended";

export interface VivaProbeSummary {
  id: string;
  label: string;
  category: string;
  passed: boolean;
  rationale: string;
}

export interface TATriageReportProps {
  submissionId?: string;
  studentId?: string;
  problemName?: string;
  status?: TriageStatus;
  tabSwitches?: number;
  windowBlurs?: number;
  medianSeconds?: number;
  probes?: VivaProbeSummary[];
  taGuidance?: string;
}

const DEFAULT_PROBES: VivaProbeSummary[] = [
  {
    id: "P1",
    label: "Probe 1: Behavioral Failure Mode",
    category: "Boundary Impact",
    passed: true,
    rationale:
      "Identified that changing while left <= right to while left < right skips the final single-element check when left == right.",
  },
  {
    id: "P2",
    label: "Probe 2: Counterexample Selection",
    category: "Input Sensitivity",
    passed: true,
    rationale:
      "Correctly distinguished passing input ([1, 3, 5, 7, 9], 5) from boundary-failing input ([1, 3, 5, 7, 9], 9).",
  },
  {
    id: "P3",
    label: "Probe 3: Trace-Grounded Rationale",
    category: "Conceptual Why",
    passed: true,
    rationale:
      "Articulated loop termination invariant clearly within the 60-second window without requiring mental arithmetic.",
  },
];

export default function TATriageReport({
  submissionId = "TG-2026-0419",
  studentId = "student_cs101_042",
  problemName = "binary_search.py",
  status = "Verified",
  tabSwitches = 0,
  windowBlurs = 0,
  medianSeconds = 17.2,
  probes = DEFAULT_PROBES,
  taGuidance = "Comprehension verified. No manual TA viva required; candidate demonstrated accurate mental model of inclusive search bounds.",
}: TATriageReportProps) {
  const statusBadge =
    status === "Verified"
      ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300 print:border-emerald-700 print:bg-emerald-50 print:text-emerald-800"
      : status === "Concept Gap Identified"
      ? "border-amber-500/30 bg-amber-500/15 text-amber-300 print:border-amber-700 print:bg-amber-50 print:text-amber-800"
      : "border-rose-500/30 bg-rose-500/15 text-rose-300 print:border-rose-700 print:bg-rose-50 print:text-rose-800";

  return (
    <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#0F1420] shadow-lg print:border-slate-300 print:bg-white print:text-slate-900 print:shadow-none">
      {/* Top Report Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/90 px-6 py-5 print:border-slate-300">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-indigo-400 print:text-indigo-700">
              TA Triage &amp; Comprehension Report
            </span>
            <span className="font-mono text-xs text-slate-500">#{submissionId}</span>
          </div>
          <h2 className="mt-1 text-lg font-semibold tracking-tight text-slate-100 print:text-slate-900">
            Artifact: <span className="font-mono">{problemName}</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-400 print:text-slate-600">
            Candidate Identifier:{" "}
            <span className="font-mono text-slate-300 print:text-slate-800">{studentId}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className={`rounded-full border px-3.5 py-1 text-xs font-semibold ${statusBadge}`}>
            {status}
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-700 print:hidden"
          >
            Export PDF
          </button>
        </div>
      </div>

      {/* 3-Probe Diagnostic Grid */}
      <div className="grid gap-4 p-6 md:grid-cols-3">
        {probes.map((probe) => (
          <div
            key={probe.id}
            className="rounded-lg border border-slate-800 bg-[#090D16] p-4 print:border-slate-300 print:bg-slate-50"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-600">
                {probe.category}
              </span>
              <span
                className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                  probe.passed
                    ? "bg-emerald-500/15 text-emerald-300 print:bg-emerald-100 print:text-emerald-800"
                    : "bg-rose-500/15 text-rose-300 print:bg-rose-100 print:text-rose-800"
                }`}
              >
                {probe.passed ? "Verified" : "Gap"}
              </span>
            </div>
            <h3 className="mt-2 text-sm font-semibold text-slate-100 print:text-slate-900">
              {probe.label}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400 print:text-slate-700">
              {probe.rationale}
            </p>
          </div>
        ))}
      </div>

      {/* Passive Session Integrity Strip */}
      <div className="grid grid-cols-1 divide-y divide-slate-800/90 border-t border-slate-800/90 bg-[#090D16]/60 sm:grid-cols-3 sm:divide-x sm:divide-y-0 print:border-slate-300 print:bg-white">
        <div className="px-6 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-500">
            Anti-Bypass Protection
          </p>
          <p className="mt-0.5 text-xs font-medium text-slate-200 print:text-slate-800">
            Canvas Diff Rendering Active
          </p>
        </div>
        <div className="px-6 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-500">
            Focus Telemetry (Neutral)
          </p>
          <p className="mt-0.5 font-mono text-xs font-medium tabular-nums text-slate-200 print:text-slate-800">
            {tabSwitches} tab switches &bull; {windowBlurs} window blurs
          </p>
        </div>
        <div className="px-6 py-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:text-slate-500">
            Response Pace
          </p>
          <p className="mt-0.5 font-mono text-xs font-medium tabular-nums text-slate-200 print:text-slate-800">
            {medianSeconds}s median per probe
          </p>
        </div>
      </div>

      {/* Formative TA Action Footer */}
      <div className="border-t border-slate-800/90 px-6 py-4 print:border-slate-300">
        <p className="text-xs leading-relaxed text-slate-300 print:text-slate-800">
          <span className="font-semibold text-slate-100 print:text-slate-950">
            Triage Recommendation:{" "}
          </span>
          {taGuidance}
        </p>
      </div>
    </section>
  );
}