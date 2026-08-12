import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { devicesApi } from '../api/devices.api';
import { scheduleDaily6PmReminder, cancelDaily6PmReminder } from './notificationScheduler';
import { generateUuid } from '../utils/uuid';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function registerForPushNotifications() {
  if (!Device.isDevice) {
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  const token = await Notifications.getExpoPushTokenAsync({
    projectId: 'sinkron-app',
  });

  if (token.data) {
    await devicesApi.registerToken({ deviceId: await getDeviceId(), pushToken: token.data, platform: Platform.OS });
  }

  return token.data;
}

export async function getNotificationPermissionStatus() {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

export async function requestNotificationPermission() {
  const { status } = await Notifications.requestPermissionsAsync();
  return status;
}

export { scheduleDaily6PmReminder, cancelDaily6PmReminder };

async function getDeviceId(): Promise<string> {
  let id = await SecureStore.getItemAsync('device_id');
  if (!id) {
    id = generateUuid();
    await SecureStore.setItemAsync('device_id', id);
  }
  return id;
}
