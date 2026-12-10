const { buildEmailFooter } = require('./email.layout')
const { resolveEmailSender } = require('./email.sender.resolver')
const { escapeHtml } = require('./email.rich.text')

const buildSenderFooter = (user) => {
  const sender = resolveEmailSender(user)
  return buildEmailFooter({ name: escapeHtml(sender.name), title: escapeHtml(sender.title) })
}

module.exports = { buildSenderFooter }