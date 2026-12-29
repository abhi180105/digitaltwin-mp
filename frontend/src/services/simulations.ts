import apiClient from './api';
import type { ScenariosResponse, SimulationRequest, SimulationResult } from '../types/api';

export const simulationsService = {
  async getScenarios(): Promise<ScenariosResponse> {
    return apiClient.get<ScenariosResponse>('/simulations/scenarios');
  },

  async runSimulation(request: SimulationRequest): Promise<SimulationResult> {
    return apiClient.post<SimulationResult>('/simulations', request);
  },
};
