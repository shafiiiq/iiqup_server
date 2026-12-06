const logger = require('#shared/logger/logger');
const { buildApnsHeaders, dispatchMessageToUser } = require('#core/notification/push/push.fcm');
const { resolveReminderTargetCodes } = require('./notification.signature.reminder.targets');
const { countPendingSignatures } = require('./notification.signature.reminder.pending');

const REMINDER_TITLE = 'Pending signatures';

const buildReminderMessage = (uniqueCode, pendingCount) => {
  const body = `You have ${pendingCount} pending documents to sign. Please sign the document.`;
  return {
    notification: { title: REMINDER_TITLE, body },
    data: { kind: 'signature_reminder' },
    android: { priority: 'high', notification: { channelId: 'urgent', sound: 'default' } },
    apns: {
      headers: buildApnsHeaders(`signature_reminder_${uniqueCode}`),
      payload: { aps: { alert: { title: REMINDER_TITLE, body }, sound: 'default' } },
    },
  };
};

const remindUser = async (uniqueCode) => {
  try {
    const pendingCount = await countPendingSignatures(uniqueCode);
    if (pendingCount === 0) return;
    await dispatchMessageToUser(uniqueCode, buildReminderMessage(uniqueCode, pendingCount));
    logger.info(`[notification.signature.reminder] sent for ${uniqueCode} with ${pendingCount} pending signatures`);
  } catch (error) {
    logger.error(`[notification.signature.reminder] failed for ${uniqueCode}: ${error.message}`);
  }
};

const sendSignatureReminders = async () => {
  await Promise.all(resolveReminderTargetCodes().map(remindUser));
};

module.exports = { sendSignatureReminders };