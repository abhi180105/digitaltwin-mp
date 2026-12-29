import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { twinService } from '../services';
import { useAppSettings } from '../app/settings';
import type { HealthResponse, OverviewResponse, ResetResponse } from '../types/api';

export function useOverview() {
  const { refreshInterval } = useAppSettings();
  return useQuery<OverviewResponse>({
    queryKey: ['overview'],
    queryFn: () => twinService.getOverview(),
    staleTime: 5000,
    refetchInterval: refreshInterval > 0 ? refreshInterval : false,
  });
}

export function useHealth() {
  return useQuery<HealthResponse>({
    queryKey: ['health'],
    queryFn: () => twinService.getHealth(),
    staleTime: 15000,
    refetchInterval: 30000,
    retry: 1,
  });
}

export function useResetTwin() {
  const queryClient = useQueryClient();

  return useMutation<ResetResponse, Error, void>({
    mutationFn: () => twinService.resetTwin(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      queryClient.invalidateQueries({ queryKey: ['topology'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      queryClient.invalidateQueries({ queryKey: ['overview'] });
    },
  });
}
