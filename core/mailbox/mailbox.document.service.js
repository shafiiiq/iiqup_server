const { AppError } = require('#shared/errors/error.http')
const HTTP = require('#shared/response/response.status')
const { resolveMailboxDocumentSource } = require('./mailbox.document.registry')
const { searchReplyCandidates, createDraft } = require('./mailbox.gmail.service')
const { buildReplyQuery } = require('./mailbox.reply.query')

const PDF_MIME_TYPE = 'application/pdf'

const loadMailboxDocument = async ({ sourceKey, documentId }) => {
  const definition = resolveMailboxDocumentSource(sourceKey)
  const document = await definition.model.findOne({ [definition.referenceField]: documentId }).lean()
  if (!document) throw new AppError('Document not found', HTTP.NOT_FOUND)
  return { definition, document }
}

const listDocumentReplyCandidates = async ({ sourceKey, documentId, user }) => {
  const { definition, document } = await loadMailboxDocument({ sourceKey, documentId })
  const query = buildReplyQuery({ emails: definition.resolveSavedEmails(document), documentId })
  return searchReplyCandidates({ uniqueCode: user.uniqueCode, query })
}

const createDocumentDraft = async ({ sourceKey, documentId, user, replyToMessageId }) => {
  const { definition, document } = await loadMailboxDocument({ sourceKey, documentId })
  const pdfBuffer = await definition.readPdf({ documentId, user })

  return createDraft({
    uniqueCode: user.uniqueCode,
    recipients: definition.resolveSavedEmails(document).join(', '),
    subject: definition.buildSubject(document),
    html: definition.buildHtml(document),
    text: definition.buildText(document),
    attachments: [{ content: Buffer.from(pdfBuffer), filename: definition.buildFileName(document), mimeType: PDF_MIME_TYPE }],
    replyToMessageId,
  })
}

module.exports = { listDocumentReplyCandidates, createDocumentDraft }