import { authApi } from '../auth.api';
import { habitsApi } from '../habits.api';
import { categoriesApi } from '../categories.api';
import { commitmentsApi } from '../commitments.api';
import { conversationsApi } from '../conversations.api';
import { devicesApi } from '../devices.api';
import { badgesApi } from '../badges.api';
import { usersApi } from '../users.api';

jest.mock('../client', () => ({
  __esModule: true,
  default: {
    post: jest.fn(),
    get: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

const mockApi = require('../client').default;

describe('API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('authApi', () => {
    it('should call login endpoint with correct payload', async () => {
      mockApi.post.mockResolvedValue({ data: { accessToken: 'token' } });
      await authApi.login({ email: 'user@example.com', password: 'secret', deviceId: 'dev-1', platform: 'android' });
      expect(mockApi.post).toHaveBeenCalledWith('/users/auth/login', {
        email: 'user@example.com',
        password: 'secret',
        deviceId: 'dev-1',
        platform: 'android',
      });
    });

    it('should call register endpoint with correct payload', async () => {
      mockApi.post.mockResolvedValue({ data: { message: 'Check your email' } });
      await authApi.register({ email: 'user@example.com', password: 'secret', timezone: 'UTC' });
      expect(mockApi.post).toHaveBeenCalledWith('/users/auth/register', {
        email: 'user@example.com',
        password: 'secret',
        timezone: 'UTC',
      });
    });

    it('should call verifyEmail endpoint', async () => {
      mockApi.post.mockResolvedValue({ data: {} });
      await authApi.verifyEmail('token-123');
      expect(mockApi.post).toHaveBeenCalledWith('/users/auth/verify-email', { token: 'token-123' });
    });

    it('should call refresh endpoint with optional deviceId', async () => {
      mockApi.post.mockResolvedValue({ data: { accessToken: 'new-token' } });
      await authApi.refresh({ refreshToken: 'refresh-123', deviceId: 'dev-1' });
      expect(mockApi.post).toHaveBeenCalledWith('/users/auth/refresh', {
        refreshToken: 'refresh-123',
        deviceId: 'dev-1',
      });
    });

    it('should call logout endpoint with optional params', async () => {
      mockApi.post.mockResolvedValue({ data: {} });
      await authApi.logout('refresh-123', true);
      expect(mockApi.post).toHaveBeenCalledWith('/users/auth/logout', {
        refreshToken: 'refresh-123',
        allDevices: true,
      });
    });

    it('should call forgotPassword endpoint', async () => {
      mockApi.post.mockResolvedValue({ data: {} });
      await authApi.forgotPassword({ email: 'user@example.com' });
      expect(mockApi.post).toHaveBeenCalledWith('/users/auth/forgot-password', {
        email: 'user@example.com',
      });
    });

    it('should call resetPassword endpoint', async () => {
      mockApi.post.mockResolvedValue({ data: {} });
      await authApi.resetPassword({ token: 'token-123', newPassword: 'new-secret' });
      expect(mockApi.post).toHaveBeenCalledWith('/users/auth/reset-password', {
        token: 'token-123',
        newPassword: 'new-secret',
      });
    });

    it('should call google endpoint', async () => {
      mockApi.post.mockResolvedValue({ data: { accessToken: 'google-token' } });
      await authApi.google('google-id-token');
      expect(mockApi.post).toHaveBeenCalledWith('/users/auth/google/token', { idToken: 'google-id-token' });
    });
  });

  describe('habitsApi', () => {
    it('should call list endpoint', async () => {
      mockApi.get.mockResolvedValue({ data: [] });
      await habitsApi.list();
      expect(mockApi.get).toHaveBeenCalledWith('/habits');
    });

    it('should call create endpoint with payload', async () => {
      mockApi.post.mockResolvedValue({ data: { id: 'habit-1' } });
      await habitsApi.create({
        categoryId: 'cat-1',
        title: 'Walk',
        coreValue: 'Health',
        planType: 'CONSISTENT',
        intensity: 5,
        duration: 15,
        daysOfWeek: 'MON,TUE,WED',
        scheduledTime: '07:00',
      });
      expect(mockApi.post).toHaveBeenCalledWith('/habits', {
        categoryId: 'cat-1',
        title: 'Walk',
        coreValue: 'Health',
        planType: 'CONSISTENT',
        intensity: 5,
        duration: 15,
        daysOfWeek: 'MON,TUE,WED',
        scheduledTime: '07:00',
      });
    });

    it('should call update endpoint', async () => {
      mockApi.patch.mockResolvedValue({ data: { id: 'habit-1' } });
      await habitsApi.update('habit-1', { title: 'Run', coreValue: 'Fitness' });
      expect(mockApi.patch).toHaveBeenCalledWith('/habits/habit-1', {
        title: 'Run',
        coreValue: 'Fitness',
      });
    });

    it('should call archive endpoint', async () => {
      mockApi.patch.mockResolvedValue({ data: {} });
      await habitsApi.archive('habit-1');
      expect(mockApi.patch).toHaveBeenCalledWith('/habits/habit-1/archive');
    });

    it('should call unarchive endpoint', async () => {
      mockApi.post.mockResolvedValue({ data: {} });
      await habitsApi.unarchive('habit-1');
      expect(mockApi.post).toHaveBeenCalledWith('/habits/habit-1/unarchive');
    });

    it('should call delete endpoint', async () => {
      mockApi.delete.mockResolvedValue({ data: {} });
      await habitsApi.delete('habit-1');
      expect(mockApi.delete).toHaveBeenCalledWith('/habits/habit-1');
    });

    it('should call complete endpoint', async () => {
      mockApi.post.mockResolvedValue({ data: {} });
      await habitsApi.complete('habit-1');
      expect(mockApi.post).toHaveBeenCalledWith('/habits/habit-1/complete');
    });

    it('should call sync endpoint with completions', async () => {
      mockApi.post.mockResolvedValue({ data: {} });
      await habitsApi.sync({
        completions: [
          { habitId: 'habit-1', completedAt: '2024-01-01T00:00:00Z' },
        ],
      });
      expect(mockApi.post).toHaveBeenCalledWith('/habits/sync', {
        completions: [
          { habitId: 'habit-1', completedAt: '2024-01-01T00:00:00Z' },
        ],
      });
    });

    it('should call achievements endpoint', async () => {
      mockApi.get.mockResolvedValue({ data: [] });
      await habitsApi.achievements();
      expect(mockApi.get).toHaveBeenCalledWith('/habits/achievements');
    });

    it('should call getCompletions endpoint with date range', async () => {
      mockApi.get.mockResolvedValue({ data: [] });
      await habitsApi.getCompletions('2024-01-01', '2024-01-31');
      expect(mockApi.get).toHaveBeenCalledWith('/habits/completions', {
        params: { from: '2024-01-01', to: '2024-01-31' },
      });
    });
  });

  describe('categoriesApi', () => {
    it('should call list endpoint', async () => {
      mockApi.get.mockResolvedValue({ data: [] });
      await categoriesApi.list();
      expect(mockApi.get).toHaveBeenCalledWith('/categories');
    });

    it('should call get endpoint', async () => {
      mockApi.get.mockResolvedValue({ data: { id: 'cat-1' } });
      await categoriesApi.get('cat-1');
      expect(mockApi.get).toHaveBeenCalledWith('/categories/cat-1');
    });

    it('should call create endpoint', async () => {
      mockApi.post.mockResolvedValue({ data: { id: 'cat-1' } });
      await categoriesApi.create({ name: 'Health', description: 'Health habits' });
      expect(mockApi.post).toHaveBeenCalledWith('/categories', {
        name: 'Health',
        description: 'Health habits',
      });
    });

    it('should call update endpoint', async () => {
      mockApi.patch.mockResolvedValue({ data: { id: 'cat-1' } });
      await categoriesApi.update('cat-1', { name: 'Fitness' });
      expect(mockApi.patch).toHaveBeenCalledWith('/categories/cat-1', { name: 'Fitness' });
    });

    it('should call delete endpoint', async () => {
      mockApi.delete.mockResolvedValue({ data: {} });
      await categoriesApi.delete('cat-1');
      expect(mockApi.delete).toHaveBeenCalledWith('/categories/cat-1');
    });
  });

  describe('commitmentsApi', () => {
    it('should call list endpoint', async () => {
      mockApi.get.mockResolvedValue({ data: [] });
      await commitmentsApi.list();
      expect(mockApi.get).toHaveBeenCalledWith('/commitments');
    });

    it('should call get endpoint', async () => {
      mockApi.get.mockResolvedValue({ data: { id: 'commit-1' } });
      await commitmentsApi.get('commit-1');
      expect(mockApi.get).toHaveBeenCalledWith('/commitments/commit-1');
    });

    it('should call create endpoint', async () => {
      mockApi.post.mockResolvedValue({ data: { id: 'commit-1' } });
      await commitmentsApi.create({
        title: 'Morning Walk',
        duration: 15,
        daysOfWeek: 'MON,TUE,WED',
        scheduledTime: '07:00',
        intensity: 5,
      });
      expect(mockApi.post).toHaveBeenCalledWith('/commitments', {
        title: 'Morning Walk',
        duration: 15,
        daysOfWeek: 'MON,TUE,WED',
        scheduledTime: '07:00',
        intensity: 5,
      });
    });

    it('should call update endpoint', async () => {
      mockApi.patch.mockResolvedValue({ data: { id: 'commit-1' } });
      await commitmentsApi.update('commit-1', { duration: 20 });
      expect(mockApi.patch).toHaveBeenCalledWith('/commitments/commit-1', { duration: 20 });
    });

    it('should call delete endpoint', async () => {
      mockApi.delete.mockResolvedValue({ data: {} });
      await commitmentsApi.delete('commit-1');
      expect(mockApi.delete).toHaveBeenCalledWith('/commitments/commit-1');
    });

    it('should call range endpoint with date params', async () => {
      mockApi.get.mockResolvedValue({ data: [] });
      await commitmentsApi.range({ start: '2024-01-01', end: '2024-01-31' });
      expect(mockApi.get).toHaveBeenCalledWith('/commitments/range', {
        params: { start: '2024-01-01', end: '2024-01-31' },
      });
    });
  });

  describe('conversationsApi', () => {
    it('should call startSession endpoint', async () => {
      mockApi.post.mockResolvedValue({ data: { id: 'session-1' } });
      await conversationsApi.startSession();
      expect(mockApi.post).toHaveBeenCalledWith('/conversations/session');
    });

    it('should call finalizeSession endpoint with entries', async () => {
      mockApi.patch.mockResolvedValue({ data: {} });
      await conversationsApi.finalizeSession('session-1', [
        { moodRating: 0.5, toneTag: 'Neutral', cbtTechnique: 'Journaling' },
      ]);
      expect(mockApi.patch).toHaveBeenCalledWith('/conversations/session/session-1/finalize', [
        { moodRating: 0.5, toneTag: 'Neutral', cbtTechnique: 'Journaling' },
      ]);
    });

    it('should call getSafetyTree endpoint', async () => {
      mockApi.get.mockResolvedValue({ data: {} });
      await conversationsApi.getSafetyTree();
      expect(mockApi.get).toHaveBeenCalledWith('/conversations/safety-check');
    });

    it('should call downloadQwenModel endpoint with blob response type', async () => {
      mockApi.get.mockResolvedValue({ data: new Blob() });
      await conversationsApi.downloadQwenModel();
      expect(mockApi.get).toHaveBeenCalledWith('/models/qwen2.5-1.5b-instruct-q4_k_m.gguf', {
        responseType: 'blob',
      });
    });
  });

  describe('devicesApi', () => {
    it('should call registerToken endpoint', async () => {
      mockApi.patch.mockResolvedValue({ data: {} });
      await devicesApi.registerToken({
        deviceId: 'dev-1',
        pushToken: 'push-123',
        platform: 'android',
      });
      expect(mockApi.patch).toHaveBeenCalledWith('/devices/token', {
        deviceId: 'dev-1',
        pushToken: 'push-123',
        platform: 'android',
      });
    });
  });

  describe('badgesApi', () => {
    it('should call list endpoint', async () => {
      mockApi.get.mockResolvedValue({ data: [] });
      await badgesApi.list();
      expect(mockApi.get).toHaveBeenCalledWith('/badges');
    });
  });

  describe('usersApi', () => {
    it('should call getProfile endpoint', async () => {
      mockApi.get.mockResolvedValue({ data: { id: 'user-1' } });
      await usersApi.getProfile();
      expect(mockApi.get).toHaveBeenCalledWith('/users/me');
    });

    it('should call updateSettings endpoint', async () => {
      mockApi.patch.mockResolvedValue({ data: { id: 'user-1' } });
      await usersApi.updateSettings({ aiAccessEnabled: true, notificationsEnabled: false });
      expect(mockApi.patch).toHaveBeenCalledWith('/users/me/settings', {
        aiAccessEnabled: true,
        notificationsEnabled: false,
      });
    });

    it('should call deleteAccount endpoint with confirm payload', async () => {
      mockApi.delete.mockResolvedValue({ data: {} });
      await usersApi.deleteAccount({ confirm: true });
      expect(mockApi.delete).toHaveBeenCalledWith('/users/me', { data: { confirm: true } });
    });

    it('should call consent endpoint', async () => {
      mockApi.post.mockResolvedValue({ data: {} });
      await usersApi.consent();
      expect(mockApi.post).toHaveBeenCalledWith('/users/consent');
    });
  });
});
