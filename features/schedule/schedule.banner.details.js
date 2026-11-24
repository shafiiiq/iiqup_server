const {
  SCHEDULE_KINDS,
  MEETING_TYPES,
  SCHEDULE_STATUS,
  SCHEDULE_BANNER_ACCENT_HEX,
} = require('./schedule.constant');
const { formatTimeLabel, toScheduleInstantMs } = require('./schedule.date.utils');

const DAY_START_TIME = '00:00';

const resolveStatusLabel = (schedule) => {
  if (schedule.status === SCHEDULE_STATUS.COMPLETED) return 'Completed';
  if (schedule.status === SCHEDULE_STATUS.AWAITING_CONFIRMATION) return 'Awaiting Confirmation';
  return schedule.kind === SCHEDULE_KINDS.MEETING ? 'Confirmed' : 'Open';
};

const buildMeetingLine = (schedule) => {
  if (schedule.kind !== SCHEDULE_KINDS.MEETING) return '';
  if (schedule.meetingType === MEETING_TYPES.EXTERNAL && schedule.client) {
    return [schedule.client.company, (schedule.client.names || []).join(', '), schedule.client.designation]
      .filter(Boolean)
      .join(' · ');
  }
  return 'Internal meeting';
};

const buildParticipantsLine = (schedule) => {
  const names = (schedule.participants || []).map((participant) => participant.name).filter(Boolean);
  if (names.length === 0 && schedule.assigneeName) names.push(schedule.assigneeName);
  if (names.length === 0) return '';
  return `${schedule.kind === SCHEDULE_KINDS.MEETING ? 'With' : 'Assigned to'}: ${names.join(', ')}`;
};

const buildBannerDetails = (schedule) => ({
  kindLabel: schedule.kind === SCHEDULE_KINDS.MEETING ? 'Meeting' : 'Work',
  statusLabel: resolveStatusLabel(schedule),
  timeLabel: formatTimeLabel(schedule.time),
  remarks: schedule.remarks || '',
  meetingLine: buildMeetingLine(schedule),
  participantsLine: buildParticipantsLine(schedule),
  createdByLine: schedule.createdByName ? `Created by ${schedule.createdByName}` : '',
  dayStartMs: toScheduleInstantMs(schedule.date, DAY_START_TIME),
  targetMs: toScheduleInstantMs(schedule.date, schedule.time),
  accentColor: SCHEDULE_BANNER_ACCENT_HEX,
});

module.exports = { buildBannerDetails };