const { CALENDAR_UTC_OFFSET_HOURS } = require('#features/notification/notification.constant');

const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

const toQatarDateKey = (date) =>
  new Date(date.getTime() + CALENDAR_UTC_OFFSET_HOURS * MILLISECONDS_PER_HOUR).toISOString().slice(0, 10);

const toScheduleInstantMs = (dateKey, timeValue) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  const [hours, minutes] = timeValue.split(':').map(Number);
  return Date.UTC(year, month - 1, day, hours - CALENDAR_UTC_OFFSET_HOURS, minutes);
};

const formatTimeLabel = (timeValue) => {
  const [hours, minutes] = timeValue.split(':').map(Number);
  const meridiem = hours >= 12 ? 'PM' : 'AM';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${meridiem}`;
};

module.exports = { toQatarDateKey, toScheduleInstantMs, formatTimeLabel };