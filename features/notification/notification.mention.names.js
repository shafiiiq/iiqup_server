const { resolveActorsByUniqueCodes } = require('./notification.actor.resolver');

const buildMentionNameMap = async (documents) => {
  const mentionCodes = [...new Set(documents.flatMap((document) => document.mentions || []))];
  const actors = await resolveActorsByUniqueCodes(mentionCodes);
  return new Map(actors.map((actor) => [actor.uniqueCode, actor.name]));
};

const readMentionNames = (mentionCodes, mentionNameByCode) =>
  (mentionCodes || []).map((mentionCode) => mentionNameByCode.get(mentionCode)).filter(Boolean);

module.exports = { buildMentionNameMap, readMentionNames };