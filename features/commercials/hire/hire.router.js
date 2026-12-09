const express = require('express')
const router = express.Router()
const multer = require('multer')
const controller = require('./hire.controller')
const statisticsController = require('./hire.statistics.controller')
require('./hire.signature.registration')
require('./hire.mailbox.registration')
const hireTasks = require('./hire.tasks')
const { createTaskHandler } = require('#shared/tasks/task.handler')
const { paginationMiddleware } = require('#middlewares/pagination.middleware')
const { createDocumentDraftRouter } = require('#core/document/document.draft.router')
const { HIRE_ORDER_DRAFT_SOURCE_KEY } = require('./hire.draft.registration')
const { warmItemSuggestionCache } = require('./hire.item.suggestion.cache')

warmItemSuggestionCache().catch(() => undefined)

const upload = multer({ storage: multer.memoryStorage() })

router.use('/draft', createDocumentDraftRouter(HIRE_ORDER_DRAFT_SOURCE_KEY))
router.get('/get-all-hire-orders', paginationMiddleware, controller.getAllHireOrders)
router.get('/company-details', controller.getCompanyDetails)
router.get('/check-latest-hire-order-ref', controller.getLatestHireOrderRef)
router.get('/item-suggestions', controller.getItemSuggestions)
router.get('/tasks', createTaskHandler('hire.tasks', hireTasks.getTaskEntries))
router.get('/get-hire-order-by-ref/:refNo(*)', controller.getHireOrderByRef)
router.get('/pdf/download/:refNo(*)', controller.downloadHireOrder)

router.post('/add-hire-order', controller.addHireOrder)
router.post('/upload-hire-order', controller.uploadHireOrder)
router.post('/pending-signatures', controller.getPendingSignatures)
router.post('/who-signed', controller.getSignedByUser)

router.put('/update-hire-order/:refNo(*)', controller.updateHireOrder)
router.delete('/delete-hire-order/:refNo', controller.deleteHireOrder)

router.get('/stats/totals', statisticsController.getHireOrderTotals)
router.get('/stats/summary', statisticsController.getHireOrderSummary)
router.get('/stats/series', statisticsController.getHireOrderSeries)
router.get('/stats/growth', statisticsController.getHireOrderGrowth)

router.post(
  '/send-via-email',
  upload.fields([
    { name: 'pdf', maxCount: 1 },
    { name: 'attachments', maxCount: 10 },
  ]),
  controller.sendHireOrderViaEmail
)

module.exports = router