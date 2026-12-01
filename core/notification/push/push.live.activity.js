const { APNS_BUNDLE_ID, isApnsConfigured, sendApnsRequest } = require('./push.apns.transport');

const LIVE_ACTIVITY_REQUEST_HEADERS = {
  'apns-push-type': 'liveactivity',
  'apns-priority': '10',
  'apns-topic': `${APNS_BUNDLE_ID}.push-type.liveactivity`,
  'apns-expiration': '0',
};

const buildLiveActivityAps = ({ event, contentState, attributesType, attributes, alert, dismissalDate }) => ({
  timestamp: Math.floor(Date.now() / 1000),
  event,
  'content-state': contentState,
  ...(attributesType ? { 'attributes-type': attributesType, attributes } : {}),
  ...(alert ? { alert } : {}),
  ...(dismissalDate ? { 'dismissal-date': dismissalDate } : {}),
});

const dispatchLiveActivityPush = async ({ deviceToken, ...activityRequest }) => {
  if (!isApnsConfigured()) return { success: false, status: 0, reason: 'NotConfigured' };
  const result = await sendApnsRequest({
    deviceToken,
    payload: { aps: buildLiveActivityAps(activityRequest) },
    headers: LIVE_ACTIVITY_REQUEST_HEADERS,
  });
  return { success: result.status === 200, status: result.status, reason: result.reason };
};

module.exports = { dispatchLiveActivityPush };