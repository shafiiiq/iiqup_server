const GMAIL_SCOPES = [
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.settings.basic',
];

const GMAIL_ACCOUNTS = {
  SERVICE: {
    refreshTokenEnv: 'SERVICE_GMAIL_REFRESH_TOKEN',  
    clientIdEnv: 'SERVICE_GOOGLE_CLIENT_ID',
    clientSecretEnv: 'SERVICE_GOOGLE_CLEINT_SECRET',
    mailerEnv: 'SERVICE_OTP_MAILER',
    fromName: 'SERVICE AL ANSARI TRANSPORT',
    encodeSubject: false,
  },
  OPERATIONS: {
    refreshTokenEnv: 'OPERATIONS_GMAIL_REFRESH_TOKEN',
    clientIdEnv: 'OPERATIONS_GOOGLE_CLIENT_ID',
    clientSecretEnv: 'OPERATIONS_GOOGLE_CLEINT_SECRET',
    mailerEnv: 'OPERATIONS_MAILER',
    fromName: 'SALIH K. BASHEER',
    encodeSubject: true,
  },
};

const PRICE_COLUMN_PATTERN = /price|amount|\bqr\b|charge|\brate\b|\bcost\b|total/i;

const DOCUMENT_EMAIL_INTRO_TEXT = 'Please find the attached documents for the following.';

module.exports = { GMAIL_SCOPES, GMAIL_ACCOUNTS, PRICE_COLUMN_PATTERN, DOCUMENT_EMAIL_INTRO_TEXT };