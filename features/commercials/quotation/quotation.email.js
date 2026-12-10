const { serviceGmailClient } = require('#shared/email/email.instance')
const { buildSenderFooter } = require('#shared/email/email.sender.footer')
const { buildItemsTableHtml } = require('#shared/email/email.items.table')
const { DOCUMENT_EMAIL_INTRO_TEXT } = require('#shared/email/email.constant')
const { resolveEffectiveContent } = require('./quotation.content')

const buildQuotationItemsTableHtml = (quotation) => {
  if (!quotation) return ''
  const { columns, items } = resolveEffectiveContent(quotation)
  return buildItemsTableHtml({ columns, items })
}

const buildQuotationEmailSubject = ({ vendorName, recipientName }) =>
  `M/S ${vendorName} - MR. ${recipientName} Quotation`

const generateQuotationTemplate = ({ itemsTableHtml, user }) => `
  <!DOCTYPE html>
  <html>
  <head><meta charset="utf-8"></head>
  <body>
    <p>Dear Sir,</p>
    <p><strong>${DOCUMENT_EMAIL_INTRO_TEXT}</strong></p>
    ${itemsTableHtml}
    <p><strong>If you need any further details, please don't hesitate to contact us.</strong></p>
    <br/>
    ${buildSenderFooter(user)}
  </body>
  </html>
`

const sendQuotationViaEmail = async ({
  toList = [],
  vendorName = '',
  recipientName = '',
  attachments = [],
  itemsTableHtml = '',
  user,
}) => {
  if (!toList.length) throw new Error('[Gmail] No recipient email provided')

  const ccList = JSON.parse(process.env.QUOTATION_CC || '[]')

  return serviceGmailClient.sendEmail(
    toList.join(', '),
    buildQuotationEmailSubject({ vendorName, recipientName }),
    generateQuotationTemplate({ itemsTableHtml, user }),
    DOCUMENT_EMAIL_INTRO_TEXT,
    attachments,
    ccList.join(', ')
  )
}

module.exports = {
  sendQuotationViaEmail,
  generateQuotationTemplate,
  buildQuotationEmailSubject,
  buildQuotationItemsTableHtml,
}