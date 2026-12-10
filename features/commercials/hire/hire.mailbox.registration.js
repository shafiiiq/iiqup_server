const { registerMailboxDocumentSource } = require('#core/mailbox/mailbox.document.registry')
const { extractFirstName } = require('#core/mailbox/mailbox.name.helper')
const { DOCUMENT_EMAIL_INTRO_TEXT } = require('#shared/email/email.constant')
const HireOrder = require('./hire.model')
const { hireOrderPdf } = require('./hire.pdf.registration')
const { buildHireOrderFileName } = require('./hire.pdf')
const { generateHireOrderTemplate, buildHireOrderEmailSubject, buildHireOrderItemsTableHtml } = require('./hire.email')

const HIRE_ORDER_MAILBOX_SOURCE_KEY = 'hire_order'

registerMailboxDocumentSource(HIRE_ORDER_MAILBOX_SOURCE_KEY, {
  model: HireOrder,
  referenceField: 'hireOrderRef',
  resolveSavedEmails: (hireOrder) => hireOrder.vendorMail || [],
  buildSubject: (hireOrder) =>
    buildHireOrderEmailSubject({
      vendorName: extractFirstName(hireOrder.company?.vendor),
      recipientName: extractFirstName(hireOrder.company?.attention),
    }),
  buildHtml: ({ document, user }) =>
    generateHireOrderTemplate({ itemsTableHtml: buildHireOrderItemsTableHtml(document), user }),
  buildText: () => DOCUMENT_EMAIL_INTRO_TEXT,
  buildFileName: buildHireOrderFileName,
  readPdf: ({ documentId, user }) => hireOrderPdf.read({ documentId, user }),
})

module.exports = { HIRE_ORDER_MAILBOX_SOURCE_KEY }