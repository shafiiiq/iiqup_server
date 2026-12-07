const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const formatMaintenanceDateForDisplay = (value) => {
  const match = ISO_DATE_PATTERN.exec(String(value ?? '').trim());
  if (!match) return value;
  const [, year, month, day] = match;
  return `${day}-${month}-${year}`;
};

module.exports = { formatMaintenanceDateForDisplay };