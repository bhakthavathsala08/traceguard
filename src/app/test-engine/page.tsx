"use client";

import { useEffect, useState } from "react";
import { pyodideClient } from "@/lib/pyodideClient";

const SAMPLES = {
  binarySearch: {
    code: `def binary_search(arr, target):
    left, right = 0, len(arr) - 1
    while left <= right:
        mid = (left + right) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`,
    inputs: [
      { label: "normal", args: [[1, 3, 5, 7, 9], 5] },
      { label: "boundary_last", args: [[1, 3, 5, 7, 9], 9] },
      { label: "missing", args: [[1, 3, 5, 7, 9], 4] },
      { label: "single", args: [[7], 7] },
    ],
  },
  maliciousImport: {
    code: `def steal_files(x):
    import os
    return os.listdir(".")`,
    inputs: [{ label: "attack", args: [1] }],
  },
  memoryBomb: {
    code: `def hang_wasm(x):
    return 10 ** (10 ** 7)`,
    inputs: [{ label: "bomb", args: [1] }],
  },
};

export default function TestEnginePage() {
  const [ready, setReady] = useState(false);
  const [output, setOutput] = useState<string>("Warming up Pyodide WebAssembly...");

  useEffect(() => {
    pyodideClient.warmup().then(() => {
      setReady(true);
      setOutput("Pyodide WASM Sandbox Ready. Click a test below.");
    });
  }, []);

  async function runTest(key: keyof typeof SAMPLES) {
    setOutput(`Running ${key}...`);
    const sample = SAMPLES[key];
    const res = await pyodideClient.analyze(sample.code, sample.inputs, 1500);
    setOutput(JSON.stringify(res, null, 2));
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-8 font-mono">
      <h1 className="text-2xl font-bold text-emerald-400 mb-2">
        Track 1: Pyodide Sandbox & Watchdog Harness
      </h1>
      <p className="text-sm text-slate-400 mb-6">
        Status: {ready ? "WASM Worker Warm & Ready" : "Loading Pyodide..."}
      </p>

      <div className="flex flex-wrap gap-3 mb-6">
        <button
          disabled={!ready}
          onClick={() => runTest("binarySearch")}
          className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40"
        >
          1. Run Binary Search AST Trace
        </button>
        <button
          disabled={!ready}
          onClick={() => runTest("maliciousImport")}
          className="px-4 py-2 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-40"
        >
          2. Test Blocked import os
        </button>
        <button
          disabled={!ready}
          onClick={() => runTest("memoryBomb")}
          className="px-4 py-2 rounded bg-rose-600 hover:bg-rose-500 disabled:opacity-40"
        >
          3. Test 1.5s Hard Watchdog Kill
        </button>
      </div>

      <pre className="bg-slate-900 border border-slate-800 rounded p-4 text-xs overflow-auto max-h-[65vh]">
        {output}
      </pre>
    </main>
  );
}