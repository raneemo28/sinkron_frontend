import api from './client';

export const commitmentsApi = {
  list: () => api.get('/commitments'),
  get: (id: string) => api.get(`/commitments/${id}`),
  create: (payload: {
  title: string,
  duration: number,
  daysOfWeek: string,
  scheduledTime: string,
  intensity: number
}) => api.post('/commitments', payload),
  update: (id: string, payload: {
  title?: string,
  duration?: number,
  daysOfWeek?: string,
  scheduledTime?: string,
  intensity?: number
}) => api.patch(`/commitments/${id}`, payload),
  delete: (id: string) => api.delete(`/commitments/${id}`),
  range: (params: { start: string; end: string }) => api.get('/commitments/range', { params }),
};