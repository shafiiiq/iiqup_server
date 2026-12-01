const HTTP = require('#shared/response/response.status');
const { handleScheduleRoute } = require('./schedule.route.handler');
const scheduleService = require('./schedule.service');
const scheduleWorkflowService = require('./schedule.workflow.service');
const scheduleManageService = require('./schedule.manage.service');
const scheduleActivityTokenService = require('./schedule.activity.token.service');

const listSchedules = handleScheduleRoute('listSchedules', async (req) => ({
  status: HTTP.OK,
  message: 'Schedules retrieved',
  data: await scheduleService.listSchedules({ uniqueCode: req.user.uniqueCode, date: req.query.date }),
}));

const countSchedules = handleScheduleRoute('countSchedules', async (req) => ({
  status: HTTP.OK,
  message: 'Schedule counts retrieved',
  data: await scheduleService.countSchedulesByDate({
    uniqueCode: req.user.uniqueCode,
    from: req.query.from,
    to: req.query.to,
  }),
}));

const createSchedule = handleScheduleRoute('createSchedule', async (req) => ({
  status: HTTP.CREATED,
  message: 'Schedule created',
  data: await scheduleService.createSchedule({
    uniqueCode: req.user.uniqueCode,
    kind: req.body.kind,
    title: req.body.title,
    remarks: req.body.remarks,
    date: req.body.date,
    time: req.body.time,
    participantCodes: req.body.participantCodes,
    meetingType: req.body.meetingType,
    client: req.body.client,
  }),
}));

const listMeetingTasks = handleScheduleRoute('listMeetingTasks', async (req) => ({
  status: HTTP.OK,
  message: 'Meeting tasks retrieved',
  data: await scheduleService.listMeetingTasks({ uniqueCode: req.user.uniqueCode, since: req.query.since }),
}));

const searchAssignees = handleScheduleRoute('searchAssignees', async (req) => ({
  status: HTTP.OK,
  message: 'Assignees retrieved',
  data: await scheduleService.searchAssignees({ term: req.query.q }),
}));

const confirmSchedule = handleScheduleRoute('confirmSchedule', async (req) => ({
  status: HTTP.OK,
  message: 'Meeting confirmed',
  data: await scheduleWorkflowService.confirmMeeting({
    scheduleId: req.params.scheduleId,
    uniqueCode: req.user.uniqueCode,
  }),
}));

const completeSchedule = handleScheduleRoute('completeSchedule', async (req) => ({
  status: HTTP.OK,
  message: 'Work completed',
  data: await scheduleWorkflowService.completeWork({
    scheduleId: req.params.scheduleId,
    uniqueCode: req.user.uniqueCode,
  }),
}));

const acknowledgeSchedule = handleScheduleRoute('acknowledgeSchedule', async (req) => ({
  status: HTTP.OK,
  message: 'Meeting acknowledged',
  data: await scheduleWorkflowService.acknowledgeMeeting({
    scheduleId: req.params.scheduleId,
    uniqueCode: req.user.uniqueCode,
  }),
}));

const updateSchedule = handleScheduleRoute('updateSchedule', async (req) => ({
  status: HTTP.OK,
  message: 'Schedule updated',
  data: await scheduleManageService.updateSchedule({
    scheduleId: req.params.scheduleId,
    uniqueCode: req.user.uniqueCode,
    kind: req.body.kind,
    title: req.body.title,
    remarks: req.body.remarks,
    date: req.body.date,
    time: req.body.time,
    participantCodes: req.body.participantCodes,
    meetingType: req.body.meetingType,
    client: req.body.client,
  }),
}));

const cancelSchedule = handleScheduleRoute('cancelSchedule', async (req) => ({
  status: HTTP.OK,
  message: 'Schedule cancelled',
  data: await scheduleManageService.cancelSchedule({
    scheduleId: req.params.scheduleId,
    uniqueCode: req.user.uniqueCode,
  }),
}));

const registerActivityStartToken = handleScheduleRoute('registerActivityStartToken', async (req) => ({
  status: HTTP.OK,
  message: 'Start token registered',
  data: await scheduleActivityTokenService.registerStartToken({
    uniqueCode: req.user.uniqueCode,
    token: req.body.token,
    accentHex: req.body.accentHex,
  }),
}));

const registerActivityToken = handleScheduleRoute('registerActivityToken', async (req) => ({
  status: HTTP.OK,
  message: 'Activity token registered',
  data: await scheduleActivityTokenService.registerActivityToken({
    uniqueCode: req.user.uniqueCode,
    scheduleId: req.body.scheduleId,
    token: req.body.token,
  }),
}));

const releaseActivity = handleScheduleRoute('releaseActivity', async (req) => ({
  status: HTTP.OK,
  message: 'Activity released',
  data: await scheduleActivityTokenService.releaseActivity({
    uniqueCode: req.user.uniqueCode,
    scheduleId: req.body.scheduleId,
  }),
}));

module.exports = {
  updateSchedule,
  cancelSchedule,
  releaseActivity,
  registerActivityStartToken,
  registerActivityToken,
  listSchedules,
  countSchedules,
  createSchedule,
  listMeetingTasks,
  searchAssignees,
  confirmSchedule,
  completeSchedule,
  acknowledgeSchedule,
};