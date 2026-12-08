import { useMutation } from '@tanstack/react-query';
import { evaluateAlpha } from '../services/evaluationApi';
import type { EvaluateAlphaPayload } from '../types/evaluation';

export function useEvaluateAlpha() {
  return useMutation({ mutationFn: (payload: EvaluateAlphaPayload) => evaluateAlpha(payload) });
}
