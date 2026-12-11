import {
  MutantResult,
  Probe1,
  Probe2,
  Probe3,
  TestInput,
} from "@/types/traceguard";

export function buildProbes(
  topMutants: MutantResult[],
  inputs: TestInput[]
): { probe1: Probe1; probe2: Probe2; probe3: Probe3 } {
  if (!topMutants.length || !inputs.length) {
    throw new Error("Cannot build probes without mutants and verified inputs.");
  }

  const fallbackInput = inputs[0]!;

  // Prefer SELECTIVE_FAILURE for Probe 2; fallback to first available mutant
  const selectiveMutant =
    topMutants.find((m) => m.outcome === "SELECTIVE_FAILURE") ?? topMutants[0];
  const primaryMutant = topMutants[0];

  const inputMap = new Map(inputs.map((inp) => [inp.id, inp]));

  // --- PROBE 1: Failure-Mode Prediction ---
  const p1FailingInput =
    inputMap.get(primaryMutant.failingInputId) ?? fallbackInput;

  const correctOptionId =
    primaryMutant.outcome === "RUNTIME_CRASH"
      ? "opt_crash"
      : primaryMutant.outcome === "NON_TERMINATION"
      ? "opt_loop"
      : "opt_wrong_return";

  const crashLabel = primaryMutant.errorType
    ? `Raises a ${primaryMutant.errorType}`
    : "Raises a runtime exception (e.g., IndexError)";

  const probe1: Probe1 = {
    type: "FAILURE_MODE",
    mutantId: primaryMutant.id,
    prompt: `If line ${primaryMutant.lineNumber} is changed from \`${primaryMutant.originalLine.trim()}\` to \`${primaryMutant.mutatedLine.trim()}\`, what happens on input \`${p1FailingInput.label}\`?`,
    codeSnippet: primaryMutant.mutatedLine.trim(),
    diffLine: primaryMutant.lineNumber,
    testInput: p1FailingInput,
    options: [
      { id: "opt_wrong_return", label: "Returns an incorrect output value" },
      { id: "opt_crash", label: crashLabel },
      { id: "opt_loop", label: "Exceeds step limit / infinite loop" },
      { id: "opt_same", label: "No behavioral change — returns exact same result" },
    ],
    correctOptionId,
  };

  // --- PROBE 2: Input-Sensitivity Pinpoint ---
  const p2FailingInput =
    inputMap.get(selectiveMutant.failingInputId) ?? fallbackInput;

  const passingCandidates = selectiveMutant.passingInputIds
    .map((id) => inputMap.get(id))
    .filter(
      (inp): inp is TestInput =>
        inp !== undefined && inp.id !== p2FailingInput.id
    );

  // Ensure we always have 2 passing distractors + 1 failing input
  const fillerInputs = inputs.filter(
    (inp) =>
      inp.id !== p2FailingInput.id &&
      !passingCandidates.some((p) => p.id === inp.id)
  );
  const twoPassing = [...passingCandidates, ...fillerInputs].slice(0, 2);

  // Deterministic ordering (by input id) so failing input isn't always last
  const candidateInputs = [...twoPassing, p2FailingInput].sort((a, b) =>
    a.id.localeCompare(b.id)
  );

  const probe2: Probe2 = {
    type: "INPUT_SENSITIVITY",
    mutantId: selectiveMutant.id,
    prompt: `With line ${selectiveMutant.lineNumber} mutated to \`${selectiveMutant.mutatedLine.trim()}\`, which input exposes the bug?`,
    codeSnippet: selectiveMutant.mutatedLine.trim(),
    diffLine: selectiveMutant.lineNumber,
    candidateInputs,
    correctInputId: p2FailingInput.id,
  };

  // --- PROBE 3: 15-Second "Why?" Check ---
  const probe3: Probe3 = {
    type: "EXPLANATION",
    mutantId: selectiveMutant.id,
    prompt: `In one concise sentence, explain why \`${selectiveMutant.mutatedLine.trim()}\` breaks when \`${p2FailingInput.label}\`.`,
    failingInput: p2FailingInput,
    firstDivergence: selectiveMutant.firstDivergence,
  };

  return { probe1, probe2, probe3 };
}