"use client";

import { useEffect, useState } from "react";
import { Activity, EyeOff, AppWindow } from "lucide-react";

interface IntegrityPanelProps {
  isTracking: boolean;
}

export default function IntegrityPanel({ isTracking }: IntegrityPanelProps) {
  const [tabSwitches, setTabSwitches] = useState(0);
  const [windowBlurs, setWindowBlurs] = useState(0);

  useEffect(() => {
    if (!isTracking) return;

    const handleVisibility = () => {
      if (document.hidden) {
        setTabSwitches((prev) => prev + 1);
      }
    };

    const handleBlur = () => {
      setWindowBlurs((prev) => prev + 1);
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
    };
  }, [isTracking]);

  return (
    <section className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            {isTracking && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            )}
            <span
              className={`relative inline-flex h-2 w-2 rounded-full ${
                isTracking ? "bg-emerald-400" : "bg-zinc-600"
              }`}
            />
          </span>
          <Activity className="h-3.5 w-3.5 text-zinc-400" />
          <span className="font-medium text-zinc-200">
            Session Observations
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-zinc-400">
            <EyeOff className="h-3.5 w-3.5 text-zinc-500" />
            Tab switches:
            <strong className="font-mono text-zinc-100">{tabSwitches}</strong>
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-zinc-400">
            <AppWindow className="h-3.5 w-3.5 text-zinc-500" />
            Window blurs:
            <strong className="font-mono text-zinc-100">{windowBlurs}</strong>
          </span>
        </div>
      </div>

      <p className="mt-2 text-[11px] text-zinc-500">
        Recorded transparently for evaluator context. Visibility and focus
        events are neutral observations, not proof of misconduct.
      </p>
    </section>
  );
}