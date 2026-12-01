const express = require('express');
const controller = require('./schedule.controller');

const router = express.Router();

router.get('/', controller.listSchedules);
router.get('/counts', controller.countSchedules);
router.get('/tasks', controller.listMeetingTasks);
router.get('/assignees', controller.searchAssignees);
router.post('/live-activity/start-token', controller.registerActivityStartToken);
router.post('/live-activity/token', controller.registerActivityToken);
router.post('/live-activity/dismissed', controller.releaseActivity);
router.post('/', controller.createSchedule);
router.put('/:scheduleId', controller.updateSchedule);
router.post('/:scheduleId/cancel', controller.cancelSchedule);
router.post('/:scheduleId/confirm', controller.confirmSchedule);
router.post('/:scheduleId/complete', controller.completeSchedule);
router.post('/:scheduleId/acknowledge', controller.acknowledgeSchedule);

module.exports = router;