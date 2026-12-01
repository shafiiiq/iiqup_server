const Schedule = require('./schedule.model');
const { AppError } = require('#shared/errors/error.http');
const HTTP = require('#shared/response/response.status');
const {
  resolveActorByUniqueCode,
  searchActorsByName,
} = require('#features/notification/notification.actor.resolver');
const { SCHEDULE_ASSIGNEE_SEARCH_LIMIT, SCHEDULE_STATUS, SCHEDULE_KINDS } = require('./schedule.constant');
const { assertValidScheduleDate, normalizeScheduleInput } = require('./schedule.input');
const { buildVisibleScheduleFilter } = require('./schedule.visibility.filter');
const { resolveParticipants } = require('./schedule.participant.resolver');
const { presentSchedules } = require('./schedule.presentation.service');
const { announceScheduleCreated } = require('./schedule.notification.service');
const { broadcastScheduleChange } = require('./schedule.realtime');
const { listInvolvedCodes } = require('./schedule.involved');

const listSchedules = async ({ uniqueCode, date }) => {
  assertValidScheduleDate(date);
  const schedules = await Schedule.find({
    date,
    status: { $ne: SCHEDULE_STATUS.CANCELLED },
    ...buildVisibleScheduleFilter(uniqueCode),
  })
    .sort({ time: 1, _id: 1 })
    .lean();
  return presentSchedules(schedules, uniqueCode);
};

const countSchedulesByDate = async ({ uniqueCode, from, to }) => {
  assertValidScheduleDate(from);
  assertValidScheduleDate(to);
  const groups = await Schedule.aggregate([
    {
      $match: {
        date: { $gte: from, $lte: to },
        status: { $ne: SCHEDULE_STATUS.CANCELLED },
        ...buildVisibleScheduleFilter(uniqueCode),
      },
    },
    { $group: { _id: '$date', count: { $sum: 1 } } },
  ]);
  return groups.map((group) => ({ date: group._id, count: group.count }));
};

const createSchedule = async ({ uniqueCode, ...rawInput }) => {
  const input = normalizeScheduleInput(rawInput);
  const creator = await resolveActorByUniqueCode(uniqueCode);
  if (!creator) throw new AppError('Creator not found', HTTP.FORBIDDEN);

  const participants = await resolveParticipants({
    participantCodes: input.participantCodes,
    creatorCode: uniqueCode,
    kind: input.kind,
  });

  const created = await Schedule.create({
    kind: input.kind,
    title: input.title,
    remarks: input.remarks,
    date: input.date,
    time: input.time,
    participants,
    participantCodes: participants.map((participant) => participant.uniqueCode),
    meetingType: input.meetingType,
    client: input.client,
    status:
      input.kind === SCHEDULE_KINDS.MEETING ? SCHEDULE_STATUS.AWAITING_CONFIRMATION : SCHEDULE_STATUS.SCHEDULED,
    createdByCode: uniqueCode,
    createdByName: creator.name,
    createdByDesignation: creator.designation,
  });

  const notificationId = await announceScheduleCreated({ schedule: created.toObject(), creator });
  const stored = notificationId
    ? await Schedule.findByIdAndUpdate(created._id, { $set: { notificationId } }, { new: true }).lean()
    : created.toObject();

  broadcastScheduleChange(listInvolvedCodes(stored), String(stored._id));
  const [presented] = await presentSchedules([stored], uniqueCode);
  return presented;
};

const listMeetingTasks = async ({ uniqueCode, since }) => {
  const sinceDate = new Date(since);
  if (Number.isNaN(sinceDate.getTime())) throw new AppError('Invalid since date', HTTP.BAD_REQUEST);
  const schedules = await Schedule.find({
    kind: SCHEDULE_KINDS.MEETING,
    $and: [
      buildVisibleScheduleFilter(uniqueCode),
      {
        $or: [
          { status: SCHEDULE_STATUS.AWAITING_CONFIRMATION },
          { status: SCHEDULE_STATUS.SCHEDULED, updatedAt: { $gte: sinceDate } },
        ],
      },
    ],
  })
    .sort({ updatedAt: -1, _id: -1 })
    .lean();
  return presentSchedules(schedules, uniqueCode);
};

const searchAssignees = async ({ term }) => {
  const trimmedTerm = String(term || '').trim();
  if (!trimmedTerm) return [];
  const actors = await searchActorsByName({
    term: trimmedTerm,
    excludeUniqueCode: '',
    limit: SCHEDULE_ASSIGNEE_SEARCH_LIMIT,
  });
  return actors.map(({ uniqueCode, name, designation, profilePicPath }) => ({
    uniqueCode,
    name,
    designation,
    profilePicPath: profilePicPath || null,
  }));
};

module.exports = { listSchedules, countSchedulesByDate, listMeetingTasks, createSchedule, searchAssignees };