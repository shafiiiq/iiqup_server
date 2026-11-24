const { AppError } = require('#shared/errors/error.http');
const HTTP = require('#shared/response/response.status');
const { resolveActorsByUniqueCodes } = require('#features/notification/notification.actor.resolver');
const { SCHEDULE_KINDS } = require('./schedule.constant');

const resolveParticipants = async ({ participantCodes, creatorCode, kind }) => {
  const requestedCodes =
    kind === SCHEDULE_KINDS.MEETING ? participantCodes.filter((code) => code !== creatorCode) : participantCodes;

  if (kind === SCHEDULE_KINDS.MEETING && requestedCodes.length === 0) {
    throw new AppError('Select at least one person to meet with', HTTP.BAD_REQUEST);
  }

  const actors = await resolveActorsByUniqueCodes(requestedCodes);
  const actorByCode = new Map(actors.map((actor) => [actor.uniqueCode, actor]));
  if (requestedCodes.some((code) => !actorByCode.has(code))) {
    throw new AppError('Selected person not found', HTTP.BAD_REQUEST);
  }

  return requestedCodes.map((code) => ({ uniqueCode: code, name: actorByCode.get(code).name }));
};

module.exports = { resolveParticipants };