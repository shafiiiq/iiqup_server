const { AppError } = require('#shared/errors/error.http');
const HTTP = require('#shared/response/response.status');
const NotificationReply = require('./notification.reply.model');
const { assertValidObjectId, findVisibleNotification } = require('./notification.access');
const { resolveActorsByUniqueCodes } = require('./notification.actor.resolver');

const buildLikeUsers = async (likes) => {
  const actors = await resolveActorsByUniqueCodes(likes.map((like) => like.uniqueCode));
  const actorByCode = new Map(actors.map((actor) => [actor.uniqueCode, actor]));
  return [...likes]
    .sort((firstLike, secondLike) => new Date(secondLike.likedAt) - new Date(firstLike.likedAt))
    .filter((like) => actorByCode.has(like.uniqueCode))
    .map((like) => {
      const actor = actorByCode.get(like.uniqueCode);
      return {
        uniqueCode: actor.uniqueCode,
        name: actor.name,
        designation: actor.designation || '',
        profilePicPath: actor.profilePicPath || '',
        at: like.likedAt,
      };
    });
};

const getNotificationLikeDetails = async ({ notificationId, uniqueCode }) => {
  const notification = await findVisibleNotification(notificationId, uniqueCode, 'likes');
  return { users: await buildLikeUsers(notification.likes || []) };
};

const getReplyLikeDetails = async ({ replyId, uniqueCode }) => {
  assertValidObjectId(replyId, 'reply id');
  const reply = await NotificationReply.findOne({ _id: replyId, deletedAt: null })
    .select('notificationId likes')
    .lean();
  if (!reply) throw new AppError('Reply not found', HTTP.NOT_FOUND);
  await findVisibleNotification(reply.notificationId, uniqueCode, '_id');
  return { users: await buildLikeUsers(reply.likes || []) };
};

module.exports = { getNotificationLikeDetails, getReplyLikeDetails };