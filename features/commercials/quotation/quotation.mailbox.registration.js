const { registerMailboxDocumentSource } = require('#core/mailbox/mailbox.document.registry')
const { extractFirstName } = require('#core/mailbox/mailbox.name.helper')
const Quotation = require('./quotation.model')
const { quotationPdf } = require('./quotation.pdf.registration')
const { buildQuotationFileName } = require('./quotation.pdf')
const { generateQuotationTemplate } = require('./quotation.email')

const QUOTATION_MAILBOX_SOURCE_KEY = 'quotation'

registerMailboxDocumentSource(QUOTATION_MAILBOX_SOURCE_KEY, {
  model: Quotation,
  referenceField: 'quotationRef',
  resolveSavedEmails: (quotation) => quotation.vendorMail || [],
  buildSubject: (quotation) =>
    `M/S ${extractFirstName(quotation.company?.vendor)} - MR. ${extractFirstName(quotation.company?.attention)} Quotation`,
  buildHtml: () => generateQuotationTemplate(),
  buildText: () => 'Please find the attached Quotation for your reference.',
  buildFileName: buildQuotationFileName,
  readPdf: ({ documentId, user }) => quotationPdf.read({ documentId, user }),
})

module.exports = { QUOTATION_MAILBOX_SOURCE_KEY }