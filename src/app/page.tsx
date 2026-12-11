"use client";

import { useState } from "react";
import CodeEditor from "@/components/student/CodeEditor";
import ModeToggle, { WorkspaceMode } from "@/components/student/ModeToggle";
import AnalysisPanel, {
  MockAnalysisResult,
} from "@/components/student/AnalysisPanel";
import VivaWizard, { VivaProbe } from "@/components/student/VivaWizard";
import IntegrityPanel from "@/components/student/IntegrityPanel";
import { DEMO_ALGORITHMS } from "@/lib/demoAlgorithms";

const MOCK_PROBES: VivaProbe[] = [
  {
    id: "probe-1",
    question:
      "In the mutated version, how does changing the boundary or condition affect the return value on edge-case inputs?",
  },
  {
    id: "probe-2",
    question:
      "Which intermediate variable diverges first between the original trace and the mutated trace?",
  },
  {
    id: "probe-3",
    question:
      "Give one concrete input where the original code succeeds and the mutated code fails.",
  },
];

function createMockMutation(code: string): {
  mutatedCode: string;
  mutationSummary: string;
} {
  if (code.includes("<=")) {
    return {
      mutatedCode: code.replace("<=", "<"),
      mutationSummary: "Boundary operator mutated from '<=' to '<' on loop/condition.",
    };
  }
  if (code.includes("==")) {
    return {
      mutatedCode: code.replace("==", "!="),
      mutationSummary: "Equality check mutated from '==' to '!='.",
    };
  }
  return {
    mutatedCode: code.replace("return ", "return None # mutated: "),
    mutationSummary: "Return statement mutated to return None.",
  };
}

export default function Home() {
  const [selectedId, setSelectedId] = useState(DEMO_ALGORITHMS[0].id);
  const [code, setCode] = useState(DEMO_ALGORITHMS[0].code);
  const [mode, setMode] = useState<WorkspaceMode>("student");
  const [analysis, setAnalysis] = useState<MockAnalysisResult>({
    status: "idle",
    isMock: true,
    mutatedCode: "",
    mutationSummary: "",
  });

  const currentAlgo =
    DEMO_ALGORITHMS.find((a) => a.id === selectedId) ?? DEMO_ALGORITHMS[0];

  const handleAlgorithmChange = (id: string) => {
    setSelectedId(id);
    const next = DEMO_ALGORITHMS.find((a) => a.id === id);
    if (next) {
      setCode(next.code);
      setAnalysis({
        status: "idle",
        isMock: true,
        mutatedCode: "",
        mutationSummary: "",
      });
    }
  };

  const handleAnalyze = () => {
    if (!code.trim()) {
      setAnalysis({
        status: "error",
        isMock: true,
        mutatedCode: "",
        mutationSummary: "",
        errorMessage: "Please enter Python code before running analysis.",
      });
      return;
    }

    setAnalysis({
      status: "loading",
      isMock: true,
      mutatedCode: "",
      mutationSummary: "",
    });

    setTimeout(() => {
      const { mutatedCode, mutationSummary } = createMockMutation(code);
      setAnalysis({
        status: "success",
        isMock: true,
        mutatedCode,
        mutationSummary,
      });
    }, 500);
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-6 md:p-10">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">TraceGuard</h1>
            <p className="text-sm text-zinc-400">
              {mode === "student" ? "Student Workspace" : "Judge View (Preview)"}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <ModeToggle mode={mode} onChange={setMode} />
            <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-300">
              Demo Mode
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

        {analysis.status === "success" && (
          <>
            <VivaWizard
              probes={MOCK_PROBES}
              onComplete={(responses) => {
                console.log("Viva completed:", responses);
              }}
            />
            <IntegrityPanel isTracking={true} />
          </>
        )}
      </div>
    </main>
  );
}