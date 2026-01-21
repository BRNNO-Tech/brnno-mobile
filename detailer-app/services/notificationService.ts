// notificationService.ts
// Push notification setup for Expo (React Native)

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

// Configure how notifications are displayed when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

interface PushNotificationData {
  type: 'NEW_JOB_REQUEST' | 'DETAILER_ASSIGNED' | 'JOB_STARTED' | 'JOB_COMPLETED';
  jobId: string;
  data?: any;
}

class NotificationService {
  private expoPushToken: string | null = null;

  /**
   * Register device for push notifications
   * Call this when user logs in or enables notifications
   */
  async registerForPushNotifications(): Promise<string | null> {
    let token = null;

    if (Device.isDevice) {
      // Check existing permissions
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      // Request permissions if not granted
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('Failed to get push token - permission denied');
        return null;
      }

      // Get Expo push token
      token = (await Notifications.getExpoPushTokenAsync()).data;
      console.log('Expo Push Token:', token);
      this.expoPushToken = token;

      // Save token to database so backend can send notifications
      await this.saveTokenToDatabase(token);
    } else {
      console.log('Must use physical device for push notifications');
    }

    // Android-specific channel setup
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('job-requests', {
        name: 'Job Requests',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
        sound: 'notification.wav', // Add custom sound file to assets
      });
    }

    return token;
  }

  /**
   * Save push token to database
   * This allows backend to send notifications to this device
   */
  private async saveTokenToDatabase(token: string): Promise<void> {
    try {
      // TODO: Save to your backend (Supabase/MongoDB/Firebase)
      // Example with fetch:
      /*
      await fetch('https://your-api.com/api/users/push-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${userAuthToken}`,
        },
        body: JSON.stringify({
          pushToken: token,
          platform: Platform.OS,
        }),
      });
      */
      console.log('Token saved to database:', token);
    } catch (error) {
      console.error('Error saving push token:', error);
    }
  }

  /**
   * Setup notification listeners
   * Call this in your App.tsx or main component
   */
  setupNotificationListeners(
    onNotificationReceived: (notification: Notifications.Notification) => void,
    onNotificationTapped: (response: Notifications.NotificationResponse) => void
  ) {
    // Listener for when notification is received while app is open
    const receivedListener = Notifications.addNotificationReceivedListener(onNotificationReceived);

    // Listener for when user taps notification
    const responseListener = Notifications.addNotificationResponseReceivedListener(onNotificationTapped);

    // Return cleanup function
    return () => {
      Notifications.removeNotificationSubscription(receivedListener);
      Notifications.removeNotificationSubscription(responseListener);
    };
  }

  /**
   * Send local notification (for testing)
   */
  async sendLocalNotification(title: string, body: string, data?: any): Promise<void> {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'notification.wav',
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: null, // Send immediately
    });
  }

  /**
   * Cancel all pending notifications
   */
  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  /**
   * Get badge count
   */
  async getBadgeCount(): Promise<number> {
    return await Notifications.getBadgeCountAsync();
  }

  /**
   * Set badge count
   */
  async setBadgeCount(count: number): Promise<void> {
    await Notifications.setBadgeCountAsync(count);
  }
}

// Export singleton instance
export const notificationService = new NotificationService();

/**
 * Backend function to send push notification via Expo
 * This would be called from your backend (Node.js/Python/etc)
 */
export async function sendPushNotification(
  userId: string,
  notification: PushNotificationData
): Promise<void> {
  try {
    // 1. Get user's push token from database
    const pushToken = await getUserPushToken(userId);
    
    if (!pushToken) {
      console.log(`No push token found for user ${userId}`);
      return;
    }

    // 2. Construct notification message
    const message = {
      to: pushToken,
      sound: 'default',
      title: getNotificationTitle(notification.type),
      body: getNotificationBody(notification.type, notification.data),
      data: notification,
      priority: 'high',
      channelId: 'job-requests', // Android channel
    };

    // 3. Send to Expo Push Notification service
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const result = await response.json();
    console.log('Push notification sent:', result);
  } catch (error) {
    console.error('Error sending push notification:', error);
  }
}

// Helper functions
async function getUserPushToken(userId: string): Promise<string | null> {
  // TODO: Fetch from your database
  return 'ExponentPushToken[xxxxxxxxxxxxxxxxxxxxxx]';
}

function getNotificationTitle(type: string): string {
  switch (type) {
    case 'NEW_JOB_REQUEST':
      return '🚗 New Job Request!';
    case 'DETAILER_ASSIGNED':
      return '✅ Detailer Assigned';
    case 'JOB_STARTED':
      return '🧽 Detailer has arrived';
    case 'JOB_COMPLETED':
      return '✨ Job Complete!';
    default:
      return 'BRNNO Notification';
  }
}

function getNotificationBody(type: string, data: any): string {
  switch (type) {
    case 'NEW_JOB_REQUEST':
      return `New ${data?.serviceType || 'job'} request nearby. Tap to accept!`;
    case 'DETAILER_ASSIGNED':
      return `${data?.detailerName || 'Your detailer'} has accepted your booking.`;
    case 'JOB_STARTED':
      return 'Your detailing service has started.';
    case 'JOB_COMPLETED':
      return 'Your vehicle is ready! Don\'t forget to leave a review.';
    default:
      return 'You have a new notification';
  }
}

// Example usage in App.tsx:
/*
import { notificationService } from './notificationService';
import { useEffect } from 'react';

function App() {
  useEffect(() => {
    // Register for push notifications
    notificationService.registerForPushNotifications();

    // Setup listeners
    const cleanup = notificationService.setupNotificationListeners(
      (notification) => {
        console.log('Notification received:', notification);
        // Handle notification received while app is open
        // e.g., show the job request modal
      },
      (response) => {
        console.log('Notification tapped:', response);
        // Handle user tapping notification
        // e.g., navigate to job details screen
        const { jobId } = response.notification.request.content.data;
        navigation.navigate('JobDetails', { jobId });
      }
    );

    return cleanup;
  }, []);

  return <YourAppComponents />;
}
*/
