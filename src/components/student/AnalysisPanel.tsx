"use client";

import { AlertCircle, GitCompare, Loader2, Sparkles } from "lucide-react";
import CanvasDiff from "./CanvasDiff";

export interface MockAnalysisResult {
  status: "idle" | "loading" | "success" | "error";
  isMock: boolean;
  mutatedCode: string;
  mutationSummary: string;
  errorMessage?: string;
}

interface AnalysisPanelProps {
  originalCode: string;
  analysis: MockAnalysisResult;
}

export default function AnalysisPanel({
  originalCode,
  analysis,
}: AnalysisPanelProps) {
  if (analysis.status === "idle") {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-10 text-center">
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-400">
          <GitCompare className="h-4 w-4" />
        </div>
        <h3 className="text-sm font-medium text-zinc-200">
          Ready for Mutation Analysis
        </h3>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-zinc-400">
          Click <span className="font-medium text-zinc-100">Analyze Code</span>{" "}
          to parse the Python AST, generate a controlled mutation, and launch
          your 3-probe viva.
        </p>
      </div>
    );
  }

  if (analysis.status === "loading") {
    return (
      <div className="space-y-4 rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-5 shadow-lg shadow-black/20">
        <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-300">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Parsing AST and executing mutation traces in sandbox...</span>
        </div>
        <div className="space-y-2.5 pt-1">
          <div className="h-3 w-3/4 animate-pulse rounded bg-zinc-800/80" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-zinc-800/80" />
          <div className="h-28 w-full animate-pulse rounded-lg bg-zinc-800/50" />
        </div>
      </div>
    );
  }

  if (analysis.status === "error") {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200"
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
        <div>
          <p className="font-medium text-red-200">Analysis Error</p>
          <p className="mt-0.5 text-xs text-red-300/90">
            {analysis.errorMessage ??
              "Analysis failed. Check your Python syntax and try again."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <section className="space-y-4 rounded-xl border border-zinc-800/90 bg-zinc-900/40 p-5 shadow-lg shadow-black/25">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-emerald-400" />
          <h2 className="text-sm font-semibold tracking-tight text-zinc-100">
            Mutation Diff Preview
          </h2>
        </div>

        {analysis.isMock ? (
          <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
            Mock Analysis
          </span>
        ) : (
          <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
            Deterministic Trace
          </span>
        )}
      </div>

      <CanvasDiff
        originalCode={originalCode}
        mutatedCode={analysis.mutatedCode}
        mutationSummary={analysis.mutationSummary}
      />
    </section>
  );
}