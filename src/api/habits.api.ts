import api from './client';

export const habitsApi = {
  list: () => api.get('/habits'),
  create: (payload: {
  categoryId: string,
  title: string,
  coreValue: string,
  planType: "CONSISTENT" | "BUILD" | "CHALLENGE",
  intensity?: number,
  duration?: number,
  daysOfWeek?: string,
  scheduledTime?: string
}) => api.post('/habits', payload),
  update: (id: string, payload: {
  title?: string,
  categoryId?: string,
  coreValue?: string,
  planType?: "CONSISTENT" | "BUILD" | "CHALLENGE",
}) => api.patch(`/habits/${id}`, payload),
  archive: (id: string) => api.patch(`/habits/${id}/archive`),
  unarchive: (id: string) => api.post(`/habits/${id}/unarchive`),
  delete: (id: string) => api.delete(`/habits/${id}`),
  complete: (id: string) => api.post(`/habits/${id}/complete`),
  sync: (payload: {
  completions: [
    {
      habitId: string,
      completedAt: string
    }
  ]
}) => api.post('/habits/sync', payload),
  achievements: () => api.get('/habits/achievements'),
  getCompletions: (from: string, to: string) => api.get('/habits/completions', { params: { from, to } }),
};