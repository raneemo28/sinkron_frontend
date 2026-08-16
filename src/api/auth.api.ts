import api from './client';

export const authApi = {
  login: (payload: { email: string; password: string; deviceId: string; platform: string }) =>
    api.post('/users/auth/login', payload),
  register: (payload: { email: string; password: string; timezone: string;}) =>
    api.post('/users/auth/register', payload),
  verifyEmail: (token: string) =>
    api.post('/users/auth/verify-email', { token }),
  refresh: (payload: { refreshToken: string ,deviceId?: string }) =>
    api.post('/users/auth/refresh', { refreshToken: payload.refreshToken , deviceId: payload.deviceId }),
  logout: (refreshToken?: string, allDevices?: boolean) => api.post('/users/auth/logout', { refreshToken, allDevices }),
  forgotPassword: (payload: { email: string }) =>
    api.post('/users/auth/forgot-password', payload),
  resetPassword: (payload: { token: string; newPassword: string }) =>
    api.post('/users/auth/reset-password', payload),
  google: (idToken: string) => api.post('/users/auth/google/token', { idToken }),
};