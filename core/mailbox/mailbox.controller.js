const logger = require('#shared/logger/logger')
const HTTP = require('#shared/response/response.status')
const { sendSuccess, sendError } = require('#shared/response/response.sender')
const { findMailboxConnection, connectMailbox } = require('./mailbox.connection.service')
const { listDocumentReplyCandidates, createDocumentDraft } = require('./mailbox.document.service')
const { MAILBOX_SCOPES } = require('./mailbox.constant')

const failWith = (res, logTag, error) => {
  logger.error(`[mailbox.controller] ${logTag}:`, error)
  sendError(res, { status: error.status || HTTP.INTERNAL_SERVER_ERROR, message: error.message })
}

const getMailboxConnection = async (req, res) => {
  try {
    const connection = await findMailboxConnection(req.user.uniqueCode)
    sendSuccess(res, {
      success: true,
      message: 'Mailbox connection retrieved successfully',
      data: {
        connected: Boolean(connection),
        gmailAddress: connection?.gmailAddress || null,
        clientId: process.env.MAILBOX_GOOGLE_CLIENT_ID,
        scope: MAILBOX_SCOPES.join(' '),
      },
    })
  } catch (error) {
    failWith(res, 'getMailboxConnection', error)
  }
}

const authorizeMailbox = async (req, res) => {
  try {
    const { code } = req.body
    if (!code) return res.status(HTTP.BAD_REQUEST).json({ success: false, message: 'code is required' })

    const connection = await connectMailbox({ uniqueCode: req.user.uniqueCode, code })
    sendSuccess(res, {
      success: true,
      message: 'Mailbox connected successfully',
      data: { connected: true, gmailAddress: connection.gmailAddress },
    })
  } catch (error) {
    failWith(res, 'authorizeMailbox', error)
  }
}

const getReplyCandidates = async (req, res) => {
  try {
    const { documentId } = req.query
    if (!documentId) return res.status(HTTP.BAD_REQUEST).json({ success: false, message: 'documentId is required' })

    const candidates = await listDocumentReplyCandidates({
      sourceKey: req.params.sourceKey,
      documentId,
      user: req.user,
    })
    sendSuccess(res, { success: true, message: 'Reply candidates retrieved successfully', data: candidates })
  } catch (error) {
    failWith(res, 'getReplyCandidates', error)
  }
}

const createDraft = async (req, res) => {
  try {
    const { documentId, replyToMessageId } = req.body
    if (!documentId) return res.status(HTTP.BAD_REQUEST).json({ success: false, message: 'documentId is required' })

    const draft = await createDocumentDraft({
      sourceKey: req.params.sourceKey,
      documentId,
      user: req.user,
      replyToMessageId,
    })
    sendSuccess(res, { success: true, message: 'Draft created successfully', data: draft })
  } catch (error) {
    failWith(res, 'createDraft', error)
  }
}

module.exports = { getMailboxConnection, authorizeMailbox, getReplyCandidates, createDraft }