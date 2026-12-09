const { readHeader } = require('./mailbox.header.helper')

const REPLY_PREFIX_PATTERN = /^re:/i

const buildReplySubject = (subject) => (REPLY_PREFIX_PATTERN.test(subject) ? subject : `Re: ${subject}`)

const loadReplyThreading = async ({ gmail, gmailAddress, replyToMessageId }) => {
  const response = await gmail.users.messages.get({
    userId: 'me',
    id: replyToMessageId,
    format: 'metadata',
    metadataHeaders: ['Message-ID', 'References', 'Subject', 'From', 'To', 'Reply-To'],
  })

  const headers = response.data.payload.headers
  const messageId = readHeader(headers, 'Message-ID')
  const originalSender = readHeader(headers, 'From')
  const wasSentByUser = originalSender.toLowerCase().includes(gmailAddress.toLowerCase())

  return {
    threadId: response.data.threadId,
    inReplyTo: messageId,
    references: [readHeader(headers, 'References'), messageId].filter(Boolean).join(' '),
    subject: buildReplySubject(readHeader(headers, 'Subject')),
    recipient: wasSentByUser ? readHeader(headers, 'To') : readHeader(headers, 'Reply-To') || originalSender,
  }
}

module.exports = { loadReplyThreading }