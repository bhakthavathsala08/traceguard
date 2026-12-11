"use client";

import { useEffect, useRef } from "react";

interface CanvasDiffProps {
  originalCode: string;
  mutatedCode: string;
  mutationSummary: string;
}

interface DiffLine {
  type: "same" | "removed" | "added";
  text: string;
}

function computeLineDiff(original: string, mutated: string): DiffLine[] {
  const origLines = original.split("\n");
  const mutLines = mutated.split("\n");
  const result: DiffLine[] = [];
  const maxLen = Math.max(origLines.length, mutLines.length);

  for (let i = 0; i < maxLen; i++) {
    const a = origLines[i];
    const b = mutLines[i];
    if (a === b && a !== undefined) {
      result.push({ type: "same", text: `  ${a}` });
    } else {
      if (a !== undefined) result.push({ type: "removed", text: `- ${a}` });
      if (b !== undefined) result.push({ type: "added", text: `+ ${b}` });
    }
  }
  return result;
}

export default function CanvasDiff({
  originalCode,
  mutatedCode,
  mutationSummary,
}: CanvasDiffProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const diffLines = computeLineDiff(originalCode, mutatedCode);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const lineHeight = 22;
    const padding = 16;
    const width = 760;
    const height = Math.max(120, diffLines.length * lineHeight + padding * 2);

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = "100%";
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    // Background
    ctx.fillStyle = "#09090b";
    ctx.fillRect(0, 0, width, height);

    ctx.font = "13px ui-monospace, SFMono-Regular, Menlo, monospace";

    diffLines.forEach((line, idx) => {
      const y = padding + idx * lineHeight;

      if (line.type === "removed") {
        ctx.fillStyle = "rgba(239, 68, 68, 0.16)";
        ctx.fillRect(0, y - 14, width, lineHeight);
        ctx.fillStyle = "#fca5a5";
      } else if (line.type === "added") {
        ctx.fillStyle = "rgba(34, 197, 94, 0.16)";
        ctx.fillRect(0, y - 14, width, lineHeight);
        ctx.fillStyle = "#86efac";
      } else {
        ctx.fillStyle = "#a1a1aa";
      }

      ctx.fillText(line.text, 12, y);
    });
  }, [diffLines]);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950">
        <canvas
          ref={canvasRef}
          aria-label={`Mutation diff canvas: ${mutationSummary}`}
          className="block"
        />
      </div>

      {/* Accessible text explanation required alongside canvas */}
      <p className="text-xs text-zinc-400">
        <span className="font-medium text-zinc-200">Mutation summary: </span>
        {mutationSummary}
      </p>
    </div>
  );
}