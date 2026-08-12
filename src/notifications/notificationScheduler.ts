import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const REMINDER_NOTIFICATION_ID = 'daily_6pm_reminder';

/**
 * Schedules the automated evening check-in reminder for 6:00 PM
 * if no habits have been completed today.
 */
export async function scheduleDaily6PmReminder() {
  if (Platform.OS === 'web') return;

  // Cancel any existing reminder to avoid duplicate scheduling
  await cancelDaily6PmReminder();

  const trigger = new Date();
  trigger.setHours(18, 0, 0, 0);

  // If 6:00 PM has already passed today, schedule for tomorrow
  if (Date.now() > trigger.getTime()) {
    trigger.setDate(trigger.getDate() + 1);
  }

  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_NOTIFICATION_ID,
    content: {
      title: 'Daily Reflective Journal',
      body: 'Take a moment to check in with Sinkron and reflect on your day.',
      data: {
        type: 'missed_habit_6pm_notification',
        triggerReason: 'missed_habit_6pm_notification',
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: trigger,
    },
  });
}

export async function cancelDaily6PmReminder() {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelScheduledNotificationAsync(REMINDER_NOTIFICATION_ID);
  } catch (e) {
  }
}