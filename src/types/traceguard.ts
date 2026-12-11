export type InputCategory = "normal" | "boundary" | "edge" | "min";

export interface TestInput {
  id: string;
  category: InputCategory;
  args: unknown[];
  label: string;
}

export type MutationClass =
  | "BOUNDARY_SHIFT"
  | "OPERATOR_SWAP"
  | "CONDITION_INVERT"
  | "CONSTANT_SHIFT";

export type SaliencyOutcome =
  | "SELECTIVE_FAILURE"
  | "RUNTIME_CRASH"
  | "NON_TERMINATION";

export interface TraceStep {
  step: number;
  line: number;
  locals: Record<string, string>; // Capped repr() snapshots
}

export interface FirstDivergence {
  step: number;
  line: number;
  originalLocals: Record<string, string>;
  mutatedLocals: Record<string, string>;
  summary: string;
}

export interface MutantResult {
  id: string;
  mutationClass: MutationClass;
  outcome: SaliencyOutcome;
  lineNumber: number;
  originalLine: string;
  mutatedLine: string;
  mutatedCode: string;
  passingInputIds: string[];
  failingInputId: string;
  errorType?: string; // e.g., "IndexError", "ZeroDivisionError", "InfiniteLoop"
  originalTrace: TraceStep[];
  mutatedTrace: TraceStep[];
  firstDivergence: FirstDivergence;
}

// Probe 1: Failure-Mode Prediction (Multiple Choice)
export interface Probe1 {
  type: "FAILURE_MODE";
  mutantId: string;
  prompt: string;
  codeSnippet: string;
  diffLine: number;
  testInput: TestInput;
  options: { id: string; label: string }[];
  correctOptionId: string;
}

// Probe 2: Input-Sensitivity Pinpoint
export interface Probe2 {
  type: "INPUT_SENSITIVITY";
  mutantId: string;
  prompt: string;
  codeSnippet: string;
  diffLine: number;
  candidateInputs: TestInput[]; // 2 passing, 1 failing
  correctInputId: string;
}

// Probe 3: 15-Second "Why?" Check
export interface Probe3 {
  type: "EXPLANATION";
  mutantId: string;
  prompt: string;
  failingInput: TestInput;
  firstDivergence: FirstDivergence;
}

export type GradeVerdict = "Pass" | "Partial" | "Fail";

export interface GradeResponse {
  verdict: GradeVerdict;
  feedback: string;
  matchedConcept: boolean;
}

export interface AnalysisTelemetry {
  mutantsGenerated: number;
  mutantsFiltered: number;
  mutantsKept: number;
  executionMs: number;
  sandboxStatus: "OK" | "TIMEOUT_KILLED" | "SECURITY_BLOCKED";
}

export interface TraceGuardAnalysis {
  functionName: string;
  originalCode: string;
  inputs: TestInput[];
  topMutants: MutantResult[];
  probes: {
    probe1: Probe1;
    probe2: Probe2;
    probe3: Probe3;
  };
  telemetry: AnalysisTelemetry;
}