const Notification = require('./notification.model');
const NotificationCategory = require('./notification.category.model');
const { paginateByCursor, clampLimit } = require('#shared/pagination/pagination.cursor');
const { buildTabQuery } = require('./notification.query.builder');
const { resolveSourceAttachments } = require('./notification.attachment.resolver');
const { serializeNotification } = require('./notification.serializer');
const { countUnseenRepliesByNotification } = require('./notification.reply.stats');
const { countUnreadNotifications, countUnreadMentions, countUnreadByCategory } = require('./notification.count.service');
const { resolveCategoryLabels, resolveCategoryAvatars } = require('./notification.category.service');
const { buildNotificationReceiptSummaries } = require('./notification.receipt.service');
const { buildMentionNameMap } = require('./notification.mention.names');
const { NOTIFICATION_LIST_LIMIT, NOTIFICATION_TABS } = require('./notification.constant');

const listNotifications = async ({ uniqueCode, tab, categoryKey, personCode, before, limit }) => {
  const tabQuery = await buildTabQuery({ uniqueCode, tab, categoryKey });
  const query =
    typeof personCode === 'string' && personCode ? { ...tabQuery, 'actor.uniqueCode': personCode } : tabQuery;
  const { items, pagination } = await paginateByCursor(Notification, query, {
    cursor: before,
    limit: clampLimit(limit, NOTIFICATION_LIST_LIMIT.DEFAULT, NOTIFICATION_LIST_LIMIT.MAX),
    sortField: 'lastActivityAt',
  });
  const [receiptSummaries, attachmentsBySource, unseenReplyCounts, categoryLabels, mentionNameByCode] = await Promise.all([
    buildNotificationReceiptSummaries(items),
    resolveSourceAttachments(items),
    countUnseenRepliesByNotification(
      items.map((notification) => notification._id),
      uniqueCode
    ),
    resolveCategoryLabels([...new Set(items.map((notification) => notification.categoryKey).filter(Boolean))]),
    buildMentionNameMap(items),
  ]);

  return {
    items: items.map((notification) =>
      serializeNotification(
        notification,
        uniqueCode,
        attachmentsBySource,
        unseenReplyCounts,
        categoryLabels,
        receiptSummaries,
        mentionNameByCode
      )
    ),
    pagination,
  };
};

const listAvailableTabs = async (uniqueCode) => {
  const [notificationCategoryKeys, memberCategoryKeys, unread, mentionsUnread, unreadByCategory] = await Promise.all([
    Notification.distinct('categoryKey', { audience: uniqueCode, categoryKey: { $ne: null } }),
    NotificationCategory.distinct('key', { members: uniqueCode }),
    countUnreadNotifications(uniqueCode),
    countUnreadMentions(uniqueCode),
    countUnreadByCategory(uniqueCode),
  ]);
  const categoryKeys = [...new Set([...notificationCategoryKeys, ...memberCategoryKeys])];
  const [labels, avatars] = await Promise.all([
    resolveCategoryLabels(categoryKeys),
    resolveCategoryAvatars(categoryKeys),
  ]);

  const categoryTabs = categoryKeys
    .map((categoryKey) => ({
      id: `${NOTIFICATION_TABS.CATEGORY}:${categoryKey}`,
      tab: NOTIFICATION_TABS.CATEGORY,
      categoryKey,
      label: labels.get(categoryKey),
      avatarPath: avatars.get(categoryKey) || '',
      pendingCount: unreadByCategory.get(categoryKey) || 0,
    }))
    .sort((first, second) => first.label.localeCompare(second.label));

  return [
    { id: NOTIFICATION_TABS.ALL, tab: NOTIFICATION_TABS.ALL, label: 'All', pendingCount: unread },
    { id: NOTIFICATION_TABS.UNREAD, tab: NOTIFICATION_TABS.UNREAD, label: 'Unread', pendingCount: unread },
    { id: NOTIFICATION_TABS.MENTIONS, tab: NOTIFICATION_TABS.MENTIONS, label: 'Mentions', pendingCount: mentionsUnread },
    ...categoryTabs,
  ];
};

module.exports = { listNotifications, listAvailableTabs };