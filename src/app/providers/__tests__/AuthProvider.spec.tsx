import { AuthProvider, useAuth } from '../AuthProvider';
import React from 'react';
import { renderHook } from '@testing-library/react-native';

jest.mock('../../../api/client', () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
    get: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

jest.mock('../../../api/devices.api', () => ({
  devicesApi: { registerToken: jest.fn() },
}));

jest.mock('../../../api/users.api', () => ({
  usersApi: { consent: jest.fn() },
}));

jest.mock('expo-secure-store');

jest.mock('../../../db/client', () => ({
  db: {
    query: {
      localSession: { findFirst: jest.fn() },
    },
    insert: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
  },
  dbGet: jest.fn(),
  dbRun: jest.fn(),
  initializeDatabase: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../../db/schema', () => ({
  localSession: { name: 'local_session' },
  localCompletionLog: { name: 'local_completion_log' },
}));

jest.mock('../../../db/utils/id', () => ({
  createId: () => 'test-id',
}));

jest.mock('../../../notifications', () => ({
  registerForPushNotifications: jest.fn().mockResolvedValue('token'),
}));

describe('AuthProvider', () => {
  it('should provide default context values', () => {
    const { result } = renderHook(() => useAuth());
    expect(result.current.user).toBeNull();
    expect(result.current.loading).toBe(true);
    expect(result.current.consentGiven).toBe(false);
  });

  it('should provide login, register, logout functions', () => {
    const { result } = renderHook(() => useAuth());
    expect(typeof result.current.login).toBe('function');
    expect(typeof result.current.register).toBe('function');
    expect(typeof result.current.logout).toBe('function');
  });
});