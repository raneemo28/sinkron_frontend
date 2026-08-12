import api from './client';

export const habitsApi = {
  list: () => api.get('/habits'),
  get: (id: string) => api.get(`/habits/${id}`),
  create: (payload: any) => api.post('/habits', payload),
  update: (id: string, payload: any) => api.patch(`/habits/${id}`, payload),
  archive: (id: string) => api.patch(`/habits/${id}/archive`),
  unarchive: (id: string) => api.post(`/habits/${id}/unarchive`),
  delete: (id: string) => api.delete(`/habits/${id}`),
  complete: (id: string, payload: { date: string }) => api.post(`/habits/${id}/complete`, payload),
  sync: (payload: any) => api.post('/habits/sync', payload),
  achievements: () => api.get('/habits/achievements'),
};