const { SCHEDULE_REALTIME_EVENT } = require('./schedule.constant');

const getSocketGateway = () => require('#core/socket/socket.io');

const broadcastScheduleChange = (uniqueCodes, scheduleId) => {
  uniqueCodes.forEach((uniqueCode) =>
    getSocketGateway().dispatchUserWebSocketEvent(uniqueCode, SCHEDULE_REALTIME_EVENT, {
      kind: SCHEDULE_REALTIME_EVENT,
      scheduleId,
    })
  );
};

module.exports = { broadcastScheduleChange };