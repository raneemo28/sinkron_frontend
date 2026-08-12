import api from './client';

export const devicesApi = {
  registerToken: (payload: { deviceId: string; pushToken: string; platform: string }) =>
    api.patch('/devices/token', payload),
};