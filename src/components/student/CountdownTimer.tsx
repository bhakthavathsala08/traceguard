"use client";

import { useEffect, useState } from "react";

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

  const isLow = timeLeft <= 10;

  return (
    <span
      className={`rounded-md border px-2.5 py-1 font-mono text-xs ${
        isLow
          ? "border-red-500/40 bg-red-500/10 text-red-300"
          : "border-zinc-700 bg-zinc-900 text-zinc-200"
      }`}
    >
      {String(Math.floor(timeLeft / 60)).padStart(2, "0")}:
      {String(timeLeft % 60).padStart(2, "0")}
    </span>
  );
}