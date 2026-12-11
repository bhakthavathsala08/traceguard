"use client";

import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Play,
  Loader2,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Terminal,
} from "lucide-react";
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
import WorkflowStepper from "@/components/student/WorkflowStepper";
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
  const raw = mutant.first_divergence as unknown as
    | Record<string, unknown>
    | null
    | undefined;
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

  const currentStep: 1 | 2 | 3 =
    analysis.status === "success"
      ? vivaResponses.length > 0 || gradingStatus !== "idle"
        ? 3
        : 2
      : 1;

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-zinc-100">
                TraceGuard
              </h1>
              <p className="text-xs text-zinc-400">
                {mode === "student"
                  ? "Student Verification Workspace"
                  : "Judge X-Ray & Telemetry"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ModeToggle mode={mode} onChange={setMode} />

            <span
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-xs ${
                wasmReady
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  wasmReady ? "bg-emerald-400" : "animate-pulse bg-amber-400"
                }`}
              />
              {wasmReady
                ? inputSource
                  ? `WASM • ${inputSource}${latencyMs ? ` (${latencyMs}ms)` : ""}`
                  : "WASM Sandbox Ready"
                : "Warming WASM..."}
            </span>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <div className="mx-auto max-w-7xl space-y-6 px-5 py-6 sm:px-8">
        {/* 3-Step Pipeline Indicator */}
        <WorkflowStepper
          currentStep={currentStep}
          isComplete={gradingStatus === "done"}
        />

        {/* Responsive Split-Screen IDE Grid */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column: Code Editor */}
          <section className="space-y-3 lg:sticky lg:top-20 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <label
                  htmlFor="demo-select"
                  className="text-xs font-medium text-zinc-400"
                >
                  Sample
                </label>
                <select
                  id="demo-select"
                  value={selectedId}
                  onChange={(e) => handleAlgorithmChange(e.target.value)}
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors hover:border-zinc-700 focus:border-emerald-500/50 focus:outline-none"
                >
                  {DEMO_ALGORITHMS.map((algo) => (
                    <option key={algo.id} value={algo.id}>
                      {algo.name}
                    </option>
                  ))}
                </select>
                <span className="hidden font-mono text-[11px] text-zinc-500 sm:inline">
                  {currentAlgo.filename} • {code.split("\n").length}L
                </span>
              </div>

              <button
                type="button"
                onClick={handleAnalyze}
                disabled={analysis.status === "loading"}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-zinc-950 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-emerald-400 active:translate-y-0 disabled:pointer-events-none disabled:opacity-50"
              >
                {analysis.status === "loading" ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Analyze Code
                  </>
                )}
              </button>
            </div>

            <CodeEditor value={code} onChange={setCode} />
          </section>

          {/* Right Column: Mutation Diff, Viva Probes, Scorecard & Judge X-Ray */}
          <div className="space-y-6 lg:col-span-6">
            <AnalysisPanel originalCode={code} analysis={analysis} />

            {/* Judge X-Ray View */}
            {mode === "judge" && liveAnalysis && (
              <section className="space-y-4 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5 shadow-lg shadow-black/25">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-emerald-400" />
                    <h2 className="text-sm font-semibold text-zinc-100">
                      Judge X-Ray Telemetry
                    </h2>
                  </div>
                  <span className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
                    {liveAnalysis.func_name}()
                  </span>
                </div>

                {/* Scannable KPI Cards */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/80 p-3">
                    <p className="text-[11px] text-zinc-500">Generated</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-zinc-100">
                      {liveAnalysis.telemetry.total_generated}
                    </p>
                  </div>
                  <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/80 p-3">
                    <p className="text-[11px] text-zinc-500">Dead Filtered</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-zinc-300">
                      {liveAnalysis.telemetry.filtered_dead}
                    </p>
                  </div>
                  <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/80 p-3">
                    <p className="text-[11px] text-zinc-500">Infinite Loop</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-amber-300">
                      {liveAnalysis.telemetry.filtered_infinite}
                    </p>
                  </div>
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                    <p className="text-[11px] text-emerald-400/80">
                      Surviving Kept
                    </p>
                    <p className="mt-1 font-mono text-lg font-semibold text-emerald-300">
                      {liveAnalysis.telemetry.kept}
                    </p>
                  </div>
                </div>

                {vivaGrade && (
                  <div className="space-y-1.5 rounded-lg border border-zinc-800 bg-zinc-950/80 p-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-zinc-200">
                        Student Viva Verdict
                      </span>
                      <span
                        className={`rounded-md border px-2 py-0.5 font-semibold ${verdictBadgeClass}`}
                      >
                        {vivaGrade.verdict}
                      </span>
                    </div>
                    <p className="leading-relaxed text-zinc-400">
                      {vivaGrade.feedback}
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                    <Terminal className="h-3.5 w-3.5" />
                    Top Mutant Payload
                  </div>
                  <pre className="max-h-72 overflow-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3.5 font-mono text-xs text-zinc-300">
                    {JSON.stringify(liveAnalysis.mutants[0], null, 2)}
                  </pre>
                </div>
              </section>
            )}

            {/* Student Viva Flow */}
            {mode === "student" && analysis.status === "success" && (
              <>
                <VivaWizard probes={probes} onComplete={handleVivaComplete} />

                {gradingStatus !== "idle" && (
                  <section className="space-y-4 rounded-xl border border-zinc-800/90 bg-zinc-900/50 p-5 shadow-lg shadow-black/25">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        <h2 className="text-sm font-semibold text-zinc-100">
                          Viva Verification Scorecard
                        </h2>
                      </div>

                      {gradingStatus === "grading" && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-amber-300">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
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
                      <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        Could not reach /api/grade-explanation. Please try again.
                      </div>
                    )}

                    {gradingStatus === "done" && vivaGrade && (
                      <>
                        <p className="text-sm leading-relaxed text-zinc-300">
                          {vivaGrade.feedback}
                        </p>
                        <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-3">
                          {vivaResponses.map((r, idx) => (
                            <div
                              key={r.probeId}
                              className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3 text-xs"
                            >
                              <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
                                <span>Probe {idx + 1}</span>
                                <span>
                                  {(r.latencyMs / 1000).toFixed(1)}s
                                  {r.timedOut ? " (timeout)" : ""}
                                </span>
                              </div>
                              <p className="mt-1.5 line-clamp-2 text-zinc-200">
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
        </div>
      </div>
    </main>
  );
}