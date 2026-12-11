"use client";

import { useEffect, useState } from "react";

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
    <section className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-medium text-zinc-200">
          Session Observations (Telemetry)
        </span>
        <div className="flex items-center gap-4 text-zinc-400">
          <span>
            Tab switches: <strong className="text-zinc-100">{tabSwitches}</strong>
          </span>
          <span>
            Window blurs: <strong className="text-zinc-100">{windowBlurs}</strong>
          </span>
        </div>
      </div>
      <p className="mt-2 text-zinc-500">
        Recorded transparently for evaluator context. Visibility and focus
        events are neutral observations, not proof of misconduct.
      </p>
    </section>
  );
}