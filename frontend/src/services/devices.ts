import apiClient from './api';
import type { Device, DeviceListResponse, DeviceFilterParams } from '../types/api';

export const devicesService = {
  async getDevices(params?: DeviceFilterParams): Promise<DeviceListResponse> {
    return apiClient.get<DeviceListResponse>('/devices', params as Record<string, unknown>);
  },

  async getDevice(deviceId: string): Promise<Device> {
    return apiClient.get<Device>(`/devices/${deviceId}`);
  },
};
