import api from './client';

export const usersApi = {
  getProfile: () => api.get('/users/me'),
  updateSettings: (payload: { aiAccessEnabled?: boolean; notificationsEnabled?: boolean }) =>
    api.patch('/users/me/settings', payload),
  deleteAccount: (payload: { confirm: boolean }) =>
    api.delete('/users/me', { data: payload }),
  consent: () => api.post('/users/consent'),
};