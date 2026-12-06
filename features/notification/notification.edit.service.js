const { AppError } = require('#shared/errors/error.http');
const HTTP = require('#shared/response/response.status');
const Notification = require('./notification.model');
const NotificationReply = require('./notification.reply.model');
const { broadcastNotificationActivity } = require('./notification.activity.service');
const { updateQueuedDeliveryBody } = require('./notification.delivery.cancel.service');
const { ACTIVE_STATE, buildOwnedNotificationFilter, buildOwnedReplyFilter } = require('./notification.ownership');
const { removeAttachmentsByPath } = require('./notification.edit.attachments');
const { resolveEditMentionCodes, notifyAddedMentions } = require('./notification.edit.mentions');
const normalizeEditedText = (text) => String(text || '').trim();

const editNotificationText = async ({ notificationId, uniqueCode, text, mentions, removedAttachmentPaths }) => {
  const trimmedText = normalizeEditedText(text);
  const filter = buildOwnedNotificationFilter({ notificationId, uniqueCode, state: ACTIVE_STATE });
  const notification = await Notification.findOne(filter).select('attachments featureLinks mentions').lean();
  if (!notification) throw new AppError('Message not found', HTTP.NOT_FOUND);

  const attachments = removeAttachmentsByPath(notification.attachments, removedAttachmentPaths);
  const hasOtherContent = attachments.length > 0 || (notification.featureLinks || []).length > 0;
  if (!trimmedText && !hasOtherContent) throw new AppError('Message cannot be empty', HTTP.BAD_REQUEST);

  const { mentionCodes, mentionNames, addedCodes } = await resolveEditMentionCodes({
    mentions,
    existingMentions: notification.mentions || [],
    actorUniqueCode: uniqueCode,
  });
  const editedAt = new Date();
  await Notification.updateOne(
    { _id: notificationId },
    { $set: { body: trimmedText, attachments, mentions: mentionCodes, editedAt } }
  );
  await updateQueuedDeliveryBody({ notificationId, body: trimmedText });
  await notifyAddedMentions({ notificationId, actorUniqueCode: uniqueCode, addedCodes, text: trimmedText });
  await broadcastNotificationActivity({ notificationId, activityType: 'edited' });
  return { body: trimmedText, editedAt, attachments, mentionNames };
};

const editReplyText = async ({ replyId, uniqueCode, text, mentions, removedAttachmentPaths }) => {
  const trimmedText = normalizeEditedText(text);
  const filter = buildOwnedReplyFilter({ replyId, uniqueCode, state: ACTIVE_STATE });
  const reply = await NotificationReply.findOne(filter)
    .select('notificationId attachments featureLinks mentions')
    .lean();
  if (!reply) throw new AppError('Reply not found', HTTP.NOT_FOUND);

  const attachments = removeAttachmentsByPath(reply.attachments, removedAttachmentPaths);
  const hasOtherContent = attachments.length > 0 || (reply.featureLinks || []).length > 0;
  if (!trimmedText && !hasOtherContent) throw new AppError('Reply cannot be empty', HTTP.BAD_REQUEST);

  const { mentionCodes, mentionNames, addedCodes } = await resolveEditMentionCodes({
    mentions,
    existingMentions: reply.mentions || [],
    actorUniqueCode: uniqueCode,
  });
  const editedAt = new Date();
  await NotificationReply.updateOne(
    { _id: replyId },
    { $set: { text: trimmedText, attachments, mentions: mentionCodes, editedAt } }
  );
  await updateQueuedDeliveryBody({ notificationId: reply.notificationId, replyId, body: trimmedText });
  await notifyAddedMentions({
    notificationId: reply.notificationId,
    actorUniqueCode: uniqueCode,
    addedCodes,
    text: trimmedText,
    replyId,
  });
  await broadcastNotificationActivity({
    notificationId: reply.notificationId,
    activityType: 'reply_edited',
    replyId,
  });
  return { text: trimmedText, editedAt, attachments, mentionNames };
};

module.exports = { editNotificationText, editReplyText };