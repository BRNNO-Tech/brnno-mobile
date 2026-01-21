// notificationService.js
// Handles push notifications using Firebase Cloud Messaging

const admin = require('firebase-admin');
const logger = require('firebase-functions/logger');

/**
 * Send push notification to a user
 * @param {string} userId - The user's Firebase UID
 * @param {object} notification - Notification data
 * @param {string} notification.type - Type of notification (NEW_JOB_REQUEST, DETAILER_ASSIGNED, etc.)
 * @param {string} notification.jobId - Job ID if applicable
 * @param {object} notification.data - Additional data for the notification
 */
async function sendPushNotification(userId, notification) {
  try {
    // Get user's FCM token from Firestore
    const userDoc = await admin.firestore().collection('users').doc(userId).get();

    if (!userDoc.exists) {
      logger.warn(`User ${userId} not found`);
      return;
    }

    const userData = userDoc.data();
    const fcmToken = userData.fcmToken;

    if (!fcmToken) {
      logger.warn(`No FCM token found for user ${userId}`);
      return;
    }

    // Build notification message based on type
    let message = buildNotificationMessage(notification);

    // Send notification
    const response = await admin.messaging().send({
      token: fcmToken,
      ...message,
    });

    logger.info(`Notification sent to ${userId}:`, response);
    return response;
  } catch (error) {
    logger.error(`Error sending notification to ${userId}:`, error);
    throw error;
  }
}

/**
 * Build notification message based on type
 */
function buildNotificationMessage(notification) {
  const { type, jobId, data, detailerId } = notification;

  switch (type) {
    case 'NEW_JOB_REQUEST':
      return {
        notification: {
          title: 'New Job Request',
          body: `${data.customerName} needs ${data.serviceName} - $${data.earnings}`,
        },
        data: {
          type: 'NEW_JOB_REQUEST',
          jobId: jobId,
          customerName: data.customerName || '',
          serviceName: data.serviceName || '',
          earnings: data.earnings || '',
          address: data.address || '',
          scheduledDate: data.date || '',
          scheduledTime: data.time || '',
        },
        android: {
          priority: 'high',
          notification: {
            sound: 'default',
            channelId: 'job_requests',
            priority: 'high',
          },
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
              'content-available': 1,
            },
          },
        },
      };

    case 'DETAILER_ASSIGNED':
      return {
        notification: {
          title: 'Detailer Assigned',
          body: 'A detailer has been assigned to your booking',
        },
        data: {
          type: 'DETAILER_ASSIGNED',
          jobId: jobId,
          detailerId: detailerId || '',
        },
        android: {
          priority: 'high',
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
            },
          },
        },
      };

    case 'JOB_ACCEPTED':
      return {
        notification: {
          title: 'Job Accepted',
          body: 'Your job request has been accepted',
        },
        data: {
          type: 'JOB_ACCEPTED',
          jobId: jobId,
        },
      };

    case 'JOB_DECLINED':
      return {
        notification: {
          title: 'Job Declined',
          body: 'A detailer declined your job request. Finding another detailer...',
        },
        data: {
          type: 'JOB_DECLINED',
          jobId: jobId,
        },
      };

    default:
      return {
        notification: {
          title: 'Notification',
          body: 'You have a new notification',
        },
        data: {
          type: type || 'UNKNOWN',
        },
      };
  }
}

/**
 * Send notification to multiple users
 */
async function sendBulkNotifications(userIds, notification) {
  const promises = userIds.map((userId) => sendPushNotification(userId, notification));
  return Promise.allSettled(promises);
}

module.exports = {
  sendPushNotification,
  sendBulkNotifications,
};
