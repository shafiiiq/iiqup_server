const { serviceGmailClient } = require('#shared/email/email.instance')
const { buildSenderFooter } = require('#shared/email/email.sender.footer')
const { buildItemsTableHtml } = require('#shared/email/email.items.table')
const { DOCUMENT_EMAIL_INTRO_TEXT } = require('#shared/email/email.constant')
const { resolveEffectiveContent } = require('./hire.content')

const buildHireOrderItemsTableHtml = (hireOrder) => {
  if (!hireOrder) return ''
  const { columns, items } = resolveEffectiveContent(hireOrder)
  return buildItemsTableHtml({ columns, items })
}

const buildHireOrderEmailSubject = ({ vendorName, recipientName }) =>
  `M/S ${vendorName} - MR. ${recipientName} Hire Order`

const generateHireOrderTemplate = ({ itemsTableHtml, user }) => `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8"></head>
  <body>
    <p>Dear Sir,</p>
    <p><strong>${DOCUMENT_EMAIL_INTRO_TEXT}</strong></p>
    ${itemsTableHtml}
    <p><strong>If you need any further details, please don't hesitate to contact our Purchase Manager Mr. Abdul Malik.00974-51700494.</strong></p>
    <br/>
    ${buildSenderFooter(user)}
  </body>
  </html>
`

const dispatchHireOrderViaEmail = async ({
  toList = [],
  vendorName = '',
  recipientName = '',
  attachments = [],
  itemsTableHtml = '',
  user,
}) => {
  if (!toList.length) throw new Error('[Gmail] No recipient email provided')

  const ccList = JSON.parse(process.env.PURCHASE_ORDER_CC || '[]')

  return serviceGmailClient.sendEmail(
    toList.join(', '),
    buildHireOrderEmailSubject({ vendorName, recipientName }),
    generateHireOrderTemplate({ itemsTableHtml, user }),
    DOCUMENT_EMAIL_INTRO_TEXT,
    attachments,
    ccList.join(', ')
  )
}

module.exports = {
  buildHireOrderItemsTableHtml,
  buildHireOrderEmailSubject,
  generateHireOrderTemplate,
  dispatchHireOrderViaEmail,
}