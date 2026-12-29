import { useQuery } from '@tanstack/react-query';
import { eventsService } from '../services';
import { useAppSettings } from '../app/settings';
import type { EventFilterParams, AlertFilterParams } from '../types/api';

export function useEvents(params?: EventFilterParams) {
  const { refreshInterval } = useAppSettings();
  return useQuery({
    queryKey: ['events', params],
    queryFn: () => eventsService.getEvents(params),
    staleTime: 5000,
    refetchInterval: refreshInterval > 0 ? refreshInterval : false,
  });
}

export function useAlerts(params?: AlertFilterParams) {
  const { refreshInterval } = useAppSettings();
  return useQuery({
    queryKey: ['alerts', params],
    queryFn: () => eventsService.getAlerts(params),
    staleTime: 5000,
    refetchInterval: refreshInterval > 0 ? refreshInterval : false,
  });
}
