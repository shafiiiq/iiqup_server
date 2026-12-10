const { registerDocumentActivitySource } = require('#core/document/document.activity.registry')
const { resolveAuthorizedSignatory } = require('#shared/tasks/task.signer')
const PurchaseOrder = require('./purchase.model')

const PURCHASE_ORDER_ACTIVITY_SOURCE_KEY = 'purchase_order'

const buildPurchaseOrderParticipantCodes = (purchaseorder) => [
  process.env.WORKSHOP_MANAGER,
  process.env.MANAGER,
  process.env.PURCHASE_MANAGER,
  process.env.ACCOUNTS,
  resolveAuthorizedSignatory(purchaseorder.signatures?.authorizedSignatoryTitle).fallbackCode,
]

registerDocumentActivitySource(PURCHASE_ORDER_ACTIVITY_SOURCE_KEY, {
  model: PurchaseOrder,
  referenceField: 'purchaseorderRef',
  buildParticipantCodes: buildPurchaseOrderParticipantCodes,
  buildPartyName: (purchaseorder) => purchaseorder.company?.vendor,
})

module.exports = { PURCHASE_ORDER_ACTIVITY_SOURCE_KEY }