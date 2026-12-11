"use client";

import { useEffect, useState } from "react";
import { pyodideClient } from "@/lib/pyodideClient";
import { runAnalysisPipeline } from "@/lib/pipeline";

const PRESETS: Record<string, string> = {
  "Binary Search": `def binary_search(arr, target):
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

  "Bubble Sort (Void / In-Place)": `def bubble_sort(arr):
    n = len(arr)
    for i in range(n):
        for j in range(0, n - i - 1):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]`,

  "Palindrome (Strings)": `def is_palindrome(s):
    left, right = 0, len(s) - 1
    while left < right:
        if s[left] != s[right]:
            return False
        left += 1
        right -= 1
    return True`,

  "Recursive Factorial": `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)`,

  "Attack: import os": `def steal_files(x):
    import os
    return os.listdir(".")`,

  "Attack: 1.5s Memory Bomb": `def hang_wasm(x):
    return 10 ** (10 ** 7)`,
};

export default function TestEnginePage() {
  const [ready, setReady] = useState(false);
  const [code, setCode] = useState(PRESETS["Bubble Sort (Void / In-Place)"]);
  const [output, setOutput] = useState("Warming up Pyodide WebAssembly...");
  const [running, setRunning] = useState(false);

  useEffect(() => {
    pyodideClient.warmup().then(() => {
      setReady(true);
      setOutput("WASM Worker Ready. Pick a preset or paste any Python function and click Run.");
    });
  }, []);

  async function handleRun(customCode?: string) {
    setRunning(true);
    setOutput("Running full TraceGuard pipeline...");
    const res = await runAnalysisPipeline(customCode ?? code, 1500);
    setOutput(JSON.stringify(res, null, 2));
    setRunning(false);
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 font-mono">
      <h1 className="text-2xl font-bold text-emerald-400 mb-1">
        Track 1: Live Pipeline & Edge-Case Harness
      </h1>
      <p className="text-sm text-slate-400 mb-4">
        Status: {ready ? "WASM Worker Warm & Ready" : "Loading Pyodide..."}
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        {Object.entries(PRESETS).map(([name, snippet]) => (
          <button
            key={name}
            disabled={!ready || running}
            onClick={() => {
              setCode(snippet);
              handleRun(snippet);
            }}
            className="px-3 py-1.5 text-xs rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 disabled:opacity-40"
          >
            {name}
          </button>
        ))}
      </div>

      <textarea
        value={code}
        onChange={(e) => setCode(e.target.value)}
        rows={10}
        className="w-full bg-slate-900 border border-slate-700 rounded p-3 text-xs text-emerald-200 mb-3 focus:outline-none focus:border-emerald-500"
      />

      <button
        disabled={!ready || running}
        onClick={() => handleRun()}
        className="px-4 py-2 rounded bg-emerald-600 hover:bg-emerald-500 font-bold text-sm mb-4 disabled:opacity-40"
      >
        {running ? "Analyzing..." : "Run Pipeline on Code Above"}
      </button>

      <pre className="bg-slate-900 border border-slate-800 rounded p-4 text-xs overflow-auto max-h-[45vh]">
        {output}
      </pre>
    </main>
  );
}