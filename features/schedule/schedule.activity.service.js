const logger = require('#shared/logger/logger');
const { dispatchLiveActivityPush } = require('#core/notification/push/push.live.activity');
const { buildSyncPayload } = require('#core/notification/sync/sync.payload');
const Schedule = require('./schedule.model');
const ScheduleActivityToken = require('./schedule.activity.token.model');
const {
  SCHEDULE_KINDS,
  LIVE_ACTIVITY_ATTRIBUTES_TYPE,
  LIVE_ACTIVITY_INVALID_TOKEN_REASONS,
} = require('./schedule.constant');

const MILLISECONDS_PER_SECOND = 1000;
const ENDED_STATUS_LABEL = 'Done';

const buildActionSpec = (schedule) =>
  schedule.kind === SCHEDULE_KINDS.MEETING
    ? { primaryActionKey: 'acknowledge', primaryActionTitle: 'Got it', secondaryActionTitle: 'Update Schedule' }
    : { primaryActionKey: 'complete', primaryActionTitle: 'Work Completed', secondaryActionTitle: 'Update Follow-up' };

const buildStartRequest = (schedule, details, uniqueCode) => {
  const syncPayload = buildSyncPayload(uniqueCode);
  return {
    event: 'start',
    attributesType: LIVE_ACTIVITY_ATTRIBUTES_TYPE,
    attributes: {
      scheduleId: String(schedule._id),
      threadNotificationId: schedule.notificationId ? String(schedule.notificationId) : '',
      kindLabel: details.kindLabel,
      title: schedule.title,
      timeLabel: details.timeLabel,
      remarks: details.remarks,
      meetingLine: details.meetingLine,
      participantsLine: details.participantsLine,
      createdByLine: details.createdByLine,
      dayStartSeconds: details.dayStartMs / MILLISECONDS_PER_SECOND,
      targetSeconds: details.targetMs / MILLISECONDS_PER_SECOND,
      accentHex: details.accentColor,
      syncUrl: syncPayload.syncUrl || '',
      syncToken: syncPayload.syncToken || '',
      ...buildActionSpec(schedule),
    },
    contentState: { statusLabel: details.statusLabel },
    alert: { title: `${details.kindLabel} today`, body: schedule.title, sound: 'default' },
  };
};

const logRejectedStarts = (tokens, results) => {
  results.forEach((result, index) => {
    const reason = result.status === 'rejected' ? result.reason : !result.value.success && result.value.reason;
    if (reason) logger.warn(`[schedule.activity] start for ${tokens[index].uniqueCode} failed: ${reason}`);
  });
};

const discardInvalidTokens = async (tokens, results) => {
  const invalidTokenIds = tokens
    .filter((_, index) => {
      const result = results[index];
      return result.status === 'fulfilled' && LIVE_ACTIVITY_INVALID_TOKEN_REASONS.includes(result.value.reason);
    })
    .map((entry) => entry._id);
  if (invalidTokenIds.length > 0) await ScheduleActivityToken.deleteMany({ _id: { $in: invalidTokenIds } });
};

const startScheduleActivities = async ({ schedule, recipientCodes, details }) => {
  const startedBefore = (schedule.liveActivityStartedCodes || []).filter((code) => recipientCodes.includes(code));
  const pendingCodes = recipientCodes.filter((code) => !startedBefore.includes(code));
  if (pendingCodes.length === 0) return startedBefore;

  const startTokens = await ScheduleActivityToken.find({ uniqueCode: { $in: pendingCodes }, scheduleId: null }).lean();
  if (startTokens.length === 0) return startedBefore;

  const results = await Promise.allSettled(
    startTokens.map((entry) =>
      dispatchLiveActivityPush({
        deviceToken: entry.token,
        ...buildStartRequest(schedule, details, entry.uniqueCode),
      })
    )
  );
  logRejectedStarts(startTokens, results);
  await discardInvalidTokens(startTokens, results);

  const newlyStartedCodes = [
    ...new Set(
      startTokens
        .filter((_, index) => results[index].status === 'fulfilled' && results[index].value.success)
        .map((entry) => entry.uniqueCode)
    ),
  ];
  if (newlyStartedCodes.length > 0) {
    await Schedule.updateOne(
      { _id: schedule._id },
      { $addToSet: { liveActivityStartedCodes: { $each: newlyStartedCodes } } }
    );
  }
  return [...startedBefore, ...newlyStartedCodes];
};

const endScheduleActivities = async (uniqueCodes, scheduleId) => {
  const activityTokens = await ScheduleActivityToken.find({
    uniqueCode: { $in: uniqueCodes },
    scheduleId: String(scheduleId),
  }).lean();
  if (activityTokens.length === 0) return;

  const dismissalDate = Math.floor(Date.now() / MILLISECONDS_PER_SECOND);
  const results = await Promise.allSettled(
    activityTokens.map((entry) =>
      dispatchLiveActivityPush({
        deviceToken: entry.token,
        event: 'end',
        contentState: { statusLabel: ENDED_STATUS_LABEL },
        dismissalDate,
      })
    )
  );
  results.forEach((result) => {
    if (result.status === 'rejected') logger.error(`[schedule.activity] end failed: ${result.reason}`);
  });
  await ScheduleActivityToken.deleteMany({ _id: { $in: activityTokens.map((entry) => entry._id) } });
};

module.exports = { startScheduleActivities, endScheduleActivities };