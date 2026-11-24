const { resolveActorsByUniqueCodes } = require('#features/notification/notification.actor.resolver');
const { serializeSchedule } = require('./schedule.serializer');

const presentSchedules = async (schedules, viewerCode) => {
  const actorCodes = [
    ...new Set(
      schedules
        .flatMap((schedule) => [schedule.createdByCode, ...(schedule.participantCodes || []), schedule.assigneeCode])
        .filter(Boolean)
    ),
  ];
  const actors = await resolveActorsByUniqueCodes(actorCodes);
  const actorByCode = new Map(actors.map((actor) => [actor.uniqueCode, actor]));
  return schedules.map((schedule) => serializeSchedule(schedule, actorByCode, viewerCode));
};

module.exports = { presentSchedules };