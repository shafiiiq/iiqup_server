const { notifySafely } = require('#features/notification/notification.dispatcher');
const Attendance = require('./attendance.model');
const {
  buildAttendanceNotificationTitle,
  buildAttendanceNotificationBody,
} = require('./attendance.notification.content');

const sendAttendancePunchNotification = (attendance) =>
  notifySafely({
    recipients: [
      process.env.WORKSHOP_MANAGER,
      process.env.MAINTENANCE_HEAD,
      process.env.SUPER_ADMIN,
    ],
    title: buildAttendanceNotificationTitle(attendance),
    body: buildAttendanceNotificationBody(attendance),
    priority: 'high',
    categoryKey: Attendance.modelName,
  });

module.exports = { sendAttendancePunchNotification };