import api from './client';

export const categoriesApi = {
  list: () => api.get('/categories'),
  get: (id: string) => api.get(`/categories/${id}`),
  create: (payload: { name: string ,description?: string }) => api.post('/categories', payload),
  update: (id: string, payload: { name: string ,description?: string }) => api.patch(`/categories/${id}`, payload),
  delete: (id: string) => api.delete(`/categories/${id}`),
};