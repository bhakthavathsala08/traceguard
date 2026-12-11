"use client";

import { GraduationCap, Shield } from "lucide-react";

export type WorkspaceMode = "student" | "judge";

interface ModeToggleProps {
  mode: WorkspaceMode;
  onChange: (mode: WorkspaceMode) => void;
}

export default function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div
      className="inline-flex items-center rounded-lg border border-zinc-800/90 bg-zinc-900/80 p-1 text-xs shadow-inner"
      role="group"
      aria-label="Workspace mode"
    >
      <button
        type="button"
        onClick={() => onChange("student")}
        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-all duration-150 ${
          mode === "student"
            ? "bg-zinc-100 text-zinc-950 shadow-sm"
            : "text-zinc-400 hover:text-zinc-100"
        }`}
      >
        <GraduationCap className="h-3.5 w-3.5" />
        Student
      </button>
      <button
        type="button"
        onClick={() => onChange("judge")}
        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-all duration-150 ${
          mode === "judge"
            ? "bg-emerald-500 text-zinc-950 shadow-sm"
            : "text-zinc-400 hover:text-zinc-100"
        }`}
      >
        <Shield className="h-3.5 w-3.5" />
        Judge
      </button>
    </div>
  );
}