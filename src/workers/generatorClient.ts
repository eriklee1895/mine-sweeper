import {
  type GenerateBoardParams,
  type GenerateBoardResult,
  generateMineLayout,
} from '../engine/generator';
import type { WorkerRequestMessage, WorkerResponseMessage } from './generator.worker';

class GeneratorClient {
  private worker: Worker | null = null;
  private workerBroken = false;
  private nextRequestId = 1;
  private pending = new Map<
    number,
    {
      resolve: (value: GenerateBoardResult) => void;
      reject: (reason?: unknown) => void;
    }
  >();

  private ensureWorker(): Worker | null {
    if (this.workerBroken || typeof Worker === 'undefined') return null;
    if (this.worker) return this.worker;

    try {
      const worker = new Worker(new URL('./generator.worker.ts', import.meta.url), {
        type: 'module',
      });
      worker.onmessage = (event: MessageEvent<WorkerResponseMessage>) => {
        const { requestId, result } = event.data;
        const entry = this.pending.get(requestId);
        if (entry) {
          this.pending.delete(requestId);
          entry.resolve(result);
        }
      };
      worker.onerror = () => {
        this.workerBroken = true;
        this.worker?.terminate();
        this.worker = null;
        for (const [, entry] of this.pending) {
          entry.reject(new Error('worker-error'));
        }
        this.pending.clear();
      };
      this.worker = worker;
      return worker;
    } catch {
      this.workerBroken = true;
      return null;
    }
  }

  async generate(params: GenerateBoardParams): Promise<GenerateBoardResult> {
    // Classic mode and tiny starter boards complete synchronously in < 2ms
    if (params.mode === 'classic' || params.cols * params.rows <= 81) {
      return generateMineLayout(params);
    }

    const worker = this.ensureWorker();
    if (!worker) {
      return generateMineLayout(params);
    }

    const requestId = this.nextRequestId++;
    return new Promise<GenerateBoardResult>((resolve) => {
      const timeoutHandle = setTimeout(
        () => {
          if (this.pending.has(requestId)) {
            this.pending.delete(requestId);
            resolve(generateMineLayout({ ...params, timeBudgetMs: 600 }));
          }
        },
        (params.timeBudgetMs ?? 2500) + 800,
      );

      this.pending.set(requestId, {
        resolve: (result) => {
          clearTimeout(timeoutHandle);
          resolve(result);
        },
        reject: () => {
          clearTimeout(timeoutHandle);
          resolve(generateMineLayout(params));
        },
      });

      const msg: WorkerRequestMessage = { requestId, params };
      worker.postMessage(msg);
    });
  }
}

export const generatorClient = new GeneratorClient();
