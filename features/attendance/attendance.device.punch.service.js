const logger = require('#shared/logger/logger');
const attendanceService = require('./attendance.service');
const { resolveEmployeeName } = require('./attendance.employee.name');
const { convertToQatarTime } = require('./attendance.time');

const saveDevicePunch = async ({ id, pin, punch_time, state, work_code, location }) => {
  try {
    const parsedPin = parseInt(pin, 10);
    const employeeName = await resolveEmployeeName(parsedPin);

    if (!employeeName) {
      logger.info(`[Attendance] No employee found for PIN: ${parsedPin}`);
      return;
    }

    await attendanceService.addAttendance({
      id,
      pin: parsedPin,
      emp_name: employeeName,
      punch_time: convertToQatarTime(punch_time),
      state,
      work_code,
      location,
      photo: 'auth_files/photo/7.jpg?_=1757838507',
    });
  } catch (error) {
    logger.error('[Attendance] Error saving attendance:', error);
  }
};

module.exports = { saveDevicePunch };