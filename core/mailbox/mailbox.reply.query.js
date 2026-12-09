const buildReplyQuery = ({ emails, documentId }) =>
  [...emails.flatMap((email) => [`from:${email}`, `to:${email}`]), `"${documentId}"`].join(' OR ')

module.exports = { buildReplyQuery }