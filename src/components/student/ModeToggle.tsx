"use client";

export type WorkspaceMode = "student" | "judge";

interface ModeToggleProps {
  mode: WorkspaceMode;
  onChange: (mode: WorkspaceMode) => void;
}

export default function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div
      className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-1 text-xs"
      role="group"
      aria-label="Workspace mode"
    >
      <button
        type="button"
        onClick={() => onChange("student")}
        className={`rounded-md px-3 py-1 font-medium transition-colors ${
          mode === "student"
            ? "bg-zinc-100 text-zinc-950"
            : "text-zinc-400 hover:text-zinc-200"
        }`}
      >
        Student
      </button>
      <button
        type="button"
        onClick={() => onChange("judge")}
        className={`rounded-md px-3 py-1 font-medium transition-colors ${
          mode === "judge"
            ? "bg-zinc-100 text-zinc-950"
            : "text-zinc-400 hover:text-zinc-200"
        }`}
      >
        Judge
      </button>
    </div>
  );
}