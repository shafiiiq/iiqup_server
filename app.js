const express = require('express');
const http = require('http');
require('dotenv').config();

const { startScheduleReminderJob } = require('#features/schedule/schedule.reminder.job');
startScheduleReminderJob();
require('./config/db.config');
require('./workers/backup.worker');
require('./workers/notification.wake.worker');

const registerMiddlewares = require('./config/middlewares.config'); 
const registerRoutes = require('./config/routes.config');
const initializeSocket = require('./core/socket/socket.init');
const { registerSignupSocket } = require('./core/signup/signup.socket');
const { notFoundHandler, errorHandler } = require('#middlewares/error.middleware');

const app = express();
const server = http.createServer(app);

app.set('io', initializeSocket(server));
registerSignupSocket(app.get('io'));

registerMiddlewares(app);
registerRoutes(app);
require('./workers/signature.reminder.worker');

app.get('/', (req, res) => res.send('Server is running!'));

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = { app, server };