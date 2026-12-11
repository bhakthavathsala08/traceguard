importScripts("https://cdn.jsdelivr.net/pyodide/v0.27.8/full/pyodide.js");

let pyodideReadyPromise = null;
let analyzeFn = null;

async function initEngine() {
  if (!pyodideReadyPromise) {
    pyodideReadyPromise = (async () => {
      const pyodide = await loadPyodide({
        indexURL: "https://cdn.jsdelivr.net/pyodide/v0.27.8/full/",
      });
      const response = await fetch("/trace_engine.py");
      if (!response.ok) {
        throw new Error(`Failed to fetch /trace_engine.py (${response.status})`);
      }
      const engineSource = await response.text();
      await pyodide.runPythonAsync(engineSource);
      analyzeFn = pyodide.globals.get("analyze_submission");
      return pyodide;
    })();
  }
  return pyodideReadyPromise;
}

self.onmessage = async (event) => {
  const { id, type, code, inputs } = event.data;

  if (type === "WARMUP") {
    try {
      await initEngine();
      self.postMessage({ id, status: "READY" });
    } catch (err) {
      self.postMessage({
        id,
        status: "ERROR",
        error: err instanceof Error ? err.message : String(err),
      });
    }
    return;
  }

  if (type === "ANALYZE") {
    const t0 = performance.now();
    try {
      await initEngine();
      const rawJson = analyzeFn(code, JSON.stringify(inputs || []));
      const parsed = JSON.parse(rawJson);
      const latencyMs = Math.round(performance.now() - t0);
      self.postMessage({
        id,
        status: "OK",
        latencyMs,
        data: parsed,
      });
    } catch (err) {
      self.postMessage({
        id,
        status: "ERROR",
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
};