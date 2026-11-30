const { registerDraftSource } = require('#core/document/document.draft.registry')
const HireOrder = require('./hire.model')

const HIRE_ORDER_DRAFT_SOURCE_KEY = 'hire_order'

registerDraftSource(HIRE_ORDER_DRAFT_SOURCE_KEY, {
  model: HireOrder,
  counterField: 'hireOrderCounter',
  referencePrefix: 'ATE-LPO',
})

module.exports = { HIRE_ORDER_DRAFT_SOURCE_KEY }