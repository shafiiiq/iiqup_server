const { resolveActorByUniqueCode, resolveActorsByUniqueCodes } = require('./notification.actor.resolver');
const { toUniqueCodes } = require('./notification.create.service');
const { recordNotificationActivity } = require('./notification.activity.service');
const { PUSH_BODY_PREVIEW_LENGTH } = require('./notification.constant');
const { buildMentionNameMap, readMentionNames } = require('./notification.mention.names');

const FALLBACK_AUTHOR_NAME = 'Someone';

const resolveEditMentionCodes = async ({ mentions, existingMentions, actorUniqueCode }) => {
  const requestedMentions = Array.isArray(mentions) ? mentions : [];
  const actors = await resolveActorsByUniqueCodes(toUniqueCodes(requestedMentions));
  const requestedCodes = actors.map((actor) => actor.uniqueCode).filter((uniqueCode) => uniqueCode !== actorUniqueCode);
  const mentionCodes = toUniqueCodes([...existingMentions, ...requestedCodes]);
  const mentionNameByCode = await buildMentionNameMap([{ mentions: mentionCodes }]);
  return {
    mentionCodes,
    mentionNames: readMentionNames(mentionCodes, mentionNameByCode),
    addedCodes: requestedCodes.filter((uniqueCode) => !existingMentions.includes(uniqueCode)),
  };
};

const notifyAddedMentions = async ({ notificationId, actorUniqueCode, addedCodes, text, replyId = null }) => {
  if (addedCodes.length === 0) return;
  const author = await resolveActorByUniqueCode(actorUniqueCode);
  await recordNotificationActivity({
    notificationId,
    actorUniqueCode,
    notifyCodes: addedCodes,
    title: `${author?.name || FALLBACK_AUTHOR_NAME} mentioned you`,
    body: text.slice(0, PUSH_BODY_PREVIEW_LENGTH),
    activityType: 'mention',
    replyId,
  });
};

module.exports = { resolveEditMentionCodes, notifyAddedMentions };