const logger = require('#shared/logger/logger');
const { sendSignatureReminders } = require('#features/notification/notification.signature.reminder.service');
const { SIGNATURE_REMINDER_INTERVAL_MS } = require('#features/notification/notification.constant');

let isSending = false;

const runSignatureReminders = async () => {
  if (isSending) return;
  isSending = true;
  try {
    await sendSignatureReminders();
    logger.info('[signature.reminder.worker] run completed');
  } catch (error) {
    logger.error(`[signature.reminder.worker] run failed: ${error.message}`);
  } finally {
    isSending = false;
  }
};

setInterval(runSignatureReminders, SIGNATURE_REMINDER_INTERVAL_MS);