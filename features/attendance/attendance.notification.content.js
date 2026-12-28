const moment = require('moment');

const buildAttendanceNotificationTitle = ({ empName, punchType }) =>
  `${empName} punched ${punchType}`;

const buildAttendanceNotificationBody = ({ empName, punchType, timeOnly, dateOnly }) => {
  const punchTimeLabel = moment(timeOnly, 'HH:mm:ss').format('h:mm A');
  const punchDateLabel = moment(dateOnly, 'YYYY-MM-DD').format('D MMMM YYYY');

  return `${empName} punched ${punchType} at ${punchTimeLabel} on ${punchDateLabel}`;
};

module.exports = {
  buildAttendanceNotificationTitle,
  buildAttendanceNotificationBody,
};