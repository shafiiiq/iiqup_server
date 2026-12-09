const { registerMailboxDocumentSource } = require('#core/mailbox/mailbox.document.registry')
const { extractFirstName } = require('#core/mailbox/mailbox.name.helper')
const HireOrder = require('./hire.model')
const { hireOrderPdf } = require('./hire.pdf.registration')
const { buildHireOrderFileName } = require('./hire.pdf')
const { generatePurchaseOrderTemplate } = require('../purchase/purchase.email')

const HIRE_ORDER_MAILBOX_SOURCE_KEY = 'hire_order'

registerMailboxDocumentSource(HIRE_ORDER_MAILBOX_SOURCE_KEY, {
  model: HireOrder,
  referenceField: 'hireOrderRef',
  resolveSavedEmails: (hireOrder) => hireOrder.vendorMail || [],
  buildSubject: (hireOrder) =>
    `M/S ${extractFirstName(hireOrder.company?.vendor)} - MR. ${extractFirstName(hireOrder.company?.attention)} Hire Order`,
  buildHtml: () => generatePurchaseOrderTemplate(),
  buildText: () => 'Please find the attached Hire Order for your reference.',
  buildFileName: buildHireOrderFileName,
  readPdf: ({ documentId, user }) => hireOrderPdf.read({ documentId, user }),
})

module.exports = { HIRE_ORDER_MAILBOX_SOURCE_KEY }