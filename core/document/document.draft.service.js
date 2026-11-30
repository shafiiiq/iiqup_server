const logger = require('#shared/logger/logger')
const { AppError } = require('#shared/errors/error.http')
const HTTP = require('#shared/response/response.status')
const DocumentDraft = require('./document.draft.model')
const { resolveDraftSource } = require('./document.draft.registry')
const { DRAFT_REFERENCE_TIMEZONE, DUPLICATE_KEY_ERROR_CODE, RESERVE_ATTEMPTS } = require('./document.draft.constant')

const buildReference = (referencePrefix, counter) => {
  const datePart = new Date()
    .toLocaleDateString('en-GB', { timeZone: DRAFT_REFERENCE_TIMEZONE })
    .replace(/\//g, '')
  return `${referencePrefix}-${datePart}-${String(counter).padStart(3, '0')}`
}

const findSmallestFreeCounter = async (sourceKey, definition) => {
  const [documentCounters, draftCounters] = await Promise.all([
    definition.model.distinct(definition.counterField),
    DocumentDraft.distinct('counter', { sourceKey }),
  ])
  const usedCounters = new Set([...documentCounters, ...draftCounters].filter(Number.isInteger))

  let candidate = 1
  while (usedCounters.has(candidate)) candidate += 1
  return candidate
}

const serializeDraft = (draft) => ({
  reference: draft.reference,
  counter: draft.counter,
  payload: draft.payload,
  updatedAt: draft.updatedAt,
})

const findDraftSummary = async ({ sourceKey, ownerUniqueCode }) => {
  resolveDraftSource(sourceKey)
  const draft = await DocumentDraft.findOne({ sourceKey, ownerUniqueCode })
    .select('reference counter updatedAt')
    .lean()
  return draft ? { reference: draft.reference, counter: draft.counter, updatedAt: draft.updatedAt } : null
}

const reserveDraft = async ({ sourceKey, ownerUniqueCode }) => {
  const definition = resolveDraftSource(sourceKey)

  for (let attempt = 0; attempt < RESERVE_ATTEMPTS; attempt += 1) {
    const existing = await DocumentDraft.findOne({ sourceKey, ownerUniqueCode }).lean()
    if (existing) return serializeDraft(existing)

    const counter = await findSmallestFreeCounter(sourceKey, definition)
    try {
      const created = await DocumentDraft.create({
        sourceKey,
        ownerUniqueCode,
        counter,
        reference: buildReference(definition.referencePrefix, counter),
      })
      return serializeDraft(created.toObject())
    } catch (error) {
      if (error.code !== DUPLICATE_KEY_ERROR_CODE) throw error
    }
  }

  throw new AppError('Could not reserve a reference number. Please try again', HTTP.CONFLICT)
}

const saveDraft = async ({ sourceKey, ownerUniqueCode, reference, payload }) => {
  resolveDraftSource(sourceKey)
  if (!reference || typeof payload !== 'object' || payload === null) {
    throw new AppError('reference and payload are required', HTTP.BAD_REQUEST)
  }

  const result = await DocumentDraft.updateOne({ sourceKey, ownerUniqueCode, reference }, { $set: { payload } })
  if (result.matchedCount === 0) throw new AppError('Draft not found', HTTP.NOT_FOUND)
  return { reference }
}

const discardDraft = async ({ sourceKey, ownerUniqueCode }) => {
  resolveDraftSource(sourceKey)
  await DocumentDraft.deleteOne({ sourceKey, ownerUniqueCode })
  return { discarded: true }
}

const releaseDraftSafely = async ({ sourceKey, reference }) => {
  try {
    await DocumentDraft.deleteOne({ sourceKey, reference })
  } catch (error) {
    logger.error('[document.draft.service] releaseDraftSafely:', error)
  }
}

module.exports = { findDraftSummary, reserveDraft, saveDraft, discardDraft, releaseDraftSafely }