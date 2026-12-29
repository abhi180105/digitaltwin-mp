import apiClient from './api';
import type { Event, EventListResponse, EventFilterParams, AlertFilterParams } from '../types/api';

export const eventsService = {
  async getEvents(params?: EventFilterParams): Promise<EventListResponse> {
    return apiClient.get<EventListResponse>('/events', params as Record<string, unknown>);
  },

  async getEvent(eventId: number): Promise<Event | null> {
    try {
      return await apiClient.get<Event>(`/events/${eventId}`);
    } catch {
      return null;
    }
  },

  async getAlerts(params?: AlertFilterParams): Promise<EventListResponse> {
    return apiClient.get<EventListResponse>('/alerts', params as Record<string, unknown>);
  },
};
