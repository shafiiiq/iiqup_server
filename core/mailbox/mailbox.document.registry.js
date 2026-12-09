const { AppError } = require('#shared/errors/error.http')
const HTTP = require('#shared/response/response.status')

const REQUIRED_FUNCTION_NAMES = [
  'buildSubject',
  'buildHtml',
  'buildText',
  'buildFileName',
  'readPdf',
  'resolveSavedEmails',
]
const REQUIRED_TEXT_NAMES = ['referenceField']

const mailboxDocumentSources = new Map()

const registerMailboxDocumentSource = (sourceKey, definition) => {
  const missingFunctions = REQUIRED_FUNCTION_NAMES.filter((name) => typeof definition[name] !== 'function')
  const missingTexts = REQUIRED_TEXT_NAMES.filter((name) => typeof definition[name] !== 'string')
  const missingModel = definition.model ? [] : ['model']
  const missing = [...missingFunctions, ...missingTexts, ...missingModel]

  if (missing.length > 0) throw new Error(`Mailbox source ${sourceKey} is missing: ${missing.join(', ')}`)
  mailboxDocumentSources.set(sourceKey, definition)
}

const resolveMailboxDocumentSource = (sourceKey) => {
  const definition = mailboxDocumentSources.get(sourceKey)
  if (!definition) throw new AppError('Unknown mailbox document source', HTTP.BAD_REQUEST)
  return definition
}

module.exports = { registerMailboxDocumentSource, resolveMailboxDocumentSource }