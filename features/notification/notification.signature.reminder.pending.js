const backchargeService = require('#features/commercials/backcharge/backcharge.service');
const hireOrderQuery = require('#features/commercials/hire/hire.query');
const purchaseOrderQuery = require('#features/commercials/purchase/purchase.query');
const quotationService = require('#features/commercials/quotation/quotation.service');

const PENDING_SIGNATURE_LOADERS = [
  backchargeService.getPendingSignatures,
  hireOrderQuery.getPendingSignatures,
  purchaseOrderQuery.getPendingSignatures,
  quotationService.getPendingSignatures,
];

const countPendingSignatures = async (uniqueCode) => {
  const pendingLists = await Promise.all(PENDING_SIGNATURE_LOADERS.map((loadPending) => loadPending(uniqueCode)));
  return pendingLists.reduce((total, pendingList) => total + pendingList.length, 0);
};

module.exports = { countPendingSignatures };