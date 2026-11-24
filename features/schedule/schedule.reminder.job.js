const logger = require('#shared/logger/logger');
const { SCHEDULE_REMINDER_SWEEP_INTERVAL_MS } = require('./schedule.constant');
const { sendDueScheduleReminders } = require('./schedule.reminder.service');

let sweepTimer = null;
let isSweepRunning = false;

const runSweep = async () => {
  if (isSweepRunning) return;
  isSweepRunning = true;
  try {
    await sendDueScheduleReminders();
  } catch (error) {
    logger.error(`[schedule.reminder.job] sweep failed: ${error.stack || error.message}`);
  } finally {
    isSweepRunning = false;
  }
};

const startScheduleReminderJob = () => {
  if (sweepTimer) return;
  sweepTimer = setInterval(runSweep, SCHEDULE_REMINDER_SWEEP_INTERVAL_MS);
};

module.exports = { startScheduleReminderJob };