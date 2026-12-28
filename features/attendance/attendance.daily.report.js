const MILLISECONDS_PER_HOUR = 60 * 60 * 1000;

const buildDailyReport = (attendances) => {
  const reportByPin = {};

  attendances.forEach(({ pin, empName, timeOnly, punchType, punchDateTime }) => {
    if (!reportByPin[pin]) {
      reportByPin[pin] = {
        pin,
        empName,
        punches: [],
        firstPunch: punchDateTime,
        lastPunch: punchDateTime,
      };
    }

    const employee = reportByPin[pin];
    employee.punches.push({ time: timeOnly, type: punchType, datetime: punchDateTime });
    if (punchDateTime < employee.firstPunch) employee.firstPunch = punchDateTime;
    if (punchDateTime > employee.lastPunch) employee.lastPunch = punchDateTime;
  });

  return Object.values(reportByPin).map((employee) => ({
    ...employee,
    workingHours: ((employee.lastPunch - employee.firstPunch) / MILLISECONDS_PER_HOUR).toFixed(2),
  }));
};

module.exports = { buildDailyReport };