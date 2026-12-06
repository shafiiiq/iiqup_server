const logger = require('#shared/logger/logger');
const Notification = require('#features/notification/notification.model');
const { broadcastNotificationActivity } = require('#features/notification/notification.activity.service');
const { updateQueuedDeliveryBody } = require('#features/notification/notification.delivery.cancel.service');
const { NOTIFICATION_SOURCE_KEY } = require('../fleet/maintenance/maintenance.constant');
const {
  buildMaintenanceNotificationTitle,
  buildMaintenanceNotificationBody,
  buildMaintenanceNotificationAttachments,
} = require('../fleet/maintenance/maintenance.notification.content');

const syncMaintenanceNotificationAfterEdit = async ({ maintenance }) => {
  try {
    const maintenanceRecord = maintenance.toObject();
    const body = buildMaintenanceNotificationBody(maintenanceRecord);

    const notification = await Notification.findOneAndUpdate(
      {
        'source.modelKey': NOTIFICATION_SOURCE_KEY,
        'source.documentId': String(maintenanceRecord._id),
        deletedAt: null,
      },
      {
        $set: {
          title: buildMaintenanceNotificationTitle(maintenanceRecord),
          body,
          attachments: buildMaintenanceNotificationAttachments(maintenanceRecord),
          editedAt: new Date(),
        },
      },
      { new: true }
    )
      .select('_id')
      .lean();

    if (!notification) return;

    await updateQueuedDeliveryBody({ notificationId: notification._id, body });
    await broadcastNotificationActivity({ notificationId: notification._id, activityType: 'edited' });
  } catch (error) {
    logger.error('[maintenance.notification.edit] syncMaintenanceNotificationAfterEdit', error);
  }
};

module.exports = { syncMaintenanceNotificationAfterEdit };