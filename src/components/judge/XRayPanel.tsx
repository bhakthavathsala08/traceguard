"use client";

import React, { useState } from "react";

export interface MutantRecord {
  priority?: number;
  mutant_id?: string;
  line_no?: number;
  original_line?: string;
  mutated_line?: string;
  operator?: string;
  outcome_class?: string;
  passing_input?: unknown;
  failing_input?: unknown;
  expected_return?: string;
  mutated_return?: string;
  divergence_step?: number;
  first_divergence?: Record<string, unknown>;
}

export interface XRayPanelProps {
  functionName?: string;
  sourceCode?: string;
  mutant?: MutantRecord;
  generatedCount?: number;
  deadCount?: number;
  infiniteCount?: number;
  keptCount?: number;
  latencyMs?: number;
  sandboxStatus?: "Isolated WASM" | "Watchdog Halted" | "Blocked";
}

const DEFAULT_CODE = `def binary_search(arr, target):
    left, right = 0, len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`;

const DEFAULT_MUTANT: MutantRecord = {
  priority: 1,
  mutant_id: "m_01",
  line_no: 3,
  original_line: "while left <= right:",
  mutated_line: "while left < right:",
  operator: "BOUNDARY_SHIFT",
  outcome_class: "SELECTIVE_FAILURE",
  passing_input: [[1, 3, 5, 7, 9], 5],
  failing_input: [[1, 3, 5, 7, 9], 9],
  expected_return: "4",
  mutated_return: "-1",
  divergence_step: 14,
};

export default function XRayPanel({
  functionName = "binary_search",
  sourceCode = DEFAULT_CODE,
  mutant = DEFAULT_MUTANT,
  generatedCount = 9,
  deadCount = 2,
  infiniteCount = 0,
  keptCount = 3,
  latencyMs = 48,
  sandboxStatus = "Isolated WASM",
}: XRayPanelProps) {
  const [copied, setCopied] = useState(false);
  const [showRawJson, setShowRawJson] = useState(false);

  const lines = sourceCode.split("\n");
  const targetLine = mutant.line_no ?? 3;

  const handleCopyDiff = () => {
    const diffText = `- ${mutant.original_line ?? ""}\n+ ${mutant.mutated_line ?? ""}`;
    navigator.clipboard?.writeText(diffText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const statusBadgeStyle =
    sandboxStatus === "Isolated WASM"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
      : sandboxStatus === "Watchdog Halted"
      ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
      : "border-rose-500/30 bg-rose-500/10 text-rose-300";

  const statusDotStyle =
    sandboxStatus === "Isolated WASM"
      ? "bg-emerald-400"
      : sandboxStatus === "Watchdog Halted"
      ? "bg-amber-400"
      : "bg-rose-400";

  return (
    <section className="overflow-hidden rounded-xl border border-slate-800 bg-[#0F1420] shadow-lg">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/90 px-6 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-semibold tracking-tight text-slate-100">
              AST Mutation &amp; Sandbox Telemetry
            </h2>
            <span className="rounded-md border border-slate-700/80 bg-slate-800/70 px-2 py-0.5 font-mono text-xs text-slate-200">
              {functionName}()
            </span>
            {mutant.operator && (
              <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-300">
                {mutant.operator}
              </span>
            )}
            {mutant.outcome_class && (
              <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-300">
                {mutant.outcome_class}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Deterministic <code className="text-slate-300">ast.NodeTransformer</code> injection verified inside WebAssembly sandbox
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${statusBadgeStyle}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusDotStyle}`} />
            {sandboxStatus}
          </span>
          <span className="rounded-full border border-slate-700/80 bg-slate-900 px-3 py-1 font-mono text-xs tabular-nums text-slate-300">
            {latencyMs} ms
          </span>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 divide-y divide-slate-800/90 border-b border-slate-800/90 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        <div className="px-6 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Mutants Generated
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-100">
            {generatedCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">4 deterministic AST rules</p>
        </div>

        <div className="px-6 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Dead / Equivalent
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-300">
            {deadCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">Pruned by saliency filter</p>
        </div>

        <div className="px-6 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Infinite / Watchdog
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-amber-300">
            {infiniteCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">3,000-step / 1.5s cap</p>
        </div>

        <div className="px-6 py-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            High-Signal Kept
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-400">
            {keptCount}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Active ID: <span className="font-mono text-slate-300">{mutant.mutant_id ?? "m_01"}</span>
          </p>
        </div>
      </div>

      {/* Unified Syntax Diff Viewer */}
      <div className="p-6">
        <div className="overflow-hidden rounded-lg border border-slate-800 bg-[#090D16]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/70 px-4 py-2.5">
            <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
              <span>{functionName}.py</span>
              <span className="text-slate-600">→</span>
              <span className="text-slate-200">
                mutant_{mutant.mutant_id ?? "m_01"}.py (Line {targetLine})
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowRawJson((prev) => !prev)}
                className="rounded border border-slate-700/90 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:bg-slate-700 hover:text-white"
              >
                {showRawJson ? "Hide Raw JSON" : "Inspect Raw JSON"}
              </button>
              <button
                type="button"
                onClick={handleCopyDiff}
                className="rounded border border-slate-700/90 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:bg-slate-700 hover:text-white"
              >
                {copied ? "Copied" : "Copy Diff"}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto py-2.5 font-mono text-xs leading-6">
            {lines.map((line, index) => {
              const lineNum = index + 1;
              if (lineNum === targetLine && mutant.original_line && mutant.mutated_line) {
                const indent = line.match(/^\s*/)?.[0] ?? "";
                return (
                  <React.Fragment key={lineNum}>
                    <div className="flex bg-rose-500/10 px-4 text-rose-200">
                      <span className="w-10 select-none pr-4 text-right tabular-nums text-rose-400/70">
                        {lineNum}
                      </span>
                      <span className="w-5 select-none font-bold text-rose-400">-</span>
                      <pre className="whitespace-pre">{`${indent}${mutant.original_line.trim()}`}</pre>
                    </div>
                    <div className="flex bg-emerald-500/10 px-4 text-emerald-200">
                      <span className="w-10 select-none pr-4 text-right tabular-nums text-emerald-400/70">
                        {lineNum}
                      </span>
                      <span className="w-5 select-none font-bold text-emerald-400">+</span>
                      <pre className="whitespace-pre">{`${indent}${mutant.mutated_line.trim()}`}</pre>
                    </div>
                  </React.Fragment>
                );
              }

              return (
                <div
                  key={lineNum}
                  className="flex px-4 text-slate-300 transition hover:bg-slate-900/60"
                >
                  <span className="w-10 select-none pr-4 text-right tabular-nums text-slate-600">
                    {lineNum}
                  </span>
                  <span className="w-5 select-none text-slate-700"> </span>
                  <pre className="whitespace-pre">{line}</pre>
                </div>
              );
            })}
          </div>
        </div>

        {/* Collapsible Raw Payload Drawer */}
        {showRawJson && (
          <pre className="mt-4 max-h-64 overflow-auto rounded-lg border border-slate-800 bg-[#090D16] p-4 font-mono text-xs text-slate-300">
            {JSON.stringify(mutant, null, 2)}
          </pre>
        )}
      </div>
    </section>
  );
}