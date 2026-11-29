import {
  type GenerateBoardParams,
  type GenerateBoardResult,
  generateMineLayout,
} from '../engine/generator';

export interface WorkerRequestMessage {
  requestId: number;
  params: GenerateBoardParams;
}

export interface WorkerResponseMessage {
  requestId: number;
  result: GenerateBoardResult;
}

self.onmessage = (event: MessageEvent<WorkerRequestMessage>) => {
  const { requestId, params } = event.data;
  const result = generateMineLayout(params);
  const response: WorkerResponseMessage = { requestId, result };
  self.postMessage(response);
};
