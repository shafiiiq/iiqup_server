const logger = require('#shared/logger/logger');
const { createNotification } = require('./notification.create.service');
const { resolveActorAvatarUrl } = require('./notification.actor.avatar');
const { resolveImageUrls } = require('./notification.image.urls');
const { resolveActorByUniqueCode } = require('./notification.actor.resolver');
const { resolveCategoryLabels } = require('./notification.category.service');
const { getNotificationCounts } = require('./notification.count.service');
const { enqueueDelivery, claimWakePush } = require('./notification.delivery.queue.service');
const { dispatchNotificationToUser, dispatchUnreadCountToUser } = require('#core/notification/push/push.dispatcher');

const buildPushPayload = (notification, counts, overrides = {}) => {
  const [firstAction] = notification.actions;
  const payloadActor = overrides.actor ?? notification.actor;
  const defaultPrimaryAction = firstAction
    ? { modelKey: firstAction.modelKey, documentId: firstAction.documentId, screenKey: firstAction.screenKey }
    : null;

  return {
    kind: 'notification',
    notificationId: String(notification._id),
    replyId: overrides.replyId ? String(overrides.replyId) : null,
    notificationKind: notification.kind,
    categoryKey: notification.categoryKey || null,
    categoryLabel: overrides.categoryLabel ?? '',
    title: overrides.title ?? notification.title,
    body: overrides.body ?? notification.body,
    tapIntent: overrides.tapIntent ?? null,
    priority: notification.priority,
    unreadCount: counts.unread,
    totalUnread: counts.total,
    mentionsUnread: counts.mentionsUnread,
    repliesUnread: counts.repliesUnread,
    actor: payloadActor
      ? {
          uniqueCode: payloadActor.uniqueCode,
          name: payloadActor.name,
          profilePicPath: payloadActor.profilePicPath,
        }
      : null,
    primaryAction: Object.hasOwn(overrides, 'primaryAction') ? overrides.primaryAction : defaultPrimaryAction,
    actorAvatarUrl: overrides.actorAvatarUrl ?? null,
    imagePaths: overrides.imagePaths ?? [],
    createdAt: new Date(notification.createdAt).toISOString(),
  };
};

const logPushOutcome = (uniqueCode, result) => {
  if (result.status === 'rejected') {
    logger.error(`[notification.dispatcher] push to ${uniqueCode} failed: ${result.reason?.stack || result.reason}`);
    return;
  }
  const { pushNotification } = result.value;
  if (!pushNotification?.success) {
    logger.warn(
      `[notification.dispatcher] push to ${uniqueCode} not delivered: ${pushNotification?.message || 'unknown'}`
    );
  }
};

const pushToUsers = async (notification, uniqueCodes, overrides, avatarActor = notification.actor) => {
  const actorAvatarUrl = await resolveActorAvatarUrl(avatarActor);
  const imageUrls = await resolveImageUrls(overrides?.imagePaths);
  const categoryLabels = notification.categoryKey
    ? await resolveCategoryLabels([notification.categoryKey])
    : new Map();
  const categoryLabel = categoryLabels.get(notification.categoryKey) || '';
  const results = await Promise.allSettled(
    uniqueCodes.map(async (uniqueCode) => {
      const counts = await getNotificationCounts(uniqueCode);
      const queuedPayload = buildPushPayload(notification, counts, {
        ...overrides,
        body: overrides?.pushBodyByUniqueCode?.[uniqueCode] ?? overrides?.body,
        tapIntent: overrides?.tapIntentByUniqueCode?.[uniqueCode] ?? null,
        actorAvatarUrl,
        categoryLabel,
        actor: avatarActor,
      });
      const delivery = await enqueueDelivery({ uniqueCode, payload: queuedPayload });
      const shouldPush = await claimWakePush(uniqueCode);
      if (!shouldPush) logger.info(`[notification.dispatcher] wake push suppressed for ${uniqueCode}`);
      return dispatchNotificationToUser(
        uniqueCode,
        { ...queuedPayload, imageUrls, pushId: delivery.pushId, sequence: delivery.sequence },
        { shouldPush }
      );
    })
  );
  results.forEach((result, index) => logPushOutcome(uniqueCodes[index], result));
  return results;
};

const syncCountsForUsers = (uniqueCodes) =>
  Promise.allSettled(
    uniqueCodes.map(async (uniqueCode) => {
      const counts = await getNotificationCounts(uniqueCode);
      return dispatchUnreadCountToUser(uniqueCode, counts);
    })
  );

const pushNotificationActivity = async (
  notification,
  uniqueCodes,
  { title, body, pushBodyByUniqueCode = {}, tapIntentByUniqueCode = {}, actorUniqueCode, replyId = null }
) => {
  const avatarActor = actorUniqueCode ? await resolveActorByUniqueCode(actorUniqueCode) : notification.actor;
  await pushToUsers(
    notification,
    uniqueCodes,
    { title, body, pushBodyByUniqueCode, tapIntentByUniqueCode, primaryAction: null, replyId },
    avatarActor
  );
  const silentAudience = notification.audience.filter((uniqueCode) => !uniqueCodes.includes(uniqueCode));
  await syncCountsForUsers(silentAudience);
};

const notifyWithStage = async (notificationInput, setStage = () => {}) => {
  setStage('creating notification');
  const notification = await createNotification(notificationInput);
  if (!notification) return null;

  if (notificationInput.isSilent) {
    await syncCountsForUsers(notification.recipients);
    return notification;
  }

  setStage('dispatching notification');
  await pushToUsers(notification, notification.recipients, {
    imagePaths: notificationInput.pushImagePaths || [],
    pushBodyByUniqueCode: notificationInput.pushBodyByUniqueCode,
    tapIntentByUniqueCode: notificationInput.tapIntentByUniqueCode,
  });
  return notification;
};

const notify = (notificationInput) => notifyWithStage(notificationInput);

const notifySafely = async (notificationInput) => {
  let stage = 'creating notification';
  try {
    return await notifyWithStage(notificationInput, (currentStage) => {
      stage = currentStage;
    });
  } catch (error) {
    const details = error instanceof Error ? error.stack || error.message : String(error);
    logger.error(`[notification.dispatcher] notifySafely failed while ${stage}: ${details}`);
    return null;
  }
};

const syncNotificationCounts = async (uniqueCode) => {
  const counts = await getNotificationCounts(uniqueCode);
  dispatchUnreadCountToUser(uniqueCode, counts);
  return counts;
};

module.exports = { notify, notifySafely, pushNotificationActivity, syncNotificationCounts, syncCountsForUsers };