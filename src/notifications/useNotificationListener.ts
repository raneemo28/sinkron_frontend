import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';

const router = { push: (_params: any) => {} };

export function useNotificationListener() {

  useEffect(() => {
    const subscription1 = Notifications.addNotificationReceivedListener((notification) => {
      console.log('Notification received:', notification);
    });

    const subscription2 = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      if (data?.type === 'journal_reminder' || data?.type === 'missed_habit_6pm_notification') {
        router.push({
          pathname: '/journal/ConversationScreen',
          params: {
            type: 'reflective_journal',
            triggerReason: (data?.triggerReason as string | undefined) ?? 'missed_habit_6pm_notification',
          },
        });
      }
    });

    return () => {
      subscription1.remove();
      subscription2.remove();
    };
  }, [router]);
}
