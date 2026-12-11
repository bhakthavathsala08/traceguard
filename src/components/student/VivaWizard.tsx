"use client";

import { useCallback, useRef, useState } from "react";
import CountdownTimer from "./CountdownTimer";

export interface VivaProbe {
  id: string;
  question: string;
}

export interface VivaResponse {
  probeId: string;
  answer: string;
  latencyMs: number;
  timedOut: boolean;
}

interface VivaWizardProps {
  probes: VivaProbe[];
  onComplete: (responses: VivaResponse[]) => void;
}

export default function VivaWizard({ probes, onComplete }: VivaWizardProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [responses, setResponses] = useState<VivaResponse[]>([]);
  const [finished, setFinished] = useState(false);
  const questionStartRef = useRef<number>(Date.now());

  const currentProbe = probes[currentIndex];

  const advance = useCallback(
    (timedOut: boolean) => {
      if (finished || !currentProbe) return;

      const latencyMs = Date.now() - questionStartRef.current;
      const entry: VivaResponse = {
        probeId: currentProbe.id,
        answer: timedOut && !answer.trim() ? "(Timed out)" : answer.trim(),
        latencyMs,
        timedOut,
      };

      const nextResponses = [...responses, entry];
      setResponses(nextResponses);
      setAnswer("");

      if (currentIndex + 1 < probes.length) {
        setCurrentIndex((prev) => prev + 1);
        questionStartRef.current = Date.now();
      } else {
        setFinished(true);
        onComplete(nextResponses);
      }
    },
    [answer, currentIndex, currentProbe, finished, onComplete, probes.length, responses]
  );

  if (finished) {
    return (
      <section className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-900/40 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-100">
            Viva Responses Recorded
          </h2>
          <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-300">
            Mock Session
          </span>
        </div>
        <p className="text-xs text-zinc-400">
          All {probes.length} probes submitted. Deterministic grading will be
          supplied by the backend once connected.
        </p>
        <ul className="space-y-2 text-xs">
          {responses.map((res, idx) => (
            <li
              key={res.probeId}
              className="rounded-md border border-zinc-800 bg-zinc-950 p-3"
            >
              <div className="flex justify-between text-zinc-400">
                <span>Probe {idx + 1}</span>
                <span>{(res.latencyMs / 1000).toFixed(1)}s</span>
              </div>
              <p className="mt-1 text-zinc-200">{res.answer || "(No answer)"}</p>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section className="space-y-4 rounded-lg border border-zinc-800 bg-zinc-900/40 p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-400">
          Probe {currentIndex + 1} of {probes.length}
        </span>
        <CountdownTimer
          durationSeconds={60}
          resetKey={currentIndex}
          isActive={!finished}
          onExpire={() => advance(true)}
        />
      </div>

      <p className="text-sm text-zinc-100">{currentProbe.question}</p>

      <textarea
        rows={3}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        placeholder="Type your explanation based on the execution trace..."
        className="w-full rounded-md border border-zinc-800 bg-zinc-950 p-3 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600 focus:outline-none"
      />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => advance(false)}
          disabled={!answer.trim()}
          className="rounded-md bg-zinc-100 px-4 py-1.5 text-xs font-medium text-zinc-950 transition-colors hover:bg-zinc-200 disabled:opacity-40"
        >
          {currentIndex + 1 === probes.length ? "Submit Viva" : "Next Probe"}
        </button>
      </div>
    </section>
  );
}