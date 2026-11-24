const http2 = require('http2');
const crypto = require('crypto');
const logger = require('#shared/logger/logger');

const APNS_BUNDLE_ID = process.env.APNS_BUNDLE_ID || 'com.iiqup.ansarigroup';
const APNS_ORIGIN =
  process.env.APNS_ENVIRONMENT === 'development'
    ? 'https://api.sandbox.push.apple.com'
    : 'https://api.push.apple.com';
const PROVIDER_TOKEN_LIFETIME_MS = 50 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 10000;

let apnsSession = null;
let providerToken = null;
let providerTokenIssuedAt = 0;

const isApnsConfigured = () =>
  Boolean(process.env.APNS_KEY_ID && process.env.APNS_TEAM_ID && process.env.APNS_PRIVATE_KEY);

const encodeBase64Url = (value) => Buffer.from(value).toString('base64url');

const getProviderToken = () => {
  const now = Date.now();
  if (providerToken && now - providerTokenIssuedAt < PROVIDER_TOKEN_LIFETIME_MS) return providerToken;

  const header = encodeBase64Url(JSON.stringify({ alg: 'ES256', kid: process.env.APNS_KEY_ID }));
  const claims = encodeBase64Url(JSON.stringify({ iss: process.env.APNS_TEAM_ID, iat: Math.floor(now / 1000) }));
  const signingInput = `${header}.${claims}`;
  const signature = crypto.sign('sha256', Buffer.from(signingInput), {
    key: process.env.APNS_PRIVATE_KEY.replace(/\\n/g, '\n'),
    dsaEncoding: 'ieee-p1363',
  });

  providerToken = `${signingInput}.${encodeBase64Url(signature)}`;
  providerTokenIssuedAt = now;
  return providerToken;
};

const getSession = () => {
  if (apnsSession && !apnsSession.closed && !apnsSession.destroyed) return apnsSession;

  const session = http2.connect(APNS_ORIGIN);
  const releaseSession = () => {
    if (apnsSession === session) apnsSession = null;
  };
  session.on('error', (error) => {
    logger.error(`[push.apns.transport] APNs session error: ${error.message}`);
    releaseSession();
  });
  session.on('close', releaseSession);
  session.on('goaway', releaseSession);
  apnsSession = session;
  return session;
};

const readFailureReason = (responseBody) => {
  try {
    return JSON.parse(responseBody).reason || '';
  } catch {
    return '';
  }
};

const sendApnsRequest = ({ deviceToken, payload, headers }) =>
  new Promise((resolve) => {
    let isSettled = false;
    let status = 0;
    let responseBody = '';
    const settle = (result) => {
      if (isSettled) return;
      isSettled = true;
      resolve(result);
    };

    try {
      const request = getSession().request({
        ':method': 'POST',
        ':path': `/3/device/${deviceToken}`,
        authorization: `bearer ${getProviderToken()}`,
        ...headers,
      });
      request.setEncoding('utf8');
      request.setTimeout(REQUEST_TIMEOUT_MS, () => {
        request.close(http2.constants.NGHTTP2_CANCEL);
        settle({ status: 0, reason: 'Timeout' });
      });
      request.on('response', (responseHeaders) => {
        status = responseHeaders[':status'];
      });
      request.on('data', (chunk) => {
        responseBody += chunk;
      });
      request.on('end', () => settle({ status, reason: readFailureReason(responseBody) }));
      request.on('error', (error) => settle({ status: 0, reason: error.message }));
      request.end(JSON.stringify(payload));
    } catch (error) {
      settle({ status: 0, reason: error.message });
    }
  });

module.exports = { APNS_BUNDLE_ID, isApnsConfigured, sendApnsRequest };