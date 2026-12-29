import apiClient from './api';
import type { HealthResponse, OverviewResponse, ResetResponse } from '../types/api';

export const twinService = {
  async getOverview(): Promise<OverviewResponse> {
    return apiClient.get<OverviewResponse>('/overview');
  },

  async getHealth(): Promise<HealthResponse> {
    return apiClient.get<HealthResponse>('/health');
  },

  async resetTwin(): Promise<ResetResponse> {
    return apiClient.post<ResetResponse>('/twin/reset');
  },
};
