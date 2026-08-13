import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { devicesApi } from '../api/devices.api';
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

async function getDeviceId(): Promise<string> {
  let id = await SecureStore.getItemAsync('device_id');
  if (!id) {
    id = generateUuid();
    await SecureStore.setItemAsync('device_id', id);
  }
  return id;
}

export async function scheduleDaily6PmReminder() {
  await cancelDaily6PmReminder();
  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Sinkron',
      body: 'Complete your habits today!',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      hour: 18,
      minute: 0,
      repeats: true,
    },
  });
  await SecureStore.setItemAsync('daily_reminder_id', identifier);
}

export async function cancelDaily6PmReminder() {
  const identifier = await SecureStore.getItemAsync('daily_reminder_id');
  if (identifier) {
    await Notifications.cancelScheduledNotificationAsync(identifier);
    await SecureStore.deleteItemAsync('daily_reminder_id');
  }
}
