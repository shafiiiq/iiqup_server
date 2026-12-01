const { AppError } = require('#shared/errors/error.http');
const HTTP = require('#shared/response/response.status');
const { assertValidObjectId } = require('#features/notification/notification.access');
const Schedule = require('./schedule.model');
const ScheduleActivityToken = require('./schedule.activity.token.model');
const { buildVisibleScheduleFilter } = require('./schedule.visibility.filter');
const {
  LIVE_ACTIVITY_TOKEN_PATTERN,
  LIVE_ACTIVITY_TOKEN_LIFETIME_MS,
  LIVE_ACTIVITY_ACCENT_PATTERN,
} = require('./schedule.constant');

const assertValidToken = (token) => {
  if (!LIVE_ACTIVITY_TOKEN_PATTERN.test(String(token || ''))) throw new AppError('Invalid token', HTTP.BAD_REQUEST);
};

const registerStartToken = async ({ uniqueCode, token, accentHex }) => {
  assertValidToken(token);
  const resolvedAccentHex = LIVE_ACTIVITY_ACCENT_PATTERN.test(String(accentHex || '')) ? accentHex : '';
  await ScheduleActivityToken.deleteMany({ uniqueCode: { $ne: uniqueCode }, scheduleId: null, token });
  await ScheduleActivityToken.updateOne(
    { uniqueCode, scheduleId: null, token },
    { $set: { expiresAt: null, accentHex: resolvedAccentHex } },
    { upsert: true }
  );
  return {};
};

const registerActivityToken = async ({ uniqueCode, scheduleId, token }) => {
  assertValidToken(token);
  assertValidObjectId(scheduleId, 'schedule id');
  const isVisible = await Schedule.exists({ _id: scheduleId, ...buildVisibleScheduleFilter(uniqueCode) });
  if (!isVisible) throw new AppError('Schedule not found', HTTP.NOT_FOUND);

  await ScheduleActivityToken.updateOne(
    { uniqueCode, scheduleId: String(scheduleId), token },
    { $set: { expiresAt: new Date(Date.now() + LIVE_ACTIVITY_TOKEN_LIFETIME_MS) } },
    { upsert: true }
  );
  return {};
};

const releaseActivity = async ({ uniqueCode, scheduleId }) => {
  assertValidObjectId(scheduleId, 'schedule id');
  await ScheduleActivityToken.deleteMany({ uniqueCode, scheduleId: String(scheduleId) });
  await Schedule.updateOne({ _id: scheduleId }, { $pull: { liveActivityStartedCodes: uniqueCode } });
  return {};
};

module.exports = { registerStartToken, registerActivityToken, releaseActivity };