import { useQuery } from '@tanstack/react-query';
import { topologyService } from '../services';

export function useTopology() {
  return useQuery({
    queryKey: ['topology'],
    queryFn: () => topologyService.getTopology(),
    staleTime: 5000,
    refetchInterval: 10000,
  });
}

export function useZones() {
  return useQuery({
    queryKey: ['zones'],
    queryFn: () => topologyService.getZones(),
    staleTime: 30000,
  });
}

export function useDeviceTypes() {
  return useQuery({
    queryKey: ['deviceTypes'],
    queryFn: () => topologyService.getDeviceTypes(),
    staleTime: 30000,
  });
}
