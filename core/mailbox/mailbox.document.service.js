const { AppError } = require('#shared/errors/error.http')
const HTTP = require('#shared/response/response.status')
const { resolveMailboxDocumentSource } = require('./mailbox.document.registry')
const { createDraft } = require('./mailbox.gmail.service')

const PDF_MIME_TYPE = 'application/pdf'

const loadMailboxDocument = async ({ sourceKey, documentId }) => {
  const definition = resolveMailboxDocumentSource(sourceKey)
  const document = await definition.model.findOne({ [definition.referenceField]: documentId }).lean()
  if (!document) throw new AppError('Document not found', HTTP.NOT_FOUND)
  return { definition, document }
}

const createDocumentDraft = async ({ sourceKey, documentId, user, replyToMessageId }) => {
  const { definition, document } = await loadMailboxDocument({ sourceKey, documentId })
  const pdfBuffer = await definition.readPdf({ documentId, user })

  return createDraft({
    uniqueCode: user.uniqueCode,
    recipients: definition.resolveSavedEmails(document).join(', '),
    subject: definition.buildSubject(document),
    html: definition.buildHtml({ document, user }),
    text: definition.buildText({ document, user }),
    attachments: [{ content: Buffer.from(pdfBuffer), filename: definition.buildFileName(document), mimeType: PDF_MIME_TYPE }],
    replyToMessageId,
  })
}

module.exports = { createDocumentDraft }