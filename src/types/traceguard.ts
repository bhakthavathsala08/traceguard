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
// --- Track 1 Engine Types ---
export type MutationOperator =
  | "BOUNDARY_SHIFT"
  | "OPERATOR_SWAP"
  | "CONDITION_INVERT"
  | "BOUND_SHIFT";

export type OutcomeClass =
  | "SELECTIVE_FAILURE"
  | "RUNTIME_CRASH"
  | "NON_TERMINATION"
  | "TOTAL_FAILURE";

export interface EngineTraceStep {
  step: number;
  line_no: number;
  locals: Record<string, string>;
}

export interface DivergencePoint {
  step: number;
  line_no: number;
  orig_locals: Record<string, string>;
  mut_locals: Record<string, string>;
}

export interface MutantRecord {
  priority: number;
  mutant_id: string;
  line_no: number;
  original_line: string;
  mutated_line: string;
  operator: MutationOperator;
  outcome_class: OutcomeClass;
  passing_inputs: string[];
  failing_input: string;
  original_return: string;
  mutated_return: string;
  error_type: string | null;
  first_divergence: DivergencePoint | null;
  orig_trace_preview: EngineTraceStep[];
  mut_trace_preview: EngineTraceStep[];
}

export interface EngineTelemetry {
  total_generated: number;
  filtered_dead: number;
  filtered_infinite: number;
  kept: number;
}

export interface TraceAnalysisResult {
  func_name: string;
  telemetry: EngineTelemetry;
  mutants: MutantRecord[];
  error?: string;
}

export interface VivaProbe {
  id: string;
  type: "FAILURE_MODE" | "INPUT_SENSITIVITY" | "WHY_EXPLANATION";
  mutant_id: string;
  prompt: string;
  options?: string[];
  correct_answer?: string;
}

export interface IntegrityTelemetry {
  tab_switches: number;
  total_blur_ms: number;
  response_times_ms: number[];
}
