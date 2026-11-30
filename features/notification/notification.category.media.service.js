const HTTP = require('#shared/response/response.status');
const { AppError } = require('#shared/errors/error.http');
const Notification = require('./notification.model');
const NotificationReply = require('./notification.reply.model');
const { getCategoryMemberCodes } = require('./notification.category.members.service');
const { resolveSourceAttachments, buildSourceKey } = require('./notification.attachment.resolver');
const { CATEGORY_MEDIA_LIMIT } = require('./notification.constant');

const toMediaAttachment = (attachment) => ({
  filePath: attachment.filePath,
  fileName: attachment.fileName || '',
  mimeType: attachment.mimeType || '',
});

const removeDuplicatePaths = (attachments) => [
  ...new Map(attachments.map((attachment) => [attachment.filePath, attachment])).values(),
];

const listCategoryMedia = async ({ categoryKey, requesterCode }) => {
  const members = await getCategoryMemberCodes(categoryKey);
  if (!members.includes(requesterCode)) {
    throw new AppError('Only category participants can do this', HTTP.FORBIDDEN);
  }

  const notifications = await Notification.find({ categoryKey, audience: requesterCode, deletedAt: null })
    .select('attachments source')
    .sort({ lastActivityAt: -1, _id: -1 })
    .limit(CATEGORY_MEDIA_LIMIT)
    .lean();
  if (notifications.length === 0) return [];

  const [sourceAttachments, replies] = await Promise.all([
    resolveSourceAttachments(notifications),
    NotificationReply.find({
      notificationId: { $in: notifications.map((notification) => notification._id) },
      deletedAt: null,
      'attachments.0': { $exists: true },
    })
      .select('attachments')
      .sort({ createdAt: -1, _id: -1 })
      .lean(),
  ]);

  const notificationAttachments = notifications.flatMap((notification) => [
    ...(notification.source ? sourceAttachments.get(buildSourceKey(notification.source)) || [] : []),
    ...(notification.attachments || []),
  ]);
  const replyAttachments = replies.flatMap((reply) => reply.attachments || []);

  return removeDuplicatePaths([...notificationAttachments, ...replyAttachments]).map(toMediaAttachment);
};

module.exports = { listCategoryMedia };