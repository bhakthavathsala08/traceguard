import { pyodideClient, type CandidateInput } from "@/lib/pyodideClient";
import type { TraceGuardAnalysis } from "@/types/traceguard";

export interface PipelineOutput {
  status: "OK" | "TIMEOUT_KILLED" | "ERROR";
  latencyMs: number;
  inputSource: "API" | "FALLBACK";
  result?: TraceGuardAnalysis;
  error?: string;
}

/**
 * Deterministic fallback inputs based on parameter count/names
 * so the demo NEVER stalls if Gemini API or Wi-Fi drops.
 */
function buildFallbackInputs(code: string): CandidateInput[] {
  const match = code.match(/def\s+\w+\s*\(([^)]*)\)/);
  const rawParams = match?.[1]
    ? match[1]
        .split(",")
        .map((p) => p.split("=")[0].split(":")[0].trim())
        .filter(Boolean)
    : [];

  const argc = rawParams.length;
  const joined = rawParams.join(" ").toLowerCase();

  if (argc === 0) {
    return [{ label: "default", args: [] }];
  }

  if (argc === 1) {
    if (/(str|text|word|char|^s$)/.test(joined)) {
      return [
        { label: "palindrome", args: ["racecar"] },
        { label: "normal", args: ["hello"] },
        { label: "single", args: ["a"] },
        { label: "empty", args: [""] },
      ];
    }
    if (/(arr|nums|list|items|data)/.test(joined)) {
      return [
        { label: "unsorted", args: [[3, 1, 4, 1, 5]] },
        { label: "sorted", args: [[1, 2, 3, 4]] },
        { label: "single", args: [[7]] },
        { label: "empty", args: [[]] },
      ];
    }
    return [
      { label: "normal", args: [5] },
      { label: "boundary_zero", args: [0] },
      { label: "boundary_one", args: [1] },
      { label: "negative", args: [-3] },
    ];
  }

  if (argc === 2) {
    if (/(arr|nums|list)/.test(joined)) {
      return [
        { label: "normal_mid", args: [[1, 3, 5, 7, 9], 5] },
        { label: "boundary_last", args: [[1, 3, 5, 7, 9], 9] },
        { label: "missing", args: [[1, 3, 5, 7, 9], 4] },
        { label: "single", args: [[7], 7] },
      ];
    }
    return [
      { label: "normal", args: [6, 4] },
      { label: "equal", args: [5, 5] },
      { label: "zero", args: [0, 3] },
      { label: "reversed", args: [2, 9] },
    ];
  }

  // Generic 3+ parameter fallback
  return [
    { label: "normal", args: Array.from({ length: argc }, (_, i) => i + 1) },
    { label: "zeros", args: Array.from({ length: argc }, () => 0) },
  ];
}

async function fetchCandidateInputs(
  code: string
): Promise<{ inputs: CandidateInput[]; source: "API" | "FALLBACK" }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2000);

  try {
    const res = await fetch("/api/synthesize-inputs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (Array.isArray(data?.inputs) && data.inputs.length > 0) {
      return { inputs: data.inputs as CandidateInput[], source: "API" };
    }
  } catch {
    clearTimeout(timeout);
  }

  return { inputs: buildFallbackInputs(code), source: "FALLBACK" };
}

export async function runAnalysisPipeline(
  code: string,
  timeoutMs = 1500
): Promise<PipelineOutput> {
  const t0 = performance.now();
  const { inputs, source } = await fetchCandidateInputs(code);
  const workerRes = await pyodideClient.analyze(code, inputs, timeoutMs);
  const latencyMs = Math.round(performance.now() - t0);

  if (workerRes.status !== "OK") {
    return {
      status: workerRes.status,
      latencyMs,
      inputSource: source,
      error: workerRes.error || "Unknown sandbox error",
    };
  }

  const parsed = workerRes.data as TraceGuardAnalysis & { error?: string };
  if (parsed.error) {
    return {
      status: "ERROR",
      latencyMs,
      inputSource: source,
      result: parsed,
      error: parsed.error,
    };
  }

  return {
    status: "OK",
    latencyMs,
    inputSource: source,
    result: parsed,
  };
}
