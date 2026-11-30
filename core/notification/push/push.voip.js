const logger = require('#shared/logger/logger');
const tokenService = require('../token/token.service');
const { APNS_BUNDLE_ID, isApnsConfigured, sendApnsRequest } = require('./push.apns.transport');

const INVALID_TOKEN_REASONS = ['BadDeviceToken', 'Unregistered', 'DeviceTokenNotForTopic'];
const VOIP_REQUEST_HEADERS = {
  'apns-push-type': 'voip',
  'apns-priority': '10',
  'apns-topic': `${APNS_BUNDLE_ID}.voip`,
  'apns-expiration': '0',
};

let hasWarnedAboutConfiguration = false;

const buildVoipPayload = (payload) => ({
  kind: 'notification',
  notificationId: String(payload.notificationId),
  replyId: payload.replyId ? String(payload.replyId) : null,
  pushId: String(payload.pushId || ''),
  title: payload.title || '',
  body: payload.body || '',
  priority: payload.priority || 'medium',
  unreadCount: String(payload.unreadCount ?? 0),
  mentionsUnread: String(payload.mentionsUnread ?? 0),
  repliesUnread: String(payload.repliesUnread ?? 0),
  primaryAction: payload.primaryAction ? JSON.stringify(payload.primaryAction) : null,
});

const dispatchVoipPayload = async (uniqueCode, voipPayload) => {
  if (!isApnsConfigured()) {
    if (!hasWarnedAboutConfiguration) {
      hasWarnedAboutConfiguration = true;
      logger.warn('[push.voip] APNS_KEY_ID, APNS_TEAM_ID and APNS_PRIVATE_KEY are required for VoIP pushes');
    }
    return { success: false, message: 'VoIP push is not configured' };
  }

  try {
    const user = await tokenService.findUserByUniqueCode(uniqueCode, 'uniqueCode voipPushToken');
    const voipToken = user?.voipPushToken;
    if (!voipToken) return { success: false, message: 'No VoIP token' };

    const result = await sendApnsRequest({
      deviceToken: voipToken,
      payload: voipPayload,
      headers: VOIP_REQUEST_HEADERS,
    });
    if (result.status === 200) return { success: true };

    if (INVALID_TOKEN_REASONS.includes(result.reason)) await tokenService.clearVoipToken(voipToken);
    logger.error(`[push.voip] ${uniqueCode} rejected: status ${result.status} ${result.reason}`);
    return { success: false, message: result.reason || `APNs status ${result.status}` };
  } catch (error) {
    logger.error('[push.voip] dispatchVoipNotificationPush', error);
    return { success: false, message: error.message };
  }
};

const dispatchVoipNotificationPush = (uniqueCode, payload) =>
  dispatchVoipPayload(uniqueCode, buildVoipPayload(payload));

const dispatchVoipCallPush = (uniqueCode, { callerName, callerId, chatId }) =>
  dispatchVoipPayload(uniqueCode, {
    kind: 'call',
    type: 'call',
    callAction: 'incoming',
    callerId: String(callerId),
    callerName: String(callerName),
    chatId: String(chatId),
  });

module.exports = { dispatchVoipNotificationPush, dispatchVoipCallPush };