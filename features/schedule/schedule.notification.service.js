const logger = require('#shared/logger/logger');
const { notifySafely } = require('#features/notification/notification.dispatcher');
const { postSystemReply } = require('#features/notification/notification.system.reply.service');
const { resolveActorByUniqueCode } = require('#features/notification/notification.actor.resolver');
const { SCHEDULE_KINDS, MEETING_TYPES, SCHEDULE_BANNER_TYPES } = require('./schedule.constant');
const { formatTimeLabel } = require('./schedule.date.utils');
const { listInvolvedCodes } = require('./schedule.involved');
const { sendScheduleBanner } = require('./schedule.banner.dispatcher');
const { buildBannerDetails } = require('./schedule.banner.details');

const buildScheduleSummary = (schedule) => {
  const clientLine =
    schedule.meetingType === MEETING_TYPES.EXTERNAL && schedule.client ? `\nWith ${schedule.client.company}` : '';
  return `${schedule.title}\n${schedule.date} at ${formatTimeLabel(schedule.time)}${clientLine}`;
};

const sendConfirmationBanners = ({ schedule, threadNotificationId, creator }) =>
  Promise.allSettled(
    schedule.participantCodes.map((uniqueCode) =>
      sendScheduleBanner({
        uniqueCode,
        bannerType: SCHEDULE_BANNER_TYPES.MEETING_CONFIRMATION,
        scheduleId: String(schedule._id),
        threadNotificationId,
        title: `Confirm meeting: ${schedule.title}`,
        body: `${creator.name} scheduled a meeting on ${schedule.date} at ${formatTimeLabel(schedule.time)}`,
        details: buildBannerDetails(schedule),
      })
    )
  );

const announceScheduleCreated = async ({ schedule, creator }) => {
  const isMeeting = schedule.kind === SCHEDULE_KINDS.MEETING;
  const notification = await notifySafely({
    actorUniqueCode: creator.uniqueCode,
    recipients: schedule.participantCodes,
    title: isMeeting ? `${creator.name} requested a meeting` : `${creator.name} assigned you a work`,
    body: buildScheduleSummary(schedule),
    isSilent: isMeeting,
  });
  if (!notification) return null;
  if (isMeeting) await sendConfirmationBanners({ schedule, threadNotificationId: notification._id, creator });
  return notification._id;
};

const announceScheduleProgress = async ({ schedule, actorUniqueCode, actionText }) => {
  if (!schedule.notificationId) return null;
  try {
    const actor = await resolveActorByUniqueCode(actorUniqueCode);
    const text = `${actor?.name || 'Someone'} ${actionText}`;
    return await postSystemReply({
      notificationId: schedule.notificationId,
      actorUniqueCode,
      text,
      notifyCodes: listInvolvedCodes(schedule),
      pushTitle: schedule.title,
      pushBody: text,
    });
  } catch (error) {
    logger.error(`[schedule.notification] announceScheduleProgress failed: ${error.stack || error.message}`);
    return null;
  }
};

module.exports = { announceScheduleCreated, announceScheduleProgress };