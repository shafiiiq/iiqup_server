const logger = require('#shared/logger/logger');
const Attendance = require('./attendance.model');
const { sendAttendancePunchNotification } = require('./attendance.notification.service');
const { getQatarToday, resolvePunchMoment } = require('./attendance.time');

const recalculatePunchTypes = async (pin, dateOnly) => {
  const punches = await Attendance.find({ pin, dateOnly }).sort({ punchDateTime: 1 });

  for (const [punchIndex, punch] of punches.entries()) {
    const punchType = punchIndex % 2 === 0 ? 'IN' : 'OUT';

    if (punch.punchType !== punchType) {
      await Attendance.findByIdAndUpdate(punch._id, { punchType });
    }
  }
};

const addAttendance = async (attendanceData) => {
  try {
    const existingRecord = await Attendance.findOne({ originalId: attendanceData.id });
    if (existingRecord) return null;

    const punchMoment = resolvePunchMoment(attendanceData.punch_time);
    const dateOnly = punchMoment.format('YYYY-MM-DD');
    const timeOnly = punchMoment.format('HH:mm:ss');

    const savedAttendance = await Attendance.create({
      originalId: attendanceData.id,
      pin: attendanceData.pin,
      empName: attendanceData.emp_name,
      punchTime: timeOnly,
      punchDateTime: punchMoment.toDate(),
      state: attendanceData.state,
      workCode: attendanceData.work_code,
      photo: attendanceData.photo || '',
      location: attendanceData.location,
      dateOnly,
      timeOnly,
      weekNumber: punchMoment.isoWeek(),
      monthYear: punchMoment.format('YYYY-MM'),
      year: punchMoment.year(),
    });

    await recalculatePunchTypes(attendanceData.pin, dateOnly);

    const recalculatedAttendance = await Attendance.findById(savedAttendance._id);

    sendAttendancePunchNotification(recalculatedAttendance)
      .then((notification) => notification && markAsProcessed([recalculatedAttendance._id]))
      .catch((error) => logger.error('[AttendanceService] attendance notification:', error));

    return recalculatedAttendance;
  } catch (error) {
    if (error.code === 11000) return null;
    logger.error('[AttendanceService] addAttendance:', error);
    throw error;
  }
};

const markAsProcessed = async (recordIds) => {
  try {
    return await Attendance.updateMany(
      { _id: { $in: recordIds } },
      { $set: { isProcessed: true, notificationSent: true } }
    );
  } catch (error) {
    logger.error('[AttendanceService] markAsProcessed:', error);
    throw error;
  }
};

const getLiveMecAttendance = async (userId, filters = {}) => {
  try {
    const query = {};

    if (filters.pin) query.pin = filters.pin;
    if (filters.month) query.monthYear = filters.month;
    if (filters.year) query.year = parseInt(filters.year);
    if (filters.empName) query.empName = new RegExp(filters.empName, 'i');

    if (filters.week && filters.weekYear) {
      query.weekNumber = parseInt(filters.week);
      query.year = parseInt(filters.weekYear);
    }

    if (filters.startDate && filters.endDate) {
      query.dateOnly = { $gte: filters.startDate, $lte: filters.endDate };
    } else if (filters.date) {
      query.dateOnly = filters.date;
    }

    return await Attendance.find(query)
      .sort({ punchDateTime: -1 })
      .limit(parseInt(filters.limit) || 100);
  } catch (error) {
    logger.error('[AttendanceService] getLiveMecAttendance:', error);
    throw error;
  }
};

const getAttendanceStats = async (filters = {}) => {
  try {
    const matchStage = {};
    if (filters.pin) matchStage.pin = filters.pin;
    if (filters.month) matchStage.monthYear = filters.month;
    if (filters.year) matchStage.year = parseInt(filters.year);

    return await Attendance.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { pin: '$pin', empName: '$empName', dateOnly: '$dateOnly' },
          totalPunches: { $sum: 1 },
          firstPunch: { $min: '$punchDateTime' },
          lastPunch: { $max: '$punchDateTime' },
          punchTypes: { $push: '$punchType' },
        },
      },
      {
        $project: {
          pin: '$_id.pin',
          empName: '$_id.empName',
          date: '$_id.dateOnly',
          totalPunches: 1,
          firstPunch: 1,
          lastPunch: 1,
          workingHours: {
            $divide: [{ $subtract: ['$lastPunch', '$firstPunch'] }, 3600000],
          },
        },
      },
      { $sort: { date: -1, pin: 1 } },
    ]);
  } catch (error) {
    logger.error('[AttendanceService] getAttendanceStats:', error);
    throw error;
  }
};

const getTodayAttendance = async () => {
  try {
    return await Attendance.find({ dateOnly: getQatarToday() }).sort({
      punchDateTime: -1,
    });
  } catch (error) {
    logger.error('[AttendanceService] getTodayAttendance:', error);
    throw error;
  }
};

module.exports = {
  addAttendance,
  recalculatePunchTypes,
  markAsProcessed,
  getLiveMecAttendance,
  getAttendanceStats,
  getTodayAttendance,
};
