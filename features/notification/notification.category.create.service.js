const HTTP = require('#shared/response/response.status');
const { AppError } = require('#shared/errors/error.http');
const { ensureCategory } = require('./notification.category.service');
const {
  broadcastChange,
  getCategoryMemberCodes,
  registerCategoryParticipants,
} = require('./notification.category.members.service');
const { resolveActorsByUniqueCodes } = require('./notification.actor.resolver');
const { toUniqueCodes } = require('./notification.create.service');

const createCategory = async ({ label, requesterCode, uniqueCodes }) => {
  const category = await ensureCategory({ label, uniqueCode: requesterCode });
  const currentMembers = await getCategoryMemberCodes(category.key);
  if (currentMembers.length > 0 && !currentMembers.includes(requesterCode)) {
    throw new AppError('Category already exists', HTTP.CONFLICT);
  }

  const actors = await resolveActorsByUniqueCodes(toUniqueCodes(uniqueCodes));
  const memberCodes = toUniqueCodes([requesterCode, ...actors.map((actor) => actor.uniqueCode)]);
  await registerCategoryParticipants(category.key, memberCodes);
  broadcastChange(memberCodes);

  return { key: category.key, label: category.label, avatarPath: '' };
};

module.exports = { createCategory };