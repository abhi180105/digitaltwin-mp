import apiClient from './api';
import type { TopologyResponse, ZoneSummary, DeviceTypeSummary } from '../types/api';

export const topologyService = {
  async getTopology(): Promise<TopologyResponse> {
    return apiClient.get<TopologyResponse>('/topology');
  },

  async getZones(): Promise<ZoneSummary[]> {
    return apiClient.get<ZoneSummary[]>('/zones');
  },

  async getDeviceTypes(): Promise<DeviceTypeSummary[]> {
    return apiClient.get<DeviceTypeSummary[]>('/zones/device-types');
  },
};
