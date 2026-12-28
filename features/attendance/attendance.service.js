const logger = require('#shared/logger/logger');
const Attendance = require('./attendance.model');
const { sendAttendancePunchNotification } = require('./attendance.notification.service');
const moment = require('moment');


const getWeekNumber = (date) => {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
};

const determinePunchType = async (pin, currentDateTime) => {
  const dateOnly = moment(currentDateTime).format('YYYY-MM-DD');
  const todayPunches = await Attendance.find({ pin, dateOnly }).sort({
    punchDateTime: 1,
  });

  if (todayPunches.length === 0) return 'IN';

  const existingPunch = todayPunches.find((punch) =>
    moment(punch.punchDateTime).isSame(moment(currentDateTime))
  );

  if (existingPunch) return existingPunch.punchType;

  let insertPosition = 0;
  for (let i = 0; i < todayPunches.length; i++) {
    if (
      moment(currentDateTime).isAfter(moment(todayPunches[i].punchDateTime))
    ) {
      insertPosition = i + 1;
    } else {
      break;
    }
  }

  return insertPosition % 2 === 0 ? 'IN' : 'OUT';
};

const recalculatePunchTypes = async (pin, date) => {
  const dateOnly = moment(date).format('YYYY-MM-DD');
  const punches = await Attendance.find({ pin, dateOnly }).sort({
    punchDateTime: 1,
  });

  for (let i = 0; i < punches.length; i++) {
    const correctPunchType = i % 2 === 0 ? 'IN' : 'OUT';

    if (punches[i].punchType !== correctPunchType) {
      await Attendance.findByIdAndUpdate(punches[i]._id, {
        punchType: correctPunchType,
      });
    }
  }

  return punches.length;
};

const addAttendance = async (attendanceData) => {
  try {
    const punchDateTime = new Date();
    const [hours, minutes, seconds] = attendanceData.punch_time.split(':');
    punchDateTime.setHours(
      parseInt(hours),
      parseInt(minutes),
      parseInt(seconds),
      0
    );

    const existingRecord = await Attendance.findOne({
      originalId: attendanceData.id,
    });
    if (existingRecord) return null;

    const punchType = await determinePunchType(
      attendanceData.pin,
      punchDateTime
    );

    const savedAttendance = await Attendance.create({
      originalId: attendanceData.id,
      pin: attendanceData.pin,
      empName: attendanceData.emp_name,
      punchTime: attendanceData.punch_time,
      punchDateTime,
      state: attendanceData.state,
      workCode: attendanceData.work_code,
      photo: attendanceData.photo || '',
      location: attendanceData.location,
      punchType,
      dateOnly: moment(punchDateTime).format('YYYY-MM-DD'),
      timeOnly: attendanceData.punch_time,
      weekNumber: getWeekNumber(punchDateTime),
      monthYear: moment(punchDateTime).format('YYYY-MM'),
      year: punchDateTime.getFullYear(),
    });

    await recalculatePunchTypes(attendanceData.pin, punchDateTime);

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
    const today = moment().format('YYYY-MM-DD');
    return await Attendance.find({ dateOnly: today }).sort({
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
