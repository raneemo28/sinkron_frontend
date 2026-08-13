import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { usersApi } from '../api/users.api';

const SETTINGS_KEY = 'sinkron_settings';

export interface AppSettings {
  language: 'en' | 'ar';
  theme: 'light' | 'dark' | 'system';
  notificationsEnabled: boolean;
  aiAccessEnabled: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  language: 'ar',
  theme: 'system',
  notificationsEnabled: false,
  aiAccessEnabled: true,
};

interface SettingsState extends AppSettings {
  _loaded: boolean;
  load: () => Promise<void>;
  update: (partial: Partial<AppSettings>) => Promise<void>;
}

const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch {
      // ignore storage errors
    }
  },
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  _loaded: false,
  load: async () => {
    const raw = await secureStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      set({ ...DEFAULT_SETTINGS, _loaded: true });
      return;
    }
    try {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      set({ ...DEFAULT_SETTINGS, ...parsed, _loaded: true });
    } catch {
      set({ ...DEFAULT_SETTINGS, _loaded: true });
    }
  },
  update: async (partial: Partial<AppSettings>) => {
    const current = { ...get() };
    delete (current as any)._loaded;
    const next = { ...current, ...partial };
    await secureStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    set({ ...next, _loaded: true });

    const backendPayload: Record<string, boolean> = {};
    if (partial.aiAccessEnabled !== undefined) backendPayload.aiAccessEnabled = partial.aiAccessEnabled;
    if (partial.notificationsEnabled !== undefined) backendPayload.notificationsEnabled = partial.notificationsEnabled;
    if (Object.keys(backendPayload).length > 0) {
      try {
        await usersApi.updateSettings(backendPayload);
      } catch {
        // ignore backend sync failure — local settings already persisted
      }
    }
  },
}));
