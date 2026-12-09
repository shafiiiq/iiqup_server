const { resolveMailboxSession } = require('./mailbox.connection.service')
const { buildMimeMessage, encodeRawMessage } = require('./mailbox.mime')
const { loadReplyThreading } = require('./mailbox.reply.threading')
const { readHeader } = require('./mailbox.header.helper')
const { REPLY_CANDIDATE_LIMIT, GMAIL_BASE_URL } = require('./mailbox.constant')

const buildDraftUrl = ({ gmailAddress, messageId }) =>
  `https://mail.google.com/mail/?authuser=${encodeURIComponent(gmailAddress)}#drafts?compose=${messageId}`

const toReplyCandidate = (message) => {
  const headers = message.payload.headers
  return {
    id: message.id,
    threadId: message.threadId,
    subject: readHeader(headers, 'Subject'),
    from: readHeader(headers, 'From'),
    date: readHeader(headers, 'Date'),
    snippet: message.snippet,
  }
}

const searchReplyCandidates = async ({ uniqueCode, query }) => {
  const { gmail } = await resolveMailboxSession(uniqueCode)
  const listing = await gmail.users.messages.list({ userId: 'me', q: query, maxResults: REPLY_CANDIDATE_LIMIT })
  const messageIds = (listing.data.messages || []).map((message) => message.id)

  const messages = await Promise.all(
    messageIds.map((id) =>
      gmail.users.messages.get({
        userId: 'me',
        id,
        format: 'metadata',
        metadataHeaders: ['Subject', 'From', 'Date'],
      })
    )
  )

  return messages.map((response) => toReplyCandidate(response.data))
}

const createDraft = async ({ uniqueCode, recipients, subject, html, text, attachments, replyToMessageId }) => {
  const { gmail, gmailAddress } = await resolveMailboxSession(uniqueCode)
  const threading = replyToMessageId ? await loadReplyThreading({ gmail, gmailAddress, replyToMessageId }) : null

  const rawMessage = encodeRawMessage(
    buildMimeMessage({
      from: gmailAddress,
      to: threading?.recipient || recipients,
      subject: threading?.subject || subject,
      html,
      text,
      attachments,
      inReplyTo: threading?.inReplyTo,
      references: threading?.references,
    })
  )

  const draft = await gmail.users.drafts.create({
    userId: 'me',
    requestBody: { message: { raw: rawMessage, ...(threading ? { threadId: threading.threadId } : {}) } },
  })

  return { draftUrl: buildDraftUrl({ gmailAddress, messageId: draft.data.message.id }) }
}

module.exports = { searchReplyCandidates, createDraft }