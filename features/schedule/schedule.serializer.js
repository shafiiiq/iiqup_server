const { SCHEDULE_KINDS, SCHEDULE_STATUS } = require('./schedule.constant');
const { listInvolvedCodes } = require('./schedule.involved');

const hasStamp = (stamps, uniqueCode) => (stamps || []).some((stamp) => stamp.uniqueCode === uniqueCode);

const buildParticipants = (schedule, actorByCode) => {
  if ((schedule.participants || []).length > 0) {
    return schedule.participants.map((participant) => {
      const actor = actorByCode.get(participant.uniqueCode);
      return {
        uniqueCode: participant.uniqueCode,
        name: actor?.name || participant.name,
        profilePicPath: actor?.profilePicPath || null,
        hasConfirmed: hasStamp(schedule.confirmedBy, participant.uniqueCode),
      };
    });
  }
  if (schedule.assigneeName) {
    const actor = schedule.assigneeCode ? actorByCode.get(schedule.assigneeCode) : null;
    return [
      {
        uniqueCode: schedule.assigneeCode || null,
        name: actor?.name || schedule.assigneeName,
        profilePicPath: actor?.profilePicPath || null,
        hasConfirmed: false,
      },
    ];
  }
  return [];
};

const buildCreator = (schedule, actorByCode) => {
  const actor = actorByCode.get(schedule.createdByCode);
  return {
    uniqueCode: schedule.createdByCode,
    name: actor?.name || schedule.createdByName || '',
    designation: actor?.designation || schedule.createdByDesignation || '',
    profilePicPath: actor?.profilePicPath || null,
  };
};

const serializeSchedule = (schedule, actorByCode, viewerCode) => {
  const kind = schedule.kind || SCHEDULE_KINDS.WORK;
  const status = schedule.status || SCHEDULE_STATUS.SCHEDULED;
  const isParticipant = (schedule.participantCodes || []).includes(viewerCode);
  const isModifiable = status === SCHEDULE_STATUS.SCHEDULED || status === SCHEDULE_STATUS.AWAITING_CONFIRMATION;

  return {
    id: String(schedule._id),
    kind,
    title: schedule.title,
    remarks: schedule.remarks || '',
    date: schedule.date,
    time: schedule.time,
    status,
    meetingType: schedule.meetingType || null,
    client: schedule.client || null,
    participants: buildParticipants(schedule, actorByCode),
    createdBy: buildCreator(schedule, actorByCode),
    notificationId: schedule.notificationId ? String(schedule.notificationId) : null,
    canConfirm:
      kind === SCHEDULE_KINDS.MEETING &&
      status === SCHEDULE_STATUS.AWAITING_CONFIRMATION &&
      isParticipant &&
      !hasStamp(schedule.confirmedBy, viewerCode),
    canComplete:
      kind === SCHEDULE_KINDS.WORK &&
      status === SCHEDULE_STATUS.SCHEDULED &&
      listInvolvedCodes(schedule).includes(viewerCode),
    canManage: schedule.createdByCode === viewerCode && isModifiable,
  };
};

module.exports = { serializeSchedule };