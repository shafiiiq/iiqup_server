const Notification = require('./notification.model');
const NotificationReply = require('./notification.reply.model');
const { buildUnseenReplyQuery } = require('./notification.query.builder');

const countUnseenRepliesByCategory = async (uniqueCode) => {
  const visibleNotifications = await Notification.find({
    audience: uniqueCode,
    deletedAt: null,
    categoryKey: { $ne: null },
  })
    .select('_id categoryKey')
    .lean();
  if (visibleNotifications.length === 0) return new Map();

  const categoryByNotificationId = new Map(
    visibleNotifications.map((notification) => [String(notification._id), notification.categoryKey])
  );
  const groups = await NotificationReply.aggregate([
    {
      $match: {
        notificationId: { $in: visibleNotifications.map((notification) => notification._id) },
        ...buildUnseenReplyQuery(uniqueCode),
      },
    },
    { $group: { _id: '$notificationId', count: { $sum: 1 } } },
  ]);

  const countByCategory = new Map();
  groups.forEach((group) => {
    const categoryKey = categoryByNotificationId.get(String(group._id));
    countByCategory.set(categoryKey, (countByCategory.get(categoryKey) || 0) + group.count);
  });
  return countByCategory;
};

const countUnseenRepliesTotal = async (uniqueCode) => {
  const visibleNotificationIds = await Notification.distinct('_id', { audience: uniqueCode, deletedAt: null });
  if (visibleNotificationIds.length === 0) return 0;
  return NotificationReply.countDocuments({
    notificationId: { $in: visibleNotificationIds },
    ...buildUnseenReplyQuery(uniqueCode),
  });
};

module.exports = { countUnseenRepliesByCategory, countUnseenRepliesTotal };