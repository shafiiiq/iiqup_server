const moment = require('moment-timezone');

const convertToQatarTime = (timeString) => {
  const today = moment().format('YYYY-MM-DD');
  return moment.tz(`${today} ${timeString}`, 'UTC').tz('Asia/Qatar').format('HH:mm:ss');
};

module.exports = { convertToQatarTime };