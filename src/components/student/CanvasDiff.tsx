"use client";

import { useEffect, useRef } from "react";
import { FileCode2 } from "lucide-react";

interface CanvasDiffProps {
  originalCode: string;
  mutatedCode: string;
  mutationSummary: string;
}

interface DiffLine {
  type: "same" | "removed" | "added";
  lineNumber: number;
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
      result.push({ type: "same", lineNumber: i + 1, text: a });
    } else {
      if (a !== undefined) {
        result.push({ type: "removed", lineNumber: i + 1, text: a });
      }
      if (b !== undefined) {
        result.push({ type: "added", lineNumber: i + 1, text: b });
      }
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

  const addedCount = diffLines.filter((l) => l.type === "added").length;
  const removedCount = diffLines.filter((l) => l.type === "removed").length;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const lineHeight = 24;
    const paddingTop = 18;
    const gutterWidth = 44;
    const width = 760;
    const height = Math.max(140, diffLines.length * lineHeight + paddingTop * 2);

    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = "100%";
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    // Editor canvas background
    ctx.fillStyle = "#09090b";
    ctx.fillRect(0, 0, width, height);

    // Subtle line-number gutter
    ctx.fillStyle = "#111114";
    ctx.fillRect(0, 0, gutterWidth, height);
    ctx.strokeStyle = "#27272a";
    ctx.beginPath();
    ctx.moveTo(gutterWidth, 0);
    ctx.lineTo(gutterWidth, height);
    ctx.stroke();

    ctx.font = "12.5px ui-monospace, SFMono-Regular, Menlo, monospace";

    diffLines.forEach((line, idx) => {
      const y = paddingTop + idx * lineHeight;

      if (line.type === "removed") {
        ctx.fillStyle = "rgba(239, 68, 68, 0.14)";
        ctx.fillRect(gutterWidth + 1, y - 15, width - gutterWidth, lineHeight);
      } else if (line.type === "added") {
        ctx.fillStyle = "rgba(16, 185, 129, 0.14)";
        ctx.fillRect(gutterWidth + 1, y - 15, width - gutterWidth, lineHeight);
      }

      // Line number
      ctx.fillStyle = "#52525b";
      ctx.textAlign = "right";
      ctx.fillText(String(line.lineNumber), gutterWidth - 10, y);

      // Prefix + code text
      ctx.textAlign = "left";
      const prefix =
        line.type === "removed" ? "- " : line.type === "added" ? "+ " : "  ";
      ctx.fillStyle =
        line.type === "removed"
          ? "#fca5a5"
          : line.type === "added"
            ? "#6ee7b7"
            : "#a1a1aa";

      ctx.fillText(`${prefix}${line.text}`, gutterWidth + 12, y);
    });
  }, [diffLines]);

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/70 px-3.5 py-2 text-xs">
        <div className="flex items-center gap-2 text-zinc-300">
          <FileCode2 className="h-3.5 w-3.5 text-zinc-400" />
          <span className="font-medium">AST Mutation Diff</span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">
            +{addedCount}
          </span>
          <span className="rounded bg-red-500/15 px-1.5 py-0.5 text-red-300">
            -{removedCount}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <canvas
          ref={canvasRef}
          aria-label={`Mutation diff canvas: ${mutationSummary}`}
          className="block"
        />
      </div>

      <div className="border-t border-zinc-800/80 bg-zinc-900/40 px-3.5 py-2.5 text-xs text-zinc-400">
        <span className="font-medium text-zinc-200">Summary: </span>
        {mutationSummary}
      </div>
    </div>
  );
}