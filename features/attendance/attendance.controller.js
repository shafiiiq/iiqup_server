const { sendSuccess, sendError } = require('#shared/response/response.sender');
const attendanceService = require('./attendance.service');
const { buildDailyReport } = require('./attendance.daily.report');
const { getQatarToday } = require('./attendance.time');

const createAttendance = async (req, res) => {
  try {
    const savedAttendance = await attendanceService.addAttendance(req.body);

    if (!savedAttendance) {
      return sendSuccess(res, {
        success: true,
        message: 'Attendance record already exists',
        duplicate: true,
      });
    }

    sendSuccess(res, {
      success: true,
      message: 'Attendance record created successfully',
      data: savedAttendance,
    });
  } catch (error) {
    sendError(res, { success: false, message: error.message });
  }
};

const getLiveAttendance = async (req, res) => {
  try {
    const attendances = await attendanceService.getLiveMecAttendance(null, req.query);

    sendSuccess(res, {
      success: true,
      data: attendances,
      count: attendances.length,
    });
  } catch (error) {
    sendError(res, { success: false, message: error.message });
  }
};

const getTodayAttendance = async (req, res) => {
  try {
    const attendances = await attendanceService.getTodayAttendance();

    sendSuccess(res, {
      success: true,
      data: attendances,
      count: attendances.length,
    });
  } catch (error) {
    sendError(res, { success: false, message: error.message });
  }
};

const getAttendanceStats = async (req, res) => {
  try {
    const stats = await attendanceService.getAttendanceStats(req.query);

    sendSuccess(res, {
      success: true,
      data: stats,
      count: stats.length,
    });
  } catch (error) {
    sendError(res, { success: false, message: error.message });
  }
};

const getDailyReport = async (req, res) => {
  try {
    const targetDate = req.query.date || getQatarToday();
    const attendances = await attendanceService.getLiveMecAttendance(null, { date: targetDate });
    const report = buildDailyReport(attendances);

    sendSuccess(res, {
      success: true,
      date: targetDate,
      data: report,
      count: report.length,
    });
  } catch (error) {
    sendError(res, { success: false, message: error.message });
  }
};

const getEmployeeMonthlyAttendance = async (req, res) => {
  try {
    const { pin, month, year } = req.query;

    if (!pin || !month || !year) {
      return sendError(res, {
        success: false,
        message: 'PIN, month, and year are required',
      });
    }

    const monthYear = `${year}-${month.toString().padStart(2, '0')}`;
    const attendances = await attendanceService.getLiveMecAttendance(null, {
      pin,
      month: monthYear,
    });

    sendSuccess(res, {
      success: true,
      data: attendances,
      count: attendances.length,
      employee: attendances.length > 0 ? attendances[0].empName : 'Unknown',
      month: monthYear,
    });
  } catch (error) {
    sendError(res, { success: false, message: error.message });
  }
};

module.exports = {
  createAttendance,
  getLiveAttendance,
  getTodayAttendance,
  getAttendanceStats,
  getDailyReport,
  getEmployeeMonthlyAttendance,
};