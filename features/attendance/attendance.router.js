const express = require('express');
const router = express.Router();
const controller = require('./attendance.controller');

router.post('/add-attendance', controller.createAttendance);
router.get('/get-live-attendance', controller.getLiveAttendance);
router.get('/today-attendance', controller.getTodayAttendance);
router.get('/attendance-stats', controller.getAttendanceStats);
router.get('/daily-report', controller.getDailyReport);
router.get('/employee-monthly', controller.getEmployeeMonthlyAttendance);

module.exports = router;