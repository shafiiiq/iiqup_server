const { registerMailboxDocumentSource } = require('#core/mailbox/mailbox.document.registry')
const { extractFirstName } = require('#core/mailbox/mailbox.name.helper')
const { DOCUMENT_EMAIL_INTRO_TEXT } = require('#shared/email/email.constant')
const Quotation = require('./quotation.model')
const { quotationPdf } = require('./quotation.pdf.registration')
const { buildQuotationFileName } = require('./quotation.pdf')
const {
  generateQuotationTemplate,
  buildQuotationEmailSubject,
  buildQuotationItemsTableHtml,
} = require('./quotation.email')

const QUOTATION_MAILBOX_SOURCE_KEY = 'quotation'

registerMailboxDocumentSource(QUOTATION_MAILBOX_SOURCE_KEY, {
  model: Quotation,
  referenceField: 'quotationRef',
  resolveSavedEmails: (quotation) => quotation.vendorMail || [],
  buildSubject: (quotation) =>
    buildQuotationEmailSubject({
      vendorName: extractFirstName(quotation.company?.vendor),
      recipientName: extractFirstName(quotation.company?.attention),
    }),
  buildHtml: ({ document, user }) =>
    generateQuotationTemplate({ itemsTableHtml: buildQuotationItemsTableHtml(document), user }),
  buildText: () => DOCUMENT_EMAIL_INTRO_TEXT,
  buildFileName: buildQuotationFileName,
  readPdf: ({ documentId, user }) => quotationPdf.read({ documentId, user }),
})

module.exports = { QUOTATION_MAILBOX_SOURCE_KEY }