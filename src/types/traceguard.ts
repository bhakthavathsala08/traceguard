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

export interface TraceStep {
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
  orig_trace_preview: TraceStep[];
  mut_trace_preview: TraceStep[];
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