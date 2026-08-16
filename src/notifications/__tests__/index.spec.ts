import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { registerForPushNotifications, getNotificationPermissionStatus, requestNotificationPermission } from '../index';
import { devicesApi } from '../../api/devices.api';

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
  setNotificationHandler: jest.fn(),
  addNotificationResponseReceivedListener: jest.fn(),
  addNotificationScheduledListener: jest.fn(),
  removeNotificationSubscription: jest.fn(),
  getNotificationPermissionsAsync: jest.fn(),
}));

jest.mock('expo-device', () => {
  const state = { isDevice: true };
  return {
    get isDevice() {
      return state.isDevice;
    },
    set isDevice(value) {
      state.isDevice = value;
    },
    osName: 'ios',
    osVersion: '1.0',
    modelName: 'TestDevice',
    getDeviceTypeAsync: jest.fn(),
    getDeviceId: jest.fn(),
    getOsName: jest.fn(),
    getOsVersion: jest.fn(),
    getModelNameAsync: jest.fn(),
    getBatteryLevelAsync: jest.fn(),
    getBatteryStateAsync: jest.fn(),
    isBatteryOptimizationEnabledAsync: jest.fn(),
    getSystemName: jest.fn(),
    getSystemVersion: jest.fn(),
    getDeviceType: jest.fn(),
  };
});

jest.mock('expo-secure-store');
jest.mock('../../api/devices.api');

describe('notifications', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('registerForPushNotifications', () => {
    it('should return null when not on a physical device', async () => {
      const deviceModule = require('expo-device');
      deviceModule.isDevice = false;
      const result = await registerForPushNotifications();
      expect(result).toBeNull();
    });

    it('should return null when permission is denied', async () => {
      const deviceModule = require('expo-device');
      deviceModule.isDevice = true;
      (Notifications.getPermissionsAsync as unknown as jest.Mock).mockResolvedValue({ status: 'denied' });
      (Notifications.requestPermissionsAsync as unknown as jest.Mock).mockResolvedValue({ status: 'denied' });

      const result = await registerForPushNotifications();
      expect(result).toBeNull();
    });

    it('should register device token when permission granted', async () => {
      const deviceModule = require('expo-device');
      deviceModule.isDevice = true;
      (Notifications.getPermissionsAsync as unknown as jest.Mock).mockResolvedValue({ status: 'granted' });
      (Notifications.getExpoPushTokenAsync as unknown as jest.Mock).mockResolvedValue({ data: 'push-token' });
      (devicesApi.registerToken as unknown as jest.Mock).mockResolvedValue(undefined);
      (SecureStore.getItemAsync as unknown as jest.Mock).mockResolvedValue('device-id');

      const result = await registerForPushNotifications();
      expect(result).toBe('push-token');
      expect(devicesApi.registerToken).toHaveBeenCalledWith({
        deviceId: 'device-id',
        pushToken: 'push-token',
        platform: expect.any(String),
      });
    });
  });

  describe('getNotificationPermissionStatus', () => {
    it('should return the permission status', async () => {
      (Notifications.getPermissionsAsync as unknown as jest.Mock).mockResolvedValue({ status: 'granted' });
      const result = await getNotificationPermissionStatus();
      expect(result).toBe('granted');
    });
  });

  describe('requestNotificationPermission', () => {
    it('should return the permission status', async () => {
      (Notifications.requestPermissionsAsync as unknown as jest.Mock).mockResolvedValue({ status: 'granted' });
      const result = await requestNotificationPermission();
      expect(result).toBe('granted');
    });
  });
});
