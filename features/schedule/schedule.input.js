const { AppError } = require('#shared/errors/error.http');
const HTTP = require('#shared/response/response.status');
const {
  SCHEDULE_DATE_PATTERN,
  SCHEDULE_TIME_PATTERN,
  MAX_SCHEDULE_TITLE_LENGTH,
  MAX_SCHEDULE_REMARKS_LENGTH,
  MAX_SCHEDULE_PARTICIPANTS,
  MAX_CLIENT_FIELD_LENGTH,
  MAX_CLIENT_NAMES,
  SCHEDULE_KINDS,
  MEETING_TYPES,
} = require('./schedule.constant');

const assertValidScheduleDate = (date) => {
  if (!SCHEDULE_DATE_PATTERN.test(String(date || ''))) throw new AppError('Invalid date', HTTP.BAD_REQUEST);
};

const normalizeKind = (kind) => {
  if (kind === undefined || kind === null || kind === '') return SCHEDULE_KINDS.WORK;
  if (!Object.values(SCHEDULE_KINDS).includes(kind)) throw new AppError('Invalid schedule type', HTTP.BAD_REQUEST);
  return kind;
};

const normalizeParticipantCodes = (value) => {
  const codes = [
    ...new Set(
      (Array.isArray(value) ? value : [])
        .filter((code) => typeof code === 'string' && code.trim())
        .map((code) => code.trim())
    ),
  ];
  if (codes.length > MAX_SCHEDULE_PARTICIPANTS) throw new AppError('Too many people selected', HTTP.BAD_REQUEST);
  return codes;
};

const normalizeClientNames = (value) =>
  (Array.isArray(value) ? value : String(value || '').split(','))
    .map((name) => String(name).trim())
    .filter(Boolean);

const normalizeClient = (client) => {
  const company = String(client?.company || '').trim();
  const designation = String(client?.designation || '').trim();
  const names = normalizeClientNames(client?.names);
  if (!company || !designation || names.length === 0) {
    throw new AppError('Client company, names and designation are required', HTTP.BAD_REQUEST);
  }
  const isTooLong =
    company.length > MAX_CLIENT_FIELD_LENGTH ||
    designation.length > MAX_CLIENT_FIELD_LENGTH ||
    names.length > MAX_CLIENT_NAMES ||
    names.some((name) => name.length > MAX_CLIENT_FIELD_LENGTH);
  if (isTooLong) throw new AppError('Client details are too long', HTTP.BAD_REQUEST);
  return { company, names, designation };
};

const normalizeMeetingDetails = ({ meetingType, client }) => {
  if (!Object.values(MEETING_TYPES).includes(meetingType)) {
    throw new AppError('Invalid meeting type', HTTP.BAD_REQUEST);
  }
  return { meetingType, client: meetingType === MEETING_TYPES.EXTERNAL ? normalizeClient(client) : null };
};

const normalizeScheduleInput = ({ kind, title, remarks, date, time, participantCodes, meetingType, client }) => {
  const trimmedTitle = String(title || '').trim();
  const trimmedRemarks = String(remarks || '').trim();

  assertValidScheduleDate(date);
  if (!trimmedTitle || trimmedTitle.length > MAX_SCHEDULE_TITLE_LENGTH) {
    throw new AppError('Invalid subject', HTTP.BAD_REQUEST);
  }
  if (trimmedRemarks.length > MAX_SCHEDULE_REMARKS_LENGTH) throw new AppError('Remarks are too long', HTTP.BAD_REQUEST);
  if (!SCHEDULE_TIME_PATTERN.test(String(time || ''))) throw new AppError('Invalid time', HTTP.BAD_REQUEST);

  const resolvedKind = normalizeKind(kind);
  const meetingDetails =
    resolvedKind === SCHEDULE_KINDS.MEETING
      ? normalizeMeetingDetails({ meetingType, client })
      : { meetingType: null, client: null };

  return {
    kind: resolvedKind,
    title: trimmedTitle,
    remarks: trimmedRemarks,
    date,
    time,
    participantCodes: normalizeParticipantCodes(participantCodes),
    ...meetingDetails,
  };
};

module.exports = { assertValidScheduleDate, normalizeScheduleInput };