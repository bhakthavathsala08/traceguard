"use client";

import { Code2, GitCompare, ShieldCheck, Check } from "lucide-react";

interface WorkflowStepperProps {
  currentStep: 1 | 2 | 3;
  isComplete?: boolean;
}

const STEPS = [
  { id: 1, label: "Submit Code", icon: Code2 },
  { id: 2, label: "Mutation Diff", icon: GitCompare },
  { id: 3, label: "3-Probe Viva", icon: ShieldCheck },
] as const;

export default function WorkflowStepper({
  currentStep,
  isComplete = false,
}: WorkflowStepperProps) {
  return (
    <nav aria-label="Assessment progress" className="w-full">
      <ol className="flex items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-zinc-900/50 px-4 py-3">
        {STEPS.map((step, idx) => {
          const Icon = step.icon;
          const done = isComplete || currentStep > step.id;
          const active = !isComplete && currentStep === step.id;

          return (
            <li key={step.id} className="flex flex-1 items-center gap-2.5">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs transition-colors ${
                  done
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : active
                      ? "border-zinc-100 bg-zinc-100 text-zinc-950"
                      : "border-zinc-800 bg-zinc-950 text-zinc-500"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}
              </div>

              <span
                className={`text-xs font-medium ${
                  active || done ? "text-zinc-100" : "text-zinc-500"
                }`}
              >
                {step.label}
              </span>

              {idx < STEPS.length - 1 && (
                <div
                  className={`mx-2 hidden h-px flex-1 sm:block ${
                    done ? "bg-emerald-500/40" : "bg-zinc-800"
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}