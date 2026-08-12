import * as SecureStore from 'expo-secure-store';
import { useSettingsStore } from '../settingsStore';

jest.mock('expo-secure-store');

describe('settings store', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useSettingsStore.setState({ language: 'ar', theme: 'system', notificationsEnabled: false, aiAccessEnabled: true, _loaded: false });
  });

  it('should return default settings when no stored settings exist', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
    await useSettingsStore.getState().load();
    const settings = useSettingsStore.getState();
    expect(settings.language).toBe('ar');
    expect(settings.theme).toBe('system');
    expect(settings.notificationsEnabled).toBe(false);
    expect(settings.aiAccessEnabled).toBe(true);
    expect(settings._loaded).toBe(true);
  });

  it('should merge stored settings with defaults', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(
      JSON.stringify({ language: 'ar', theme: 'dark' })
    );
    await useSettingsStore.getState().load();
    const settings = useSettingsStore.getState();
    expect(settings.language).toBe('ar');
    expect(settings.theme).toBe('dark');
    expect(settings.notificationsEnabled).toBe(false);
    expect(settings.aiAccessEnabled).toBe(true);
  });

  it('should return default settings on parse error', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue('invalid json');
    await useSettingsStore.getState().load();
    const settings = useSettingsStore.getState();
    expect(settings.language).toBe('ar');
    expect(settings.theme).toBe('system');
    expect(settings.notificationsEnabled).toBe(false);
    expect(settings.aiAccessEnabled).toBe(true);
    expect(settings._loaded).toBe(true);
  });

  it('should persist partial settings and return merged result', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
    (SecureStore.setItemAsync as jest.Mock).mockResolvedValue(undefined);

    await useSettingsStore.getState().update({ language: 'ar' });

    expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
      'sinkron_settings',
      JSON.stringify({ language: 'ar', theme: 'system', notificationsEnabled: false, aiAccessEnabled: true })
    );
    expect(useSettingsStore.getState().language).toBe('ar');
  });

  it('should store settings as JSON', async () => {
    (SecureStore.getItemAsync as jest.Mock).mockResolvedValue(null);
    (SecureStore.setItemAsync as jest.Mock).mockResolvedValue(undefined);

    await useSettingsStore.getState().update({ notificationsEnabled: true, aiAccessEnabled: false });

    const stored = JSON.parse((SecureStore.setItemAsync as jest.Mock).mock.calls[0][1]);
    expect(stored.notificationsEnabled).toBe(true);
    expect(stored.aiAccessEnabled).toBe(false);
  });
});
