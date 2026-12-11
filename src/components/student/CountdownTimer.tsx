"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

interface CountdownTimerProps {
  durationSeconds?: number;
  resetKey: number;
  isActive: boolean;
  onExpire: () => void;
}

export default function CountdownTimer({
  durationSeconds = 60,
  resetKey,
  isActive,
  onExpire,
}: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState(durationSeconds);

  useEffect(() => {
    setTimeLeft(durationSeconds);
  }, [resetKey, durationSeconds]);

  useEffect(() => {
    if (!isActive) return;
    if (timeLeft <= 0) {
      onExpire();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive, timeLeft, onExpire]);

  const progress = Math.max(0, (timeLeft / durationSeconds) * 100);
  const isLow = timeLeft <= 10;
  const isWarning = timeLeft <= 20 && timeLeft > 10;

  return (
    <div className="flex items-center gap-3">
      <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-zinc-800 sm:block">
        <div
          className={`h-full transition-all duration-1000 ease-linear ${
            isLow
              ? "bg-red-500"
              : isWarning
                ? "bg-amber-400"
                : "bg-emerald-400"
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>

      <span
        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs font-medium ${
          isLow
            ? "border-red-500/40 bg-red-500/10 text-red-300"
            : isWarning
              ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
              : "border-zinc-700 bg-zinc-900 text-zinc-200"
        }`}
      >
        <Clock className="h-3.5 w-3.5" />
        {String(Math.floor(timeLeft / 60)).padStart(2, "0")}:
        {String(timeLeft % 60).padStart(2, "0")}
      </span>
    </div>
  );
}