const moment = require('moment-timezone');

const QATAR_TIMEZONE = 'Asia/Qatar';
const DATE_FORMAT = 'YYYY-MM-DD';
const DATE_TIME_FORMAT = 'YYYY-MM-DD HH:mm:ss';

const getQatarToday = () => moment().tz(QATAR_TIMEZONE).format(DATE_FORMAT);

const resolvePunchMoment = (punchTime) => {
  const dateTime = punchTime.includes(' ') ? punchTime : `${getQatarToday()} ${punchTime}`;
  return moment.tz(dateTime, DATE_TIME_FORMAT, QATAR_TIMEZONE);
};

module.exports = { getQatarToday, resolvePunchMoment };