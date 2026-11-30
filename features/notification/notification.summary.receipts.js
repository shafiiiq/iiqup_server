const Notification = require('./notification.model');
const { buildNotificationReceiptSummaries, buildReplyReceiptSummaries } = require('./notification.receipt.service');

const resolveEventReceipts = async (notification, event) => {
  if (event.eventType === 'notification') {
    const summaries = await buildNotificationReceiptSummaries([notification]);
    return summaries.get(String(notification._id)) || null;
  }
  if (event.eventType === 'reply') {
    const summaries = await buildReplyReceiptSummaries({
      replyIds: [event.replyId],
      audience: notification.audience || [],
    });
    return summaries.get(event.replyId) || null;
  }
  return null;
};

const attachPersonReceipts = async (entries) => {
  const notificationIds = entries
    .filter((entry) => entry.latestEvent.eventType === 'notification')
    .map((entry) => entry.latestEvent.notificationId);
  const replyParentIds = entries
    .filter((entry) => entry.latestEvent.eventType === 'reply')
    .map((entry) => entry.latestEvent.notificationId);

  const documents = await Notification.find({ _id: { $in: [...notificationIds, ...replyParentIds] } })
    .select('recipients readBy audience')
    .lean();
  const documentById = new Map(documents.map((document) => [String(document._id), document]));
  const notificationSummaries = await buildNotificationReceiptSummaries(
    notificationIds.map((id) => documentById.get(id)).filter(Boolean)
  );

  return Promise.all(
    entries.map(async (entry) => {
      const { latestEvent } = entry;
      let receipts = null;
      if (latestEvent.eventType === 'notification') {
        receipts = notificationSummaries.get(latestEvent.notificationId) || null;
      }
      if (latestEvent.eventType === 'reply') {
        const parent = documentById.get(latestEvent.notificationId);
        if (parent) {
          const replySummaries = await buildReplyReceiptSummaries({
            replyIds: [latestEvent.replyId],
            audience: parent.audience || [],
          });
          receipts = replySummaries.get(latestEvent.replyId) || null;
        }
      }
      return { ...entry, latestEvent: { ...latestEvent, receipts } };
    })
  );
};

module.exports = { resolveEventReceipts, attachPersonReceipts };