const MAILBOX_SCOPES = [
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/gmail.readonly',
]

const MAILBOX_CODE_REDIRECT = 'postmessage'
const REPLY_CANDIDATE_LIMIT = 15
const GMAIL_BASE_URL = 'https://mail.google.com/mail/u'
const TOKEN_CIPHER_ALGORITHM = 'aes-256-gcm'
const TOKEN_IV_BYTES = 12

module.exports = {
  MAILBOX_SCOPES,
  MAILBOX_CODE_REDIRECT,
  REPLY_CANDIDATE_LIMIT,
  GMAIL_BASE_URL,
  TOKEN_CIPHER_ALGORITHM,
  TOKEN_IV_BYTES,
}