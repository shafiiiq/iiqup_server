const logger = require('#shared/logger/logger');
const Schedule = require('./schedule.model');
const {
  SCHEDULE_KINDS,
  MEETING_TYPES,
  SCHEDULE_ACTIVE_STATUS_FILTER,
  SCHEDULE_BANNER_TYPES,
  SCHEDULE_REMINDER_REPEAT_INTERVAL_MS,
} = require('./schedule.constant');
const { toQatarDateKey, toScheduleInstantMs, formatTimeLabel } = require('./schedule.date.utils');
const { listInvolvedCodes } = require('./schedule.involved');
const { sendScheduleBanner, dismissScheduleBanner } = require('./schedule.banner.dispatcher');
const { buildBannerDetails } = require('./schedule.banner.details');
const { startScheduleActivities, updateScheduleActivities } = require('./schedule.activity.service');

const isReminderDue = (schedule, nowMs) => {
  if (!schedule.lastReminderAt) return true;
  const lastReminderMs = new Date(schedule.lastReminderAt).getTime();
  const scheduledMs = toScheduleInstantMs(schedule.date, schedule.time);
  if (nowMs >= scheduledMs && lastReminderMs < scheduledMs) return true;
  return nowMs - lastReminderMs >= SCHEDULE_REMINDER_REPEAT_INTERVAL_MS;
};

const listReminderRecipientCodes = (schedule) => {
  const involvedCodes = listInvolvedCodes(schedule);
  if (schedule.kind !== SCHEDULE_KINDS.MEETING) return involvedCodes;
  const acknowledgedCodes = new Set((schedule.acknowledgedBy || []).map((stamp) => stamp.uniqueCode));
  return involvedCodes.filter((code) => !acknowledgedCodes.has(code));
};

const buildReminderContent = (schedule) => {
  const timeLabel = formatTimeLabel(schedule.time);
  if (schedule.kind === SCHEDULE_KINDS.MEETING) {
    const clientLine =
      schedule.meetingType === MEETING_TYPES.EXTERNAL && schedule.client ? ` with ${schedule.client.company}` : '';
    return {
      bannerType: SCHEDULE_BANNER_TYPES.MEETING_REMINDER,
      title: `Meeting today: ${schedule.title}`,
      body: `At ${timeLabel}${clientLine}`,
    };
  }
  return {
    bannerType: SCHEDULE_BANNER_TYPES.WORK_REMINDER,
    title: `Work today: ${schedule.title}`,
    body: `Scheduled at ${timeLabel}${schedule.remarks ? ` - ${schedule.remarks}` : ''}`,
  };
};

const sendReminder = async (schedule, nowMs) => {
  const recipientCodes = listReminderRecipientCodes(schedule);
  if (recipientCodes.length === 0) {
    logger.info(`[schedule.reminder] schedule ${schedule._id} has no recipients`);
    return;
  }

  const details = buildBannerDetails(schedule);
  const activityCodes = await startScheduleActivities({ schedule, recipientCodes, details });
  await updateScheduleActivities({ schedule, uniqueCodes: recipientCodes, details });
  logger.info(
    `[schedule.reminder] schedule ${schedule._id} recipients=${recipientCodes.join(',')} liveActivityCodes=${activityCodes.join(',')}`
  );
  if (!isReminderDue(schedule, nowMs)) {
    logger.info(`[schedule.reminder] schedule ${schedule._id} reminder not due`);
    return;
  }

  const claimed = await Schedule.findOneAndUpdate(
    {
      _id: schedule._id,
      status: SCHEDULE_ACTIVE_STATUS_FILTER,
      lastReminderAt: schedule.lastReminderAt ?? null,
    },
    { $set: { lastReminderAt: new Date(nowMs) } }
  ).lean();
  if (!claimed) {
    logger.info(`[schedule.reminder] schedule ${schedule._id} reminder already claimed`);
    return;
  }

  const content = buildReminderContent(schedule);
  const bannerResults = await Promise.allSettled(
    recipientCodes.map((uniqueCode) =>
      sendScheduleBanner({
        uniqueCode,
        scheduleId: String(schedule._id),
        threadNotificationId: schedule.notificationId,
        details,
        ...content,
      })
    )
  );
  bannerResults.forEach((bannerResult, index) => {
    if (bannerResult.status === 'rejected') {
      logger.error(
        `[schedule.reminder] banner for ${recipientCodes[index]} schedule ${schedule._id} threw: ${bannerResult.reason?.stack || bannerResult.reason}`
      );
    }
  });
  logger.info(`[schedule.reminder] schedule ${schedule._id} banners sent to ${recipientCodes.join(',')}`);
};

const closeExpiredReminders = async (todayKey) => {
  const expiredSchedules = await Schedule.find({
    date: { $lt: todayKey },
    lastReminderAt: { $ne: null },
    reminderClosedAt: null,
  }).lean();
  await Promise.all(
    expiredSchedules.map(async (schedule) => {
      dismissScheduleBanner(listInvolvedCodes(schedule), String(schedule._id));
      await Schedule.updateOne({ _id: schedule._id }, { $set: { reminderClosedAt: new Date() } });
    })
  );
};

const sendDueScheduleReminders = async () => {
  const nowMs = Date.now();
  const todayKey = toQatarDateKey(new Date(nowMs));
  const todaySchedules = await Schedule.find({
    date: todayKey,
    status: SCHEDULE_ACTIVE_STATUS_FILTER,
    reminderClosedAt: null,
  }).lean();
  if (todaySchedules.length > 0) {
    logger.info(`[schedule.reminder] sweep ${todayKey} found ${todaySchedules.length} schedules`);
  }
  const sweepResults = await Promise.allSettled(todaySchedules.map((schedule) => sendReminder(schedule, nowMs)));
  sweepResults.forEach((sweepResult, index) => {
    if (sweepResult.status === 'rejected') {
      logger.error(
        `[schedule.reminder] schedule ${todaySchedules[index]._id} failed: ${sweepResult.reason?.stack || sweepResult.reason}`
      );
    }
  });
  await closeExpiredReminders(todayKey);
};

module.exports = { sendDueScheduleReminders };