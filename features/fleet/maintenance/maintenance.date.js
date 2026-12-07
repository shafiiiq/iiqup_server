const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_FIRST_DATE_PATTERN = /^(\d{2})-(\d{2})-(\d{4})$/;

const isRealCalendarDate = (year, month, day) => {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};

const normalizeMaintenanceDate = (value) => {
  const text = String(value ?? '').trim();
  if (ISO_DATE_PATTERN.test(text)) {
    const [year, month, day] = text.split('-').map(Number);
    return isRealCalendarDate(year, month, day) ? text : null;
  }
  const dayFirstMatch = DAY_FIRST_DATE_PATTERN.exec(text);
  if (!dayFirstMatch) return null;
  const [, day, month, year] = dayFirstMatch;
  if (!isRealCalendarDate(Number(year), Number(month), Number(day))) return null;
  return `${year}-${month}-${day}`;
};

module.exports = { normalizeMaintenanceDate };