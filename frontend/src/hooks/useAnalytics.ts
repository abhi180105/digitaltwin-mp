import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { analyticsService } from '../services';
import type { PredictionRequest } from '../types/api';

export function useModelMetrics() {
  return useQuery({
    queryKey: ['modelMetrics'],
    queryFn: () => analyticsService.getMetrics(),
    staleTime: 60000,
  });
}

export function usePredict() {
  return useMutation({
    mutationFn: (request: PredictionRequest) => analyticsService.predict(request),
  });
}

export function useEvaluate() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: () => analyticsService.evaluate(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['modelMetrics'] });
    },
  });
}
