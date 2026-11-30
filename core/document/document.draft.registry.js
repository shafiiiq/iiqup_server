const { AppError } = require('#shared/errors/error.http')
const HTTP = require('#shared/response/response.status')

const draftSources = new Map()

const registerDraftSource = (sourceKey, definition) => {
  const isComplete = definition.model && definition.counterField && definition.referencePrefix
  if (!isComplete) throw new Error(`Draft source ${sourceKey} is incomplete`)
  draftSources.set(sourceKey, definition)
}

const resolveDraftSource = (sourceKey) => {
  const definition = draftSources.get(sourceKey)
  if (!definition) throw new AppError('Unknown draft source', HTTP.BAD_REQUEST)
  return definition
}

module.exports = { registerDraftSource, resolveDraftSource }