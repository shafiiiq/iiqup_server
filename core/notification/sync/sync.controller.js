const logger = require('#shared/logger/logger');
const { AppError } = require('#shared/errors/error.http');
const scheduleWorkflowService = require('#features/schedule/schedule.workflow.service');
const HTTP = require('#shared/response/response.status');
const { sendSuccess, sendError } = require('#shared/response/response.sender');
const deliveryReadService = require('#features/notification/notification.delivery.read.service');
const { acknowledgeDeliveries } = require('#features/notification/notification.delivery.queue.service');

const handleSyncRoute = (logTag, handler) => async (req, res) => {
  try {
    sendSuccess(res, await handler(req));
  } catch (error) {
    logger.error(`[sync.controller] ${logTag}`, error);
    sendError(res, { status: error.status || HTTP.INTERNAL_SERVER_ERROR, message: error.message });
  }
};

const listQueue = handleSyncRoute('listQueue', async (req) => ({
  status: HTTP.OK,
  message: 'Queued deliveries retrieved',
  data: await deliveryReadService.listQueuedDeliveryPayloads(req.syncUniqueCode),
}));

const acknowledge = handleSyncRoute('acknowledge', async (req) => {
  await acknowledgeDeliveries({ uniqueCode: req.syncUniqueCode, pushIds: req.body.pushIds });
  return { status: HTTP.OK, message: 'Deliveries acknowledged', data: {} };
});

const SCHEDULE_ACTION_RUNNERS = {
  complete: scheduleWorkflowService.completeWork,
  acknowledge: scheduleWorkflowService.acknowledgeMeeting,
  confirm: scheduleWorkflowService.confirmMeeting,
};

const runScheduleAction = handleSyncRoute('runScheduleAction', async (req) => {
  if (!Object.hasOwn(SCHEDULE_ACTION_RUNNERS, req.params.action)) {
    throw new AppError('Unknown schedule action', HTTP.BAD_REQUEST);
  }
  await SCHEDULE_ACTION_RUNNERS[req.params.action]({
    scheduleId: req.params.scheduleId,
    uniqueCode: req.syncUniqueCode,
  });
  return { status: HTTP.OK, message: 'Schedule action completed', data: {} };
});

module.exports = { listQueue, acknowledge, runScheduleAction };