const { AppError } = require('#shared/errors/error.http');
const HTTP = require('#shared/response/response.status');
const { assertValidObjectId } = require('#features/notification/notification.access');
const Schedule = require('./schedule.model');
const { SCHEDULE_KINDS, SCHEDULE_STATUS } = require('./schedule.constant');
const { normalizeScheduleInput } = require('./schedule.input');
const { resolveParticipants } = require('./schedule.participant.resolver');
const { presentSchedules } = require('./schedule.presentation.service');
const { announceScheduleUpdated, announceScheduleProgress } = require('./schedule.notification.service');
const { dismissScheduleBanner } = require('./schedule.banner.dispatcher');
const { broadcastScheduleChange } = require('./schedule.realtime');
const { listInvolvedCodes } = require('./schedule.involved');

const MODIFIABLE_STATUSES = [SCHEDULE_STATUS.SCHEDULED, SCHEDULE_STATUS.AWAITING_CONFIRMATION];

const loadOwnedModifiableSchedule = async ({ scheduleId, uniqueCode }) => {
  assertValidObjectId(scheduleId, 'schedule id');
  const schedule = await Schedule.findOne({ _id: scheduleId, createdByCode: uniqueCode }).lean();
  if (!schedule) throw new AppError('Schedule not found', HTTP.NOT_FOUND);
  if (schedule.status && !MODIFIABLE_STATUSES.includes(schedule.status)) {
    throw new AppError('This schedule can no longer be changed', HTTP.CONFLICT);
  }
  return schedule;
};

const presentForCreator = async (schedule, uniqueCode) => {
  const [presented] = await presentSchedules([schedule], uniqueCode);
  return presented;
};

const updateSchedule = async ({ scheduleId, uniqueCode, ...rawInput }) => {
  const previous = await loadOwnedModifiableSchedule({ scheduleId, uniqueCode });
  const input = normalizeScheduleInput(rawInput);
  const participants = await resolveParticipants({
    participantCodes: input.participantCodes,
    creatorCode: uniqueCode,
    kind: input.kind,
  });

  const updated = await Schedule.findOneAndUpdate(
    { _id: previous._id, createdByCode: uniqueCode },
    {
      $set: {
        kind: input.kind,
        title: input.title,
        remarks: input.remarks,
        date: input.date,
        time: input.time,
        participants,
        participantCodes: participants.map((participant) => participant.uniqueCode),
        assigneeCode: null,
        assigneeName: '',
        meetingType: input.meetingType,
        client: input.client,
        status: input.kind === SCHEDULE_KINDS.MEETING ? SCHEDULE_STATUS.AWAITING_CONFIRMATION : SCHEDULE_STATUS.SCHEDULED,
        confirmedBy: [],
        acknowledgedBy: [],
        lastReminderAt: null,
        reminderClosedAt: null,
        liveActivityStartedCodes: [],
      },
    },
    { new: true }
  ).lean();

  dismissScheduleBanner(listInvolvedCodes(previous), String(previous._id));
  await announceScheduleUpdated({ schedule: updated, actorUniqueCode: uniqueCode });
  broadcastScheduleChange(
    [...new Set([...listInvolvedCodes(previous), ...listInvolvedCodes(updated)])],
    String(updated._id)
  );
  return presentForCreator(updated, uniqueCode);
};

const cancelSchedule = async ({ scheduleId, uniqueCode }) => {
  const schedule = await loadOwnedModifiableSchedule({ scheduleId, uniqueCode });
  const cancelled = await Schedule.findOneAndUpdate(
    { _id: schedule._id, createdByCode: uniqueCode },
    { $set: { status: SCHEDULE_STATUS.CANCELLED, reminderClosedAt: new Date() } },
    { new: true }
  ).lean();

  const involvedCodes = listInvolvedCodes(cancelled);
  dismissScheduleBanner(involvedCodes, String(cancelled._id));
  await announceScheduleProgress({
    schedule: cancelled,
    actorUniqueCode: uniqueCode,
    actionText: 'cancelled the schedule.',
  });
  broadcastScheduleChange(involvedCodes, String(cancelled._id));
  return presentForCreator(cancelled, uniqueCode);
};

module.exports = { updateSchedule, cancelSchedule };