import apiClient from './api';
import type { ModelMetricsResponse, PredictionRequest, PredictionResponse } from '../types/api';

export const analyticsService = {
  async getMetrics(): Promise<ModelMetricsResponse> {
    return apiClient.get<ModelMetricsResponse>('/models/metrics');
  },

  async predict(request: PredictionRequest): Promise<PredictionResponse> {
    return apiClient.post<PredictionResponse>('/models/predict', request);
  },

  async evaluate(): Promise<ModelMetricsResponse> {
    return apiClient.post<ModelMetricsResponse>('/models/evaluate', {});
  },
};
