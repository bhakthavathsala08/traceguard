export interface CandidateInput {
  label: string;
  args: unknown[];
}

export interface AnalysisResponse {
  status: "OK" | "TIMEOUT_KILLED" | "ERROR";
  latencyMs?: number;
  data?: unknown;
  error?: string;
}

class PyodideWatchdogClient {
  private worker: Worker | null = null;

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker("/pyodide.worker.js");
    }
    return this.worker;
  }

  public warmup(): Promise<void> {
    return new Promise((resolve) => {
      const w = this.ensureWorker();
      const handler = (e: MessageEvent) => {
        if (e.data.status === "READY" || e.data.status === "ERROR") {
          w.removeEventListener("message", handler);
          resolve();
        }
      };
      w.addEventListener("message", handler);
      w.postMessage({ id: "warmup", type: "WARMUP" });
    });
  }

  public analyze(
    code: string,
    inputs: CandidateInput[],
    timeoutMs = 1500
  ): Promise<AnalysisResponse> {
    return new Promise((resolve) => {
      const w = this.ensureWorker();
      const reqId = crypto.randomUUID();

      const timer = setTimeout(() => {
        w.terminate();
        this.worker = null;
        this.ensureWorker().postMessage({ id: "respawn", type: "WARMUP" });
        resolve({
          status: "TIMEOUT_KILLED",
          error: `Sandbox terminated execution after ${timeoutMs}ms (resource exhaustion / infinite loop).`,
        });
      }, timeoutMs);

      const onMessage = (e: MessageEvent) => {
        if (e.data.id !== reqId) return;
        clearTimeout(timer);
        w.removeEventListener("message", onMessage);
        resolve(e.data);
      };

      w.addEventListener("message", onMessage);
      w.postMessage({ id: reqId, type: "ANALYZE", code, inputs });
    });
  }
}

export const pyodideClient = new PyodideWatchdogClient();