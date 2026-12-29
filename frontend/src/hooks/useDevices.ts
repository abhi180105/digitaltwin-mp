import { useQuery } from '@tanstack/react-query';
import { devicesService } from '../services';
import type { DeviceFilterParams } from '../types/api';

export function useDevices(params?: DeviceFilterParams) {
  return useQuery({
    queryKey: ['devices', params],
    queryFn: () => devicesService.getDevices(params),
    staleTime: 5000,
    refetchInterval: 10000,
  });
}

export function useDevice(deviceId: string | undefined) {
  return useQuery({
    queryKey: ['device', deviceId],
    queryFn: () => devicesService.getDevice(deviceId!),
    enabled: !!deviceId,
    staleTime: 5000,
  });
}
