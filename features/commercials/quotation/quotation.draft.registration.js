const { registerDraftSource } = require('#core/document/document.draft.registry')
const Quotation = require('./quotation.model')

const QUOTATION_DRAFT_SOURCE_KEY = 'quotation'

registerDraftSource(QUOTATION_DRAFT_SOURCE_KEY, {
  model: Quotation,
  counterField: 'quotationCounter',
  referencePrefix: 'ATE-QO',
})

module.exports = { QUOTATION_DRAFT_SOURCE_KEY }