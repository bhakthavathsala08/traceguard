"use client";

import React, { useState } from "react";
import XRayPanel, { MutantRecord } from "./XRayPanel";
import TraceDivergenceTable from "./TraceDivergenceTable";
import TATriageReport from "./TATriageReport";

export interface JudgeDashboardProps {
  functionName?: string;
  sourceCode?: string;
  selectedMutant?: MutantRecord;
  generatedCount?: number;
  deadCount?: number;
  infiniteCount?: number;
  keptCount?: number;
  latencyMs?: number;
  tabSwitches?: number;
  windowBlurs?: number;
}

export default function JudgeDashboard({
  functionName,
  sourceCode,
  selectedMutant,
  generatedCount,
  deadCount,
  infiniteCount,
  keptCount,
  latencyMs,
  tabSwitches = 0,
  windowBlurs = 0,
}: JudgeDashboardProps) {
  const [view, setView] = useState<"overview" | "xray" | "triage">("overview");

  return (
    <div className="space-y-6">
      {/* Sub-navigation Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0F1420] px-5 py-3.5 print:hidden">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-indigo-400" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Judge X-Ray &amp; TA Triage Console
          </span>
        </div>

        <div className="flex rounded-lg border border-slate-800 bg-[#090D16] p-1 text-xs">
          <button
            type="button"
            onClick={() => setView("overview")}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              view === "overview"
                ? "bg-slate-800 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Full Console
          </button>
          <button
            type="button"
            onClick={() => setView("xray")}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              view === "xray"
                ? "bg-slate-800 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            AST &amp; State Matrix
          </button>
          <button
            type="button"
            onClick={() => setView("triage")}
            className={`rounded-md px-3 py-1.5 font-medium transition ${
              view === "triage"
                ? "bg-slate-800 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            TA Triage Report
          </button>
        </div>
      </div>

      {(view === "overview" || view === "xray") && (
        <>
          <XRayPanel
            functionName={functionName}
            sourceCode={sourceCode}
            mutant={selectedMutant}
            generatedCount={generatedCount}
            deadCount={deadCount}
            infiniteCount={infiniteCount}
            keptCount={keptCount}
            latencyMs={latencyMs}
          />
          <TraceDivergenceTable
            passingInput={selectedMutant?.passing_input}
            failingInput={selectedMutant?.failing_input}
            expectedReturn={selectedMutant?.expected_return}
            mutatedReturn={selectedMutant?.mutated_return}
            divergenceStep={selectedMutant?.divergence_step}
            lineNo={selectedMutant?.line_no}
            firstDivergence={selectedMutant?.first_divergence}
          />
        </>
      )}

      {(view === "overview" || view === "triage") && (
        <TATriageReport
          problemName={functionName ? `${functionName}.py` : undefined}
          tabSwitches={tabSwitches}
          windowBlurs={windowBlurs}
        />
      )}
    </div>
  );
}