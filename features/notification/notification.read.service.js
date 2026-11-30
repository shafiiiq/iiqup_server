const Notification = require('./notification.model');
const NotificationReply = require('./notification.reply.model');
const { findVisibleNotification } = require('./notification.access');
const { buildUnreadQuery, buildUnseenReplyQuery } = require('./notification.query.builder');
const { buildScopeQuery, findScopeNotificationIds } = require('./notification.scope.service');
const { resolveActorsByUniqueCodes } = require('./notification.actor.resolver');

const markNotificationRead = async ({ notificationId, uniqueCode }) => {
  await findVisibleNotification(notificationId, uniqueCode, '_id');
  await Notification.updateOne(
    { _id: notificationId, recipients: uniqueCode, 'readBy.uniqueCode': { $ne: uniqueCode } },
    { $push: { readBy: { uniqueCode, readAt: new Date() } } }
  );
};

const markAllNotificationsRead = async ({ uniqueCode }) => {
  await Notification.updateMany(buildUnreadQuery(uniqueCode), {
    $push: { readBy: { uniqueCode, readAt: new Date() } },
  });
};

const markScopeRead = async ({ uniqueCode, tab, categoryKey, personCode }) => {
  const scope = { uniqueCode, tab, categoryKey, personCode };
  const readAt = new Date();
  const unreadQuery = { ...(await buildScopeQuery(scope)), ...buildUnreadQuery(uniqueCode) };
  const notificationIds = await findScopeNotificationIds(scope);

  await Notification.updateMany(unreadQuery, { $push: { readBy: { uniqueCode, readAt } } });
  if (notificationIds.length === 0) return;
  await NotificationReply.updateMany(
    { notificationId: { $in: notificationIds }, ...buildUnseenReplyQuery(uniqueCode) },
    { $push: { viewedBy: { uniqueCode, viewedAt: readAt } } }
  );
};

const listNotificationViewers = async ({ notificationId, uniqueCode }) => {
  const notification = await findVisibleNotification(notificationId, uniqueCode, 'readBy');
  const readTimeByCode = new Map(notification.readBy.map((receipt) => [receipt.uniqueCode, receipt.readAt]));
  const actors = await resolveActorsByUniqueCodes([...readTimeByCode.keys()]);
  return actors.map((actor) => ({ ...actor, readAt: readTimeByCode.get(actor.uniqueCode) }));
};

module.exports = { markNotificationRead, markAllNotificationsRead, markScopeRead, listNotificationViewers };