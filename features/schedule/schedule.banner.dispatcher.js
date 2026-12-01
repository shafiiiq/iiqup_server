const logger = require('#shared/logger/logger');
const notificationEvents = require('#core/notification/events/notification.events');
const { buildApnsHeaders, dispatchMessageToUser } = require('#core/notification/push/push.fcm');
const { buildSyncPayload } = require('#core/notification/sync/sync.payload');
const {
  SCHEDULE_BANNER_KIND,
  SCHEDULE_BANNER_CATEGORIES,
  SCHEDULE_STICKY_BANNER_TYPES,
} = require('./schedule.constant');
const { endScheduleActivities } = require('./schedule.activity.service');

const buildBannerKey = (scheduleId) => `schedule_banner_${scheduleId}`;

const toStringDataMap = (values) =>
  Object.fromEntries(
    Object.entries(values)
      .filter(([, value]) => value !== undefined && value !== null)
      .map(([key, value]) => [key, String(value)])
  );

const buildBannerMessage = ({ uniqueCode, bannerType, scheduleId, threadNotificationId, title, body, details }) => {
  const bannerKey = buildBannerKey(scheduleId);
  const categoryIdentifier = SCHEDULE_BANNER_CATEGORIES[bannerType];
  return {
    data: toStringDataMap({
      kind: SCHEDULE_BANNER_KIND,
      bannerType,
      scheduleId,
      notificationId: bannerKey,
      threadNotificationId,
      title,
      body,
      categoryIdentifier,
      isSticky: SCHEDULE_STICKY_BANNER_TYPES.includes(bannerType),
      ...details,
      ...buildSyncPayload(uniqueCode),
    }),
    apns: {
      headers: buildApnsHeaders(bannerKey),
      payload: {
        aps: {
          alert: { title, body },
          sound: 'default',
          category: categoryIdentifier,
          'interruption-level': 'time-sensitive',
        },
      },
    },
    android: { priority: 'high' },
  };
};

const sendScheduleBanner = async ({
  uniqueCode,
  bannerType,
  scheduleId,
  threadNotificationId,
  title,
  body,
  details,
}) => {
  const result = await dispatchMessageToUser(
    uniqueCode,
    buildBannerMessage({ uniqueCode, bannerType, scheduleId, threadNotificationId, title, body, details })
  );
  if (result.success) {
    logger.info(`[schedule.banner] ${bannerType} banner to ${uniqueCode} schedule ${scheduleId} delivered`);
  } else {
    logger.warn(`[schedule.banner] banner to ${uniqueCode} not delivered: ${result.message || 'unknown'}`);
  }
  return result;
};

const dismissScheduleBanner = (uniqueCodes, scheduleId) => {
  uniqueCodes.forEach((uniqueCode) =>
    notificationEvents.emit('dismiss-notification', { uniqueCode, notificationId: buildBannerKey(scheduleId) })
  );
  endScheduleActivities(uniqueCodes, scheduleId).catch((error) =>
    logger.error(`[schedule.banner] live activity end failed: ${error.stack || error.message}`)
  );
};

module.exports = { sendScheduleBanner, dismissScheduleBanner };