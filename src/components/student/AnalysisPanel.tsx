"use client";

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
      <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-900/40 p-6 text-center text-sm text-zinc-400">
        Click <span className="text-zinc-200 font-medium">Analyze Code</span> to
        generate a mutation diff and prepare viva probes.
      </div>
    );
  }

  if (analysis.status === "loading") {
    return (
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-6 text-sm text-zinc-300">
        Running AST parse and mutation trace...
      </div>
    );
  }

  if (analysis.status === "error") {
    return (
      <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
        {analysis.errorMessage ?? "Analysis failed. Check your Python code and try again."}
      </div>
    );
  }

  return (
    <section className="space-y-4 rounded-lg border border-zinc-800 bg-zinc-900/40 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-100">
          Mutation Diff Preview
        </h2>
        {analysis.isMock && (
          <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-300">
            Mock Analysis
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