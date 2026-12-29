import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { simulationsService } from '../services';
import type { SimulationRequest } from '../types/api';

export function useScenarios() {
  return useQuery({
    queryKey: ['scenarios'],
    queryFn: () => simulationsService.getScenarios(),
    staleTime: 60000,
  });
}

export const useSimulations = useScenarios;

export function useRunSimulation() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (request: SimulationRequest) => simulationsService.runSimulation(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      queryClient.invalidateQueries({ queryKey: ['topology'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      queryClient.invalidateQueries({ queryKey: ['overview'] });
    },
  });
}
