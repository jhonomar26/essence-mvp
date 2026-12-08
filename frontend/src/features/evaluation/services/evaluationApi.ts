import { apiClient } from '../../../shared/api/client';
import type { AlphaStateResult, EvaluateAlphaPayload } from '../types/evaluation';

// Saves the checklist answers and returns the alpha's recalculated state.
export async function evaluateAlpha(payload: EvaluateAlphaPayload): Promise<AlphaStateResult> {
  const { data } = await apiClient.post<AlphaStateResult>('/evaluation/alpha', payload);
  return data;
}
