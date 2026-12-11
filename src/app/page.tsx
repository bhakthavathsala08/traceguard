"use client";

import { useEffect, useState } from "react";
import CodeEditor from "@/components/student/CodeEditor";
import ModeToggle, { WorkspaceMode } from "@/components/student/ModeToggle";
import AnalysisPanel, {
  MockAnalysisResult,
} from "@/components/student/AnalysisPanel";
import VivaWizard, {
  VivaProbe,
  VivaResponse,
} from "@/components/student/VivaWizard";
import IntegrityPanel from "@/components/student/IntegrityPanel";
import { DEMO_ALGORITHMS } from "@/lib/demoAlgorithms";
import { pyodideClient } from "@/lib/pyodideClient";
import { runAnalysisPipeline } from "@/lib/pipeline";
import type {
  FirstDivergence,
  GradeResponse,
  MutantRecord,
  TraceAnalysisResult,
} from "@/types/traceguard";

function buildMutatedCode(
  code: string,
  lineNo: number,
  mutatedLine: string
): string {
  const lines = code.split("\n");
  const idx = lineNo - 1;
  if (idx >= 0 && idx < lines.length) {
    const indent = lines[idx].match(/^(\s*)/)?.[1] ?? "";
    lines[idx] = `${indent}${mutatedLine}`;
  }
  return lines.join("\n");
}

function buildLiveProbes(mutant: MutantRecord): VivaProbe[] {
  const passingSample = mutant.passing_inputs?.[0];
  const div = mutant.first_divergence;

  return [
    {
      id: `${mutant.mutant_id}-p1`,
      question: passingSample
        ? `Line ${mutant.line_no} was mutated from \`${mutant.original_line}\` to \`${mutant.mutated_line}\`. Why does input ${passingSample} still pass while ${mutant.failing_input} fails?`
        : `Line ${mutant.line_no} was mutated from \`${mutant.original_line}\` to \`${mutant.mutated_line}\`. Explain how this change breaks execution on input ${mutant.failing_input}.`,
    },
    {
      id: `${mutant.mutant_id}-p2`,
      question: div
        ? `At execution step ${div.step} (line ${div.line_no}), the original and mutated traces diverge. Which local variable or branch changes first, and why?`
        : `Trace the mutated function step-by-step on ${mutant.failing_input}. Which variable or control-flow decision diverges first from your original code?`,
    },
    {
      id: `${mutant.mutant_id}-p3`,
      question: mutant.error_type
        ? `On input ${mutant.failing_input}, your original code returns ${mutant.original_return}, whereas the mutant raises ${mutant.error_type}. What invariant in your original code prevented this failure?`
        : `On input ${mutant.failing_input}, your original code returns ${mutant.original_return}, while the mutant returns ${mutant.mutated_return}. How would you fix or defend line ${mutant.line_no}?`,
    },
  ];
}

function toFirstDivergence(mutant: MutantRecord): FirstDivergence {
  const raw = mutant.first_divergence as unknown as Record<string, unknown> | null | undefined;
  const toStringMap = (obj: unknown): Record<string, string> => {
    if (!obj || typeof obj !== "object") return {};
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>).map(([k, v]) => [
        k,
        String(v),
      ])
    );
  };

  return {
    step: Number(raw?.step ?? 1),
    line: Number(raw?.line_no ?? raw?.line ?? mutant.line_no),
    originalLocals: toStringMap(raw?.original_locals ?? raw?.orig_locals ?? {}),
    mutatedLocals: toStringMap(raw?.mutated_locals ?? raw?.mut_locals ?? {}),
    summary: String(
      raw?.summary ??
        `Line ${mutant.line_no} mutated from '${mutant.original_line}' to '${mutant.mutated_line}'; original returned ${mutant.original_return} vs mutated ${mutant.error_type ?? mutant.mutated_return}.`
    ),
  };
}

export default function Home() {
  const [selectedId, setSelectedId] = useState(DEMO_ALGORITHMS[0].id);
  const [code, setCode] = useState(DEMO_ALGORITHMS[0].code);
  const [mode, setMode] = useState<WorkspaceMode>("student");
  const [wasmReady, setWasmReady] = useState(false);
  const [inputSource, setInputSource] = useState<"API" | "FALLBACK" | null>(
    null
  );
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [liveAnalysis, setLiveAnalysis] = useState<TraceAnalysisResult | null>(
    null
  );
  const [probes, setProbes] = useState<VivaProbe[]>([]);
  const [vivaResponses, setVivaResponses] = useState<VivaResponse[]>([]);
  const [vivaGrade, setVivaGrade] = useState<GradeResponse | null>(null);
  const [gradingStatus, setGradingStatus] = useState<
    "idle" | "grading" | "done" | "error"
  >("idle");
  const [analysis, setAnalysis] = useState<MockAnalysisResult>({
    status: "idle",
    isMock: false,
    mutatedCode: "",
    mutationSummary: "",
  });

  useEffect(() => {
    pyodideClient
      .warmup()
      .then(() => setWasmReady(true))
      .catch(() => setWasmReady(false));
  }, []);

  const currentAlgo =
    DEMO_ALGORITHMS.find((a) => a.id === selectedId) ?? DEMO_ALGORITHMS[0];

  const resetVivaState = () => {
    setVivaResponses([]);
    setVivaGrade(null);
    setGradingStatus("idle");
  };

  const handleAlgorithmChange = (id: string) => {
    setSelectedId(id);
    const next = DEMO_ALGORITHMS.find((a) => a.id === id);
    if (next) {
      setCode(next.code);
      setLiveAnalysis(null);
      setProbes([]);
      setInputSource(null);
      setLatencyMs(null);
      resetVivaState();
      setAnalysis({
        status: "idle",
        isMock: false,
        mutatedCode: "",
        mutationSummary: "",
      });
    }
  };

  const handleAnalyze = async () => {
    if (!code.trim()) {
      setAnalysis({
        status: "error",
        isMock: false,
        mutatedCode: "",
        mutationSummary: "",
        errorMessage: "Please enter Python code before running analysis.",
      });
      return;
    }

    resetVivaState();
    setAnalysis({
      status: "loading",
      isMock: false,
      mutatedCode: "",
      mutationSummary: "",
    });

    const out = await runAnalysisPipeline(code, 2000);
    setInputSource(out.inputSource);
    setLatencyMs(out.latencyMs);

    if (out.status !== "OK" || !out.result) {
      setLiveAnalysis(null);
      setProbes([]);
      setAnalysis({
        status: "error",
        isMock: false,
        mutatedCode: "",
        mutationSummary: "",
        errorMessage: out.error || "Analysis failed in sandbox.",
      });
      return;
    }

    const topMutant = out.result.mutants?.[0];
    if (!topMutant) {
      setLiveAnalysis(out.result);
      setProbes([]);
      setAnalysis({
        status: "error",
        isMock: false,
        mutatedCode: "",
        mutationSummary: "",
        errorMessage:
          "No surviving behavioral mutants found for this function. Try adding a loop or conditional branch.",
      });
      return;
    }

    const mutatedCode = buildMutatedCode(
      code,
      topMutant.line_no,
      topMutant.mutated_line
    );
    const mutationSummary = `[${topMutant.operator} • ${topMutant.outcome_class}] Line ${topMutant.line_no}: \`${topMutant.original_line}\` → \`${topMutant.mutated_line}\` (fails on ${topMutant.failing_input}, ${out.latencyMs}ms via ${out.inputSource}).`;

    setLiveAnalysis(out.result);
    setProbes(buildLiveProbes(topMutant));
    setAnalysis({
      status: "success",
      isMock: false,
      mutatedCode,
      mutationSummary,
    });
  };

  const handleVivaComplete = async (responses: VivaResponse[]) => {
    setVivaResponses(responses);
    const topMutant = liveAnalysis?.mutants?.[0];
    if (!topMutant) return;

    setGradingStatus("grading");
    const studentAnswer = responses
      .map((r, i) => `Probe ${i + 1}: ${r.answer.trim() || "(no answer)"}`)
      .join("\n");

    try {
      const res = await fetch("/api/grade-explanation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentAnswer,
          firstDivergence: toFirstDivergence(topMutant),
          failingInput: { label: String(topMutant.failing_input) },
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const graded = (await res.json()) as GradeResponse;
      setVivaGrade(graded);
      setGradingStatus("done");
    } catch {
      setGradingStatus("error");
    }
  };

  const verdictBadgeClass =
    vivaGrade?.verdict === "Pass"
      ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
      : vivaGrade?.verdict === "Partial"
        ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
        : "border-rose-500/40 bg-rose-500/15 text-rose-300";

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-6 md:p-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">TraceGuard</h1>
            <p className="text-sm text-zinc-400">
              {mode === "student" ? "Student Workspace" : "Judge X-Ray View"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <ModeToggle mode={mode} onChange={setMode} />
            <span
              className={`rounded-md border px-2.5 py-1 text-xs ${
                wasmReady
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              {wasmReady
                ? inputSource
                  ? `Live WASM • ${inputSource}${latencyMs ? ` (${latencyMs}ms)` : ""}`
                  : "Live WASM Ready"
                : "Warming WASM..."}
            </span>
          </div>
        </header>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <label htmlFor="demo-select" className="text-xs text-zinc-400">
                Sample:
              </label>
              <select
                id="demo-select"
                value={selectedId}
                onChange={(e) => handleAlgorithmChange(e.target.value)}
                className="rounded-md border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-100 focus:border-zinc-600 focus:outline-none"
              >
                {DEMO_ALGORITHMS.map((algo) => (
                  <option key={algo.id} value={algo.id}>
                    {algo.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs text-zinc-400">
                {currentAlgo.filename} • {code.split("\n").length} lines
              </span>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={analysis.status === "loading"}
                className="rounded-md bg-zinc-100 px-3.5 py-1.5 text-xs font-medium text-zinc-950 transition-colors hover:bg-zinc-200 disabled:opacity-50"
              >
                {analysis.status === "loading" ? "Analyzing..." : "Analyze Code"}
              </button>
            </div>
          </div>

          <CodeEditor value={code} onChange={setCode} />
        </section>

        <AnalysisPanel originalCode={code} analysis={analysis} />

        {mode === "judge" && liveAnalysis && (
          <section className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
              <span className="font-semibold text-emerald-400">
                Judge X-Ray Telemetry ({liveAnalysis.func_name})
              </span>
              <span>
                Generated: {liveAnalysis.telemetry.total_generated} • Dead:{" "}
                {liveAnalysis.telemetry.filtered_dead} • Infinite:{" "}
                {liveAnalysis.telemetry.filtered_infinite} • Kept:{" "}
                {liveAnalysis.telemetry.kept}
              </span>
            </div>

            {vivaGrade && (
              <div className="rounded-md border border-zinc-800 bg-zinc-950/80 p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-zinc-200">
                    Student Viva Verdict
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 font-semibold ${verdictBadgeClass}`}
                  >
                    {vivaGrade.verdict}
                  </span>
                </div>
                <p className="text-zinc-400">{vivaGrade.feedback}</p>
              </div>
            )}

            <pre className="max-h-72 overflow-auto rounded bg-zinc-950 p-3 text-xs text-zinc-300">
              {JSON.stringify(liveAnalysis.mutants[0], null, 2)}
            </pre>
          </section>
        )}

        {mode === "student" && analysis.status === "success" && (
          <>
            <VivaWizard probes={probes} onComplete={handleVivaComplete} />

            {gradingStatus !== "idle" && (
              <section className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-zinc-100">
                    Viva Verification Scorecard
                  </h2>
                  {gradingStatus === "grading" && (
                    <span className="text-xs text-amber-300">
                      Grading against execution trace...
                    </span>
                  )}
                  {gradingStatus === "done" && vivaGrade && (
                    <span
                      className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${verdictBadgeClass}`}
                    >
                      {vivaGrade.verdict} •{" "}
                      {vivaGrade.matchedConcept
                        ? "Concept Verified"
                        : "Needs Review"}
                    </span>
                  )}
                </div>

                {gradingStatus === "error" && (
                  <p className="text-xs text-rose-400">
                    Could not reach /api/grade-explanation. Please try again.
                  </p>
                )}

                {gradingStatus === "done" && vivaGrade && (
                  <>
                    <p className="text-sm text-zinc-300 leading-relaxed">
                      {vivaGrade.feedback}
                    </p>
                    <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3">
                      {vivaResponses.map((r, idx) => (
                        <div
                          key={r.probeId}
                          className="rounded-md border border-zinc-800 bg-zinc-950/70 p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between text-zinc-400">
                            <span>Probe {idx + 1}</span>
                            <span>
                              {(r.latencyMs / 1000).toFixed(1)}s
                              {r.timedOut ? " (timeout)" : ""}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-zinc-200">
                            {r.answer.trim() || "(no response)"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </section>
            )}

            <IntegrityPanel isTracking={true} />
          </>
        )}
      </div>
    </main>
  );
}
