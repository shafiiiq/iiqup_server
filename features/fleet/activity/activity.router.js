const express = require('express');
const router = express.Router();
const controller = require('./activity.controller');

router.get('/activities', controller.getActivityFeed);
router.get('/activities/counts', controller.getActivityCounts);
router.post('/activities/unread-counts', controller.getActivityUnreadCounts);
router.get('/activities/:source/:activityId', controller.getActivityDetail);

module.exports = router;