const { AppError } = require('#shared/errors/error.http');
const HTTP = require('#shared/response/response.status');
const { assertValidObjectId } = require('#features/notification/notification.access');
const Schedule = require('./schedule.model');
const {
  SCHEDULE_KINDS,
  SCHEDULE_STATUS,
  SCHEDULE_ACTIVE_STATUS_FILTER,
} = require('./schedule.constant');
const { buildVisibleScheduleFilter } = require('./schedule.visibility.filter');
const { listInvolvedCodes } = require('./schedule.involved');
const { presentSchedules } = require('./schedule.presentation.service');
const { announceScheduleProgress } = require('./schedule.notification.service');
const { dismissScheduleBanner } = require('./schedule.banner.dispatcher');
const { broadcastScheduleChange } = require('./schedule.realtime');

const loadVisibleSchedule = async ({ scheduleId, uniqueCode }) => {
  assertValidObjectId(scheduleId, 'schedule id');
  const schedule = await Schedule.findOne({ _id: scheduleId, ...buildVisibleScheduleFilter(uniqueCode) }).lean();
  if (!schedule) throw new AppError('Schedule not found', HTTP.NOT_FOUND);
  return schedule;
};

const presentForViewer = async (schedule, uniqueCode) => {
  const [presented] = await presentSchedules([schedule], uniqueCode);
  return presented;
};

const confirmMeeting = async ({ scheduleId, uniqueCode }) => {
  const schedule = await loadVisibleSchedule({ scheduleId, uniqueCode });
  if (schedule.kind !== SCHEDULE_KINDS.MEETING) throw new AppError('Only meetings can be confirmed', HTTP.BAD_REQUEST);
  if (!(schedule.participantCodes || []).includes(uniqueCode)) {
    throw new AppError('Only invited people can confirm', HTTP.FORBIDDEN);
  }

  const confirmed = await Schedule.findOneAndUpdate(
    {
      _id: schedule._id,
      status: SCHEDULE_STATUS.AWAITING_CONFIRMATION,
      'confirmedBy.uniqueCode': { $ne: uniqueCode },
    },
    { $push: { confirmedBy: { uniqueCode, at: new Date() } } },
    { new: true }
  ).lean();

  dismissScheduleBanner([uniqueCode], String(schedule._id));
  if (!confirmed) return presentForViewer(schedule, uniqueCode);

  const isEveryoneConfirmed = confirmed.participantCodes.every((code) =>
    confirmed.confirmedBy.some((stamp) => stamp.uniqueCode === code)
  );
  const finalized = isEveryoneConfirmed
    ? await Schedule.findOneAndUpdate(
        { _id: schedule._id, status: SCHEDULE_STATUS.AWAITING_CONFIRMATION },
        { $set: { status: SCHEDULE_STATUS.SCHEDULED } },
        { new: true }
      ).lean()
    : null;
  const latest = finalized || confirmed;

  await announceScheduleProgress({
    schedule: latest,
    actorUniqueCode: uniqueCode,
    actionText: finalized
      ? 'confirmed the meeting. Everyone confirmed, the meeting is scheduled.'
      : 'confirmed the meeting.',
  });
  broadcastScheduleChange(listInvolvedCodes(latest), String(latest._id));
  return presentForViewer(latest, uniqueCode);
};

const completeWork = async ({ scheduleId, uniqueCode }) => {
  const schedule = await loadVisibleSchedule({ scheduleId, uniqueCode });
  if (schedule.kind !== SCHEDULE_KINDS.WORK) throw new AppError('Only work can be completed', HTTP.BAD_REQUEST);

  const completed = await Schedule.findOneAndUpdate(
    { _id: schedule._id, status: SCHEDULE_ACTIVE_STATUS_FILTER },
    {
      $set: {
        status: SCHEDULE_STATUS.COMPLETED,
        completedByCode: uniqueCode,
        completedAt: new Date(),
        reminderClosedAt: new Date(),
      },
    },
    { new: true }
  ).lean();
  if (!completed) return presentForViewer(schedule, uniqueCode);

  const involvedCodes = listInvolvedCodes(completed);
  dismissScheduleBanner(involvedCodes, String(completed._id));
  await announceScheduleProgress({
    schedule: completed,
    actorUniqueCode: uniqueCode,
    actionText: 'marked the work as completed.',
  });
  broadcastScheduleChange(involvedCodes, String(completed._id));
  return presentForViewer(completed, uniqueCode);
};

const acknowledgeMeeting = async ({ scheduleId, uniqueCode }) => {
  const schedule = await loadVisibleSchedule({ scheduleId, uniqueCode });
  if (schedule.kind !== SCHEDULE_KINDS.MEETING) {
    throw new AppError('Only meetings can be acknowledged', HTTP.BAD_REQUEST);
  }
  if (schedule.status !== SCHEDULE_STATUS.SCHEDULED) {
    throw new AppError('Meeting is not confirmed yet', HTTP.BAD_REQUEST);
  }

  const acknowledged = await Schedule.findOneAndUpdate(
    { _id: schedule._id, 'acknowledgedBy.uniqueCode': { $ne: uniqueCode } },
    { $push: { acknowledgedBy: { uniqueCode, at: new Date() } } },
    { new: true }
  ).lean();

  dismissScheduleBanner([uniqueCode], String(schedule._id));
  return presentForViewer(acknowledged || schedule, uniqueCode);
};

module.exports = { confirmMeeting, completeWork, acknowledgeMeeting };