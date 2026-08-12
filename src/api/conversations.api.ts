import api from './client';

export const conversationsApi = {
  startSession: (payload: { userId: string }) => api.post('/conversations/session', payload),
  finalizeSession: (id: string, entries: any[]) => api.patch(`/conversations/session/${id}/finalize`, entries),
  getSafetyTree: () => api.get('/conversations/safety-check'),
};